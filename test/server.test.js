import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Never read or write real Swiggy tokens, and stay offline: sample data only.
process.env.SWIGGY_AUTH_FILE = join(mkdtempSync(join(tmpdir(), 'sts-')), 'auth.json');
delete process.env.GOOGLE_API_KEY;
const { createApp } = await import('../server.js');

// Real (not sample) reels, without calling Gemini: its answer for the next read is set by each test.
let geminiSays = null;
const realFetch = globalThis.fetch;
globalThis.fetch = (url, init) => {
  const u = String(url);
  if (u.startsWith('https://generativelanguage.googleapis.com/')) {
    return Promise.resolve(Response.json({ steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(geminiSays) }] }] }));
  }
  if (/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u)) return realFetch(url, init);
  return Promise.reject(new TypeError(`offline in tests: ${u}`)); // never Swiggy, Google or anything else
};
process.env.GEMINI_API_KEY = 'test-key';
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const HOME = { lat: 12.9716, lng: 77.5946 }; // Bengaluru, MG Road
let server;
let base;
before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const read = async (body) => (await post('/api/analyze', body)).json();
const find = (id, index, where = HOME) => post('/api/find', { id, index, ...where });

test('the far-away sample reel lists the same dish near you, from sample data', async () => {
  const reel = await read({ sample: 'far' });
  assert.equal(reel.foods.length, 1);
  const res = await find(reel.id, 0);
  assert.equal(res.status, 200);
  const r = await res.json();
  assert.equal(r.outcome, 'nearby');
  assert.deepEqual(r.options.map((o) => o.name), ['Sample Biryani House', 'Test Kitchen Biryani']);
  assert.ok(r.distanceKm > 480 && r.distanceKm < 520, `distance was ${r.distanceKm}`); // MG Road to Charminar, hand-checked about 497 km
  assert.deepEqual(r.sample, { food: true, dineout: true });
});

test('the delivering sample reel opens that restaurant with the dish price', async () => {
  const reel = await read({ sample: 'delivers' });
  const r = await (await find(reel.id, 0)).json();
  assert.equal(r.outcome, 'order');
  assert.equal(r.restaurant.name, 'Demo Burger Co');
  assert.equal(r.dish.price, 249);
});

test('the bookable sample reel offers Dineout, and its free tables can be listed', async () => {
  const reel = await read({ sample: 'dineout' });
  const r = await (await find(reel.id, 0)).json();
  assert.equal(r.outcome, 'dineout');
  const slots = await (await fetch(`${base}/api/slots?id=${r.restaurant.id}&lat=${HOME.lat}&lng=${HOME.lng}`)).json();
  assert.equal(slots.slots[0].displayTime, '7:00 PM');
});

test('a reel with several dishes lists every one, and finds the one you pick', async () => {
  const reel = await read({ sample: 'tour' });
  assert.deepEqual(reel.foods.map((f) => f.dish_search), ['cheese burger', 'momos', 'chicken biryani']);
  const r = await (await find(reel.id, 1)).json();
  assert.equal(r.outcome, 'nearby');
  assert.equal(r.found.dish_search, 'momos');
  assert.equal(r.options[0].name, 'Mock Momo Point');
});

test('a photo of several products finds each one on Instamart, and can add them all to the cart', async () => {
  const reel = await read({ sample: 'desk' });
  assert.equal(reel.products.length, 3);
  const found = await (await post('/api/instamart', { id: reel.id })).json();
  assert.deepEqual(found.items.map((i) => i.item?.spinId), ['cola-1', 'book-1', 'chips-1']);
  assert.equal(found.sample, true);
  const cart = await post('/api/instamart/cart', { id: reel.id, picks: [0, 1, 2] });
  assert.equal(cart.status, 200);
  assert.deepEqual(await cart.json(), { lines: 3, units: 4, total: null, sample: true }); // two notebooks in the photo
});

