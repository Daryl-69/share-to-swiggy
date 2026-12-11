// Share to Swiggy: one local server for the phone web app, the Chrome extension and the Swiggy sign-in.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decide } from './lib/decide.js';
import { sharedLink, youtubeId, isInstagram, parseImage, parseLocation } from './lib/input.js';
import { SAMPLES, sampleSwiggy, samplePlace } from './lib/sample.js';
import * as swiggy from './lib/swiggy.js';
import * as google from './lib/google.js';
import { z } from 'zod';
import { extract, ReadError, Food, Product } from './lib/extract.js';
import { findProducts, addToCart, asProducts } from './lib/instamart.js';
import { withToing } from './lib/toing.js';

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};
const MAX_BODY = 12 * 1024 * 1024;
const SHARE_TTL = 15 * 60_000;
const MAX_KEPT = 200; // bounds memory on a public server: each share can hold a screenshot
// shortcut: shares and reads live in this process's memory. On Vercel a request can land on another instance, which
// then says "expired" for a share (posted a second earlier, so rare) and falls back to what the page sends for a read.
// Upgrade to Redis from the Vercel Marketplace if that shows up.
const shares = new Map(); // shares wait here until the page opens and asks for them to be read
const reads = new Map(); // the dishes Gemini found in a reel, until the viewer picks one

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function keep(map, value) {
  const now = Date.now();
  for (const [id, v] of map) if (now - v.at > SHARE_TTL) map.delete(id);
  if (map.size >= MAX_KEPT) map.delete(map.keys().next().value); // the oldest
  const id = randomUUID();
  map.set(id, { ...value, at: now });
  return id;
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'That is too big. Screenshots up to 12 MB.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(req) {
  const raw = (await readBody(req)).toString('utf8');
  try { return JSON.parse(raw || '{}'); } catch { throw new HttpError(400, 'Bad request.'); }
}