test('only products from the list can go in the cart', async () => {
  const reel = await read({ sample: 'desk' });
  await post('/api/instamart', { id: reel.id });
  for (const picks of [[], [3], ['0'], [0, 0], 'all']) {
    assert.equal((await post('/api/instamart/cart', { id: reel.id, picks })).status, 400, `picks ${JSON.stringify(picks)}`);
  }
});

test('sample results are marked as made up, and never offer toing, even in a toing city', async () => {
  const reel = await read({ sample: 'delivers' }); // Classic Cheese Burger, ₹249, at a made-up Bengaluru outlet
  const kolkata = await (await find(reel.id, 0, { lat: 22.5535, lng: 88.3519 })).json();
  assert.equal(kolkata.demo, true);
  assert.equal(kolkata.toing, undefined);
  const desk = await read({ sample: 'desk' });
  assert.equal((await (await post('/api/instamart', { id: desk.id })).json()).demo, true);
});

test('the Instamart scan button sends everything to Instamart, dishes included', async () => {
  const reel = await read({ sample: 'delivers', mode: 'instamart' });
  assert.deepEqual(reel.foods, []);
  assert.deepEqual(reel.products.map((p) => p.search), ['cheese burger']);
});

test('a dish that is not in the list is refused', async () => {
  const reel = await read({ sample: 'tour' });
  for (const index of [3, -1, '1', '__proto__']) {
    assert.equal((await find(reel.id, index)).status, 400, `index ${JSON.stringify(index)}`);
  }
});

test('an expired or unknown reel says so when you pick a dish', async () => {
  const res = await find('no-such-id', 0);
  assert.equal(res.status, 404);
  assert.match((await res.json()).error, /expired/);
});

test('an Instagram link shared from a phone, with no screenshot, asks for a screenshot', async () => {
  const form = new FormData();
  form.set('title', 'Reel');
  form.set('text', 'Look at this https://www.instagram.com/reel/C9abc123/?igsh=x');
  const shared = await fetch(`${base}/share`, { method: 'POST', body: form, redirect: 'manual' });
  assert.equal(shared.status, 303);
  const id = new URL(shared.headers.get('location'), base).searchParams.get('share');
  const r = await (await post('/api/analyze', { share: id, ...HOME })).json();
  assert.equal(r.outcome, 'need_screenshot');
});

test('finding a dish without a location is refused', async () => {
  const reel = await read({ sample: 'far' });
  assert.equal((await post('/api/find', { id: reel.id, index: 0 })).status, 400);
});

test('an expired or unknown share id says so', async () => {
  const res = await post('/api/analyze', { share: 'no-such-id', ...HOME });
  assert.equal(res.status, 404);
});

test("the manifest's share target posts the image field to the /share route", async () => {
  const m = await (await fetch(`${base}/manifest.webmanifest`)).json();
  assert.equal(m.share_target.action, '/share');
  assert.equal(m.share_target.method, 'POST');
  assert.equal(m.share_target.enctype, 'multipart/form-data');
  assert.equal(m.share_target.params.files[0].name, 'image');
});

test('with ACCESS_KEY set, visitors from the internet need the key; the laptop itself does not', async () => {
  process.env.ACCESS_KEY = 'secret123';
  try {
    const online = { 'cf-connecting-ip': '203.0.113.9' }; // what the tunnel adds to every request
    assert.equal((await fetch(`${base}/api/status`)).status, 200);
    assert.equal((await fetch(`${base}/api/status`, { headers: online })).status, 401);
    assert.equal((await fetch(`${base}/api/status?key=wrong`, { headers: online })).status, 401);
    const ok = await fetch(`${base}/?key=secret123`, { headers: online });
    assert.equal(ok.status, 200);
    const cookie = ok.headers.get('set-cookie').split(';')[0];
    assert.equal((await fetch(`${base}/api/status`, { headers: { ...online, cookie } })).status, 200);
  } finally {
    delete process.env.ACCESS_KEY;
  }
});

test('files outside public/ are never served', async () => {
  const res = await fetch(`${base}/..%2fserver.js`);
  assert.equal(res.status, 404);
});

test('only Chrome extensions may post captures from another origin', async () => {
  const ext = await fetch(`${base}/api/capture`, { method: 'OPTIONS', headers: { origin: 'chrome-extension://abcdef', 'access-control-request-method': 'POST' } });
  assert.equal(ext.headers.get('access-control-allow-origin'), 'chrome-extension://abcdef');
  const site = await fetch(`${base}/api/capture`, { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' } });
  assert.equal(site.headers.get('access-control-allow-origin'), null);
});

test("without a Swiggy sign-in, a real reel opens Swiggy's own search for what it names, never made-up restaurants", async () => {
  geminiSays = { foods: [{ dish: 'Chelo kebab', dish_search: 'chelo kebab', cuisine: null, restaurant: 'Peter Cat', area: 'Park Street', city: 'Kolkata' }], products: [], evidence: ['Caption: chelo kebab at Peter Cat'] };
  const reel = await read({ image: PHOTO });
  const r = await (await find(reel.id, 0)).json();
  assert.equal(r.outcome, 'search');
  assert.equal(r.found.restaurant, 'Peter Cat');
  assert.equal(r.restaurant, null);
  assert.deepEqual(r.options, []);
});

test('without a Swiggy sign-in, products in a real photo link to Instamart search, and none can go in a cart', async () => {
  geminiSays = { foods: [], products: [{ name: 'Coca-Cola 750 ml', search: 'coca cola', size: '750 ml', quantity: 1 }], evidence: [] };
  const reel = await read({ image: PHOTO });
  const r = await (await post('/api/instamart', { id: reel.id })).json();
  assert.equal(r.search, true);
  assert.equal(r.items[0].item, null);
  assert.equal(r.items[0].want.search, 'coca cola');
  assert.equal((await post('/api/instamart/cart', { id: reel.id, picks: [0] })).status, 400);
});

test('a dish is still found when the server has forgotten the reel, from the dish the page sends back', async () => {
  const food = { dish: 'Chelo kebab', dish_search: 'chelo kebab', cuisine: null, restaurant: 'Peter Cat', area: 'Park Street', city: 'Kolkata' };
  const r = await (await post('/api/find', { id: 'gone', index: 0, food, ...HOME })).json();
  assert.equal(r.outcome, 'search');
  assert.equal(r.found.restaurant, 'Peter Cat');
  assert.equal((await post('/api/find', { id: 'gone', index: 0, food: { dish: 42 }, ...HOME })).status, 400);
});

test('one visitor from the internet can read only so many reels in a few minutes; the laptop itself is not limited', async () => {
  const from = (ip) => fetch(`${base}/api/analyze`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ sample: 'delivers' }) });
  const codes = [];
  for (let i = 0; i < 31; i++) codes.push((await from('203.0.113.9')).status);
  assert.deepEqual([codes[0], codes[29], codes[30]], [200, 200, 429]);
  assert.equal((await from('203.0.113.10')).status, 200);
  assert.equal((await post('/api/analyze', { sample: 'delivers' })).status, 200);
});

test('products are still found when the server has forgotten the photo, from the list the page sends back', async () => {
  const products = [{ name: 'Coca-Cola 750 ml', search: 'coca cola', size: '750 ml', quantity: 1 }];
  const r = await (await post('/api/instamart', { id: 'gone', products })).json();
  assert.equal(r.search, true);
  assert.equal(r.items[0].want.search, 'coca cola');
  assert.equal((await post('/api/instamart', { id: 'gone', products: [{ name: 1 }] })).status, 400);
});

test('Swiggy sign-in only works on the laptop itself, not for a visitor who claims to be localhost', async () => {
  const res = await fetch(`${base}/auth/swiggy`, { headers: { host: `localhost:${new URL(base).port}`, 'x-forwarded-for': '203.0.113.9' }, redirect: 'manual' });
  assert.equal(res.status, 400);
});