function send(res, status, data, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(JSON.stringify(data));
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Only Chrome extensions may call /api/capture from another origin.
function cors(req) {
  const origin = req.headers.origin ?? '';
  return /^chrome-extension:\/\/[a-z]+$/.test(origin)
    ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' }
    : {};
}

// Android's share sheet posts here (see share_target in public/manifest.webmanifest).
async function onShare(req, res) {
  const raw = await readBody(req);
  let form;
  try {
    form = await new Request('http://local/', { method: 'POST', headers: { 'content-type': req.headers['content-type'] ?? '' }, body: raw }).formData();
  } catch { throw new HttpError(400, 'That share could not be read.'); }
  const file = form.get('image');
  const image = file && typeof file !== 'string' && file.size
    ? parseImage(`data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString('base64')}`)
    : null;
  const text = String(form.get('text') ?? '');
  const id = keep(shares, { title: String(form.get('title') ?? ''), text, link: sharedLink(text, form.get('url')), image });
  res.writeHead(303, { location: `/?share=${id}` });
  res.end();
}

// The Chrome extension posts the page's screenshot, link, title and caption here.
async function onCapture(req, res) {
  const b = await readJson(req);
  const id = keep(shares, { title: String(b.title ?? '').slice(0, 500), text: String(b.text ?? '').slice(0, 6000), link: sharedLink('', b.url), image: parseImage(b.screenshot) });
  send(res, 200, { id }, cors(req));
}

const quietly = (what, fn) => async (...args) => {
  try { return await fn(...args); } catch (e) { console.warn(`${what} failed:`, e.message); return null; }
};

// Step 1: read the reel and list its dishes. Needs no location, so the page asks for it meanwhile.
async function onAnalyze(req, res) {
  const b = await readJson(req);
  const instamart = b.mode === 'instamart'; // the Instamart scan button: everything shown is to be bought there

  if (b.sample) {
    const sample = Object.hasOwn(SAMPLES, b.sample) ? { products: [], ...SAMPLES[b.sample] } : null;
    if (!sample) throw new HttpError(400, 'Unknown sample.');
    const reel = instamart ? asProducts(sample) : sample;
    return send(res, 200, { id: keep(reads, { ...reel, sample: true }), ...reel });
  }

  const share = b.share ? shares.get(b.share) : { text: String(b.text ?? ''), link: sharedLink(b.text, b.link), image: parseImage(b.image) };
  if (!share) throw new HttpError(404, 'That share has expired. Share the reel again.');

  const texts = [];
  const images = share.image ? [share.image] : [];
  if (share.title) texts.push(`Page title: ${share.title}`);
  if (share.text) texts.push(`Text that came with the share:\n${share.text}`);
  const yt = youtubeId(share.link);
  if (yt) {
    const info = await quietly('YouTube details', google.youtubeInfo)(yt);
    if (info) texts.push(`YouTube video details:\n${info}`);
    if (!images.length) images.push({ url: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` });
  }
  if (share.link) texts.push(`Shared link: ${share.link}`);

  // Instagram hands other apps only the link, so without a screenshot there's nothing to read.
  const hasText = (share.text ?? '').replace(share.link ?? '', '').trim().length > 20;
  if (!images.length && (isInstagram(share.link) || !hasText)) {
    return send(res, 200, { outcome: 'need_screenshot', instagram: isInstagram(share.link) });
  }

  if (instamart) texts.unshift('The person scanned this with the Instamart button, to buy it on Swiggy Instamart (groceries and essentials): list what it shows as products, not dishes.');
  const read = await extract({ texts, images });
  const { foods, products, evidence } = instamart ? asProducts(read) : read;
  if (!foods.length && !products.length) return send(res, 200, { outcome: 'unknown', evidence, steps: ['No food or products spotted in this one'] });
  send(res, 200, { id: keep(reads, { foods, products, evidence, texts, image: images[0] ?? null }), foods, products, evidence });
}

// Products (drinks, snacks, stationery…) from the photo, each found on Instamart.
async function onInstamart(req, res) {
  const b = await readJson(req);
  let reel = reads.get(b.id);
  if (!reel && b.products) { // forgotten here (another instance, or much later): the list the page was shown
    const sent = z.array(Product).min(1).max(20).safeParse(b.products);
    if (!sent.success) throw new HttpError(400, 'No products were spotted in this one.');
    reel = { products: sent.data };
  }
  if (!reel) throw new HttpError(404, 'That photo has expired. Share it again.');
  if (!reel.products?.length) throw new HttpError(400, 'No products were spotted in this one.');
  const live = swiggy.forRequest();
  if (!reel.sample && live.sample.instamart) { // not signed in to Swiggy (a public server): each product opens Instamart's search
    reel.found = reel.products.map((want) => ({ want, item: null }));
    return send(res, 200, { items: reel.found, search: true });
  }
  const sample = Boolean(reel.sample);
  reel.found = await findProducts(reel.products, sample ? sampleSwiggy.im : live.im);
  send(res, 200, { items: reel.found, sample, demo: sample });
}

// Only when the viewer taps "Add to cart": the picked products, by their place in the list found above.
async function onInstamartCart(req, res) {
  const b = await readJson(req);
  const reel = reads.get(b.id);
  if (!reel?.found) throw new HttpError(404, 'That list has expired. Share the photo again.');
  const picks = b.picks;
  const ok = Array.isArray(picks) && picks.length > 0 && new Set(picks).size === picks.length
    && picks.every((i) => Number.isInteger(i) && reel.found[i]?.item);
  if (!ok) throw new HttpError(400, 'Pick products from the list.');
  const items = picks.map((i) => ({ ...reel.found[i].item, quantity: reel.found[i].want.quantity || 1 }));
  const live = swiggy.forRequest();
  const sample = Boolean(reel.sample || live.sample.instamart);
  const cart = await addToCart(items, sample ? sampleSwiggy.im : live.im);
  send(res, 200, { lines: (cart.items ?? []).length, units: items.reduce((n, i) => n + i.quantity, 0), total: cart.cartTotalAmount ?? null, sample });
}

// Step 2: the dish the viewer picked (or the only one), through the decision tree on Swiggy.
async function onFind(req, res) {
  const b = await readJson(req);
  const location = parseLocation(b.lat, b.lng);
  if (!location) throw new HttpError(400, 'Your location is needed to find food near you.');
  const reel = reads.get(b.id);
  // Forgotten here (another instance, or much later): the dish the page was shown.
  const sent = !reel && b.food ? Food.safeParse(b.food) : null;
  if (!reel && !sent) throw new HttpError(404, 'That reel has expired. Share it again.');
  const food = reel ? (Number.isInteger(b.index) ? reel.foods[b.index] : undefined) : sent.success && sent.data;
  if (!food) throw new HttpError(400, 'Pick one of the dishes in the list.');
  const found = { ...food, evidence: reel?.evidence ?? [] };

  if (reel?.sample) {
    const r = await decide({ found, location, deps: { swiggy: sampleSwiggy, findPlace: samplePlace } });
    // Made-up restaurants: never offered on toing, and marked so the page says it's a sample.
    return send(res, 200, { ...r, sample: { food: true, dineout: true }, demo: true });
  }

  const live = swiggy.forRequest();
  // Not signed in to Swiggy (a public server): what the reel names, for Swiggy's own search. Never made-up places.
  if (live.sample.food) {
    return send(res, 200, { outcome: 'search', found, restaurant: null, dish: null, options: [], steps: ["This server isn't signed in to Swiggy, so it links to Swiggy's own search"] });
  }
  const deps = { swiggy: live };
  if (google.hasGoogle()) {
    deps.findPlace = quietly('Places lookup', google.findPlace);
    deps.reverseImage = quietly('Reverse image search', async (img) => {
      const hints = await google.webDetect(img);
      if (!hints) return null;
      const again = await extract({ texts: [...reel.texts, `Reverse image search results:\n${hints}`], images: [img] });
      return again.foods.find((f) => f.restaurant) ?? null;
    });
  }
  // One frame can't say which of several dishes the image search matched, so it only helps single-dish reels.
  const image = reel?.foods.length === 1 ? reel.image : null;
  const r = await decide({ found, location, image, deps });
  send(res, 200, { ...withToing(r, location), sample: live.sample });
}


async function onSlots(req, res, url) {
  const location = parseLocation(url.searchParams.get('lat'), url.searchParams.get('lng'));
  const id = url.searchParams.get('id');
  if (!location || !id) throw new HttpError(400, 'A restaurant and your location are needed.');
  const source = url.searchParams.get('sample') === '1' ? sampleSwiggy : swiggy.forRequest();
  const data = await source.slots(id, location, today());
  send(res, 200, { slots: (data.slots ?? []).slice(0, 6) });
}

function onStatus(req, res) {
  send(res, 200, { swiggy: { food: swiggy.connected('food'), dineout: swiggy.connected('dineout') }, google: google.hasGoogle() });
}

// Swiggy only returns sign-ins to http://localhost, so this must be opened on the laptop running the server.
// The Host header is the visitor's to set, so the sign-in also needs the connection itself to come from this laptop.
function onlyLocalhost(req) {
  if (!fromLaptop(req) || !/^localhost(:\d+)?$/.test(req.headers.host ?? '')) {
    throw new HttpError(400, `Connect Swiggy from the laptop running the server: open http://localhost:${PORT}`);
  }
}

async function onSwiggyLogin(req, res) {
  onlyLocalhost(req);
  const next = await swiggy.nextLogin();
  res.writeHead(302, { location: next ?? '/?connected=1' });
  res.end();
}

async function onSwiggyCallback(req, res, url) {
  onlyLocalhost(req);
  if (url.searchParams.get('error')) throw new HttpError(400, `Swiggy sign-in was cancelled (${url.searchParams.get('error')}).`);
  await swiggy.finishLogin(url.searchParams.get('state'), url.searchParams.get('code'));
  res.writeHead(302, { location: '/auth/swiggy' }); // on to the next Swiggy server, or back to the app
  res.end();
}

async function onStatic(req, res, url) {
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { throw new HttpError(400, 'Bad path.'); }
  const file = normalize(join(PUBLIC, path.endsWith('/') ? `${path}index.html` : path));
  if (!file.startsWith(PUBLIC)) throw new HttpError(404, 'Not found.');
  let data;
  try { data = await readFile(file); } catch { throw new HttpError(404, 'Not found.'); }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(data);
}

function explain(e) {
  if (e instanceof HttpError) return [e.status, e.message];
  if (e instanceof swiggy.NeedsLogin) return [401, e.message];
  if (e instanceof ReadError) return [e.status, e.message];
  if (e instanceof swiggy.SwiggyError) return [e.status, e.message];
  return [500, e.message || 'Something went wrong.'];
}

// With ACCESS_KEY set, everyone but this laptop needs the key: once in the link (?key=…), then from a cookie.
// Requests through the Cloudflare tunnel come from this laptop too, but carry cf-connecting-ip.
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
// The laptop itself: a loopback connection that no tunnel or proxy forwarded.
const fromLaptop = (req) => LOOPBACK.has(req.socket.remoteAddress) && !req.headers['cf-connecting-ip'] && !req.headers['x-forwarded-for'];
function admit(req, res, url) {
  const key = process.env.ACCESS_KEY;
  if (!key) return true;
  if (fromLaptop(req)) return true;
  const same = (s) => typeof s === 'string' && s.length === key.length && timingSafeEqual(Buffer.from(s), Buffer.from(key));
  if (same(url.searchParams.get('key'))) {
    res.setHeader('set-cookie', `sts_key=${encodeURIComponent(key)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
    return true;
  }
  const cookie = /(?:^|;\s*)sts_key=([^;]*)/.exec(req.headers.cookie ?? '')?.[1];
  return same(cookie && decodeURIComponent(cookie));
}

// A visitor from the internet reads at most 30 reels or photos in 10 minutes: everyone shares the free Gemini keys.
// The laptop and its Wi-Fi (no forwarding headers) are not limited.
// shortcut: counted in this process's memory, so each Vercel instance counts on its own; use Vercel Firewall rate rules if abuse spreads.
const LIMITED = new Set(['POST /share', 'POST /api/capture', 'POST /api/analyze']);
const hits = new Map();
function tooMany(req) {
  const ip = req.headers['x-real-ip'] || req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for']?.split(',')[0].trim();
  if (!ip) return false;
  const now = Date.now();
  if (hits.size > 10_000) hits.clear();
  const [n, since] = hits.get(ip) ?? [0, now];
  if (now - since > 10 * 60_000) { hits.set(ip, [1, now]); return false; }
  hits.set(ip, [n + 1, since]);
  return n + 1 > 30;
}

const routes = {
  'POST /share': onShare,
  'POST /api/capture': onCapture,
  'POST /api/analyze': onAnalyze,
  'POST /api/find': onFind,
  'POST /api/instamart': onInstamart,
  'POST /api/instamart/cart': onInstamartCart,
  'GET /api/slots': onSlots,
  'GET /api/status': onStatus,
  'GET /auth/swiggy': onSwiggyLogin,
  'GET /auth/callback': onSwiggyCallback,
};

export function createApp() {
  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (!admit(req, res, url)) throw new HttpError(401, 'This Share to Swiggy is private. Ask its owner for the link with the key.');
      if (LIMITED.has(`${req.method} ${url.pathname}`) && tooMany(req)) throw new HttpError(429, 'Too many reels from here in a short time. Try again in a few minutes.');
      if (req.method === 'OPTIONS' && url.pathname === '/api/capture') {
        res.writeHead(204, cors(req));
        return res.end();
      }
      const handler = routes[`${req.method} ${url.pathname}`];
      if (handler) return await handler(req, res, url);
      if (req.method === 'GET') return await onStatic(req, res, url);
      throw new HttpError(404, 'Not found.');
    } catch (e) {
      const [status, message] = explain(e);
      if (status >= 500) console.error(e);
      if (!res.headersSent) send(res, status, { error: message }, url.pathname === '/api/capture' ? cors(req) : {});
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  swiggy.setRedirect(`http://localhost:${PORT}/auth/callback`);
  // HOST=0.0.0.0 lets the Android app reach this laptop over Wi-Fi, and with it anyone else on that Wi-Fi.
  const host = process.env.HOST || 'localhost';
  createApp().listen(PORT, host, () => {
    console.log(`Share to Swiggy is running on http://localhost:${PORT}`);
    if (host === 'localhost') return;
    for (const a of Object.values(networkInterfaces()).flat()) {
      if (a.family === 'IPv4' && !a.internal) console.log(`Phone app server link: http://${a.address}:${PORT}/${process.env.ACCESS_KEY ? `?key=${process.env.ACCESS_KEY}` : ''}`);
    }
  });
}
