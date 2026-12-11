import { menuLink, dineoutLink, searchLink, instamartLink, INSTAMART_CART, toingLink } from './links.js';

const $ = (s) => document.querySelector(s);
const android = window.AndroidApp; // set when the page runs inside the Android app
const FALLBACK = { lat: 12.9716, lng: 77.5946, label: 'central Bengaluru' };
let here = null;

// Small DOM builder. Strings become text nodes, so names from Swiggy or a reel can never inject markup.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid != null && kid !== false && kid !== '') el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const SVG = 'http://www.w3.org/2000/svg';
function icon(name) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}
// Swiggy's veg and non-veg marks (fixed markup, no data in it).
function vegMark(isVeg) {
  const svg = document.createElementNS(SVG, 'svg');
  const c = isVeg ? '#0f8a65' : '#e43b4f';
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('class', 'vmark');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', isVeg ? 'Veg' : 'Non-veg');
  svg.innerHTML = `<rect x="1" y="1" width="14" height="14" rx="3" fill="none" stroke="${c}" stroke-width="1.6"/>${isVeg ? `<circle cx="8" cy="8" r="3.6" fill="${c}"/>` : `<path d="M8 4.2l4 7H4z" fill="${c}"/>`}`;
  return svg;
}

const show = (...nodes) => $('#result').replaceChildren(...nodes.filter(Boolean)); // parts left out come as false or ''
const mins = (m) => (m ? `${m} mins` : null);
const forTwo = (c) => (typeof c === 'number' ? `₹${c} for two` : c || null);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const out = (cls, href, ...kids) => href && h('a', { class: cls, href, target: '_blank', rel: 'noopener' }, ...kids);
const note = (text) => h('p', { class: 'note' }, icon('info'), h('span', {}, text));
const sampleNote = (r, what) => (r.demo
  ? note(`A made-up sample, to show how it works. Share a real reel or scan something to see real ${what}.`)
  : (r.sample === true || r.sample?.food || r.sample?.dineout) && note(`Swiggy isn't connected, so these are sample ${what}. Connect Swiggy on the laptop running Share to Swiggy.`));
// Swiggy marks sponsored listings "(Ad)" inside the name, and writes some areas in capitals ("NEW MARKET").
const named = (name) => ({ name: String(name).replace(/\s*\(Ad\)\s*$/i, ''), ad: /\(Ad\)\s*$/i.test(String(name)) });
const area = (s) => (s && s === s.toUpperCase() ? s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : s);
const adTag = (ad) => ad && h('span', { class: 'ad' }, 'Ad');

// The one action, in a bar at the foot of the screen: thumb reach, and the foot of the pop-up sheet in the app.
function setBar(...nodes) {
  document.querySelector('.bar')?.remove();
  const kids = nodes.filter(Boolean);
  document.body.classList.toggle('has-bar', kids.length > 0);
  if (kids.length) document.body.append(h('div', { class: 'bar' }, h('div', { class: 'bar-in' }, kids)));
}

// The header's delivery line: the city this phone is in, from its own location. Never a saved address:
// a teammate using the same server would see it.
const CITIES = [['Kolkata', 22.5726, 88.3639], ['Bengaluru', 12.9716, 77.5946], ['Mumbai', 19.076, 72.8777], ['Delhi', 28.6139, 77.209],
  ['Hyderabad', 17.385, 78.4867], ['Chennai', 13.0827, 80.2707], ['Pune', 18.5204, 73.8567], ['Ahmedabad', 23.0225, 72.5714],
  ['Gurugram', 28.4595, 77.0266], ['Noida', 28.5355, 77.391], ['Jaipur', 26.9124, 75.7873], ['Lucknow', 26.8467, 80.9462],
  ['Chandigarh', 30.7333, 76.7794], ['Kochi', 9.9312, 76.2673]];
function cityOf(loc) {
  const rad = Math.PI / 180;
  const km = ([, lat, lng]) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin(((lat - loc.lat) * rad) / 2) ** 2
    + Math.cos(loc.lat * rad) * Math.cos(lat * rad) * Math.sin(((lng - loc.lng) * rad) / 2) ** 2));
  const [name, dist] = CITIES.map((c) => [c[0], km(c)]).sort((a, b) => a[1] - b[1])[0];
  return dist <= 40 ? name : null;
}
function setWhere(loc) {
  const city = !loc.fallback && cityOf(loc);
  $('#where span').textContent = loc.fallback ? `Location off, using ${FALLBACK.label}` : city ? `Delivering in ${city}` : 'Delivering near you';
}

function locate() {
  if (here) return Promise.resolve(here);
  return new Promise((resolve) => {
    const finish = (loc) => { if (!here) { here = loc; setWhere(loc); resolve(loc); } };
    const fallback = () => finish({ ...FALLBACK, fallback: true });
    // The browser's own timeout only starts once the permission prompt is answered, so cap the wait here.
    setTimeout(fallback, 10_000);
    if (android) { // the app reads the phone's location: the page is plain http there, where browsers withhold it
      const poll = () => {
        const p = android.location(); // "lat,lng", "" while it waits for a fix, or "off"
        if (p === 'off') return fallback();
        if (p) return finish({ lat: Number(p.split(',')[0]), lng: Number(p.split(',')[1]) });
        if (!here) setTimeout(poll, 250);
      };
      return poll();
    }
    if (!navigator.geolocation) return fallback();
    navigator.geolocation.getCurrentPosition(
      (p) => finish({ lat: p.coords.latitude, lng: p.coords.longitude }),
      fallback,
      { timeout: 8000, maximumAge: 600_000 },
    );
  });
}

// Phone photos can be several MB; shrink to a JPEG Gemini reads just as well.
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

async function post(path, body) {
  const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

// The steps so far (done, the current one, what's next) over a Swiggy-style shimmer in the shape of the result.
function loading(steps, at) {
  setBar();
  const sk = (style) => h('div', { class: 'sk', style });
  show(h('div', { class: 'reading', role: 'status' },
    h('ol', { class: 'progress' }, steps.map((step, i) => h('li', { class: i < at ? 'done' : i === at ? 'now' : 'next' },
      i < at ? h('span', { class: 'tick' }, icon('check')) : h('span', { class: i === at ? 'spin' : 'ring', 'aria-hidden': 'true' }),
      step))),
    sk('height:30px;width:68%;margin-top:22px'), sk('height:16px;width:44%;margin-top:12px'), sk('height:16px;width:56%;margin-top:10px'),
    sk('height:12px;margin:22px -16px 0;border-radius:0'),
    h('div', { class: 'sk-row' }, h('div', {}, sk('height:20px;width:82%'), sk('height:16px;width:36%;margin-top:12px'), sk('height:14px;width:50%;margin-top:12px')), sk('height:124px'))));
}

// Back (the phone's gesture, the browser's button, or "New search") returns here from any result.
const goHome = () => (history.state?.result ? history.back() : home());
addEventListener('popstate', () => { if (!history.state?.result) home(); });

function home() {
  setBar();
  show();
  $('#form').reset();
  for (const id of ['#scanFood', '#scanMart', '#shot']) $(id).value = '';
  $('#start').hidden = false;
  document.body.classList.remove('busy');
  scrollTo({ top: 0 });
}

const choices = (reel) => (reel ? reel.foods.length + (reel.products?.length ? 1 : 0) : 0);
function backTo(reel, where) {
  return choices(reel) > 1
    ? h('button', { type: 'button', class: 'back', onclick: () => pickView(reel, where) }, icon('back'), 'Back to the list')
    : h('button', { type: 'button', class: 'back', onclick: goHome }, icon('back'), 'New search');
}

function failed(e, retry, reel, where) {
  show(h('div', { class: 'res' }, backTo(reel, where),
    h('h2', { class: 'title' }, 'That didn’t work'),
    h('p', { class: 'alert', style: 'margin-top:14px' }, icon('info'), h('span', {}, e.message))));
  setBar(h('button', { type: 'button', class: 'cta', onclick: retry }, h('span', {}, 'Try again'), icon('retry')));
}

// Read the reel or photo, then go straight on when it shows one dish, or only products, or let the viewer pick.
async function analyze(payload) {
  if (!history.state?.result) history.pushState({ result: true }, '');
  $('#start').hidden = true;
  document.body.classList.add('busy');
  scrollTo({ top: 0 });
  const read = payload.mode === 'instamart' ? 'Reading the products' : payload.sample ? 'Opening the sample' : 'Reading the reel';
  loading([read, payload.mode === 'instamart' ? 'Finding them on Instamart' : 'Finding it on Swiggy'], 0);
  const where = locate(); // ask for the location while Gemini reads, not before
  try {
    const reel = await post('/api/analyze', payload);
    if (!reel.foods) return render(reel, null);
    reel.products ??= [];
    reel.read = read;
    if (!reel.foods.length) return shop(reel, where);
    if (reel.foods.length === 1 && !reel.products.length) return find(reel, 0, where);
    pickView(reel, where);
  } catch (e) {
    failed(e, () => analyze(payload));
  }
}

async function find(reel, index, where) {
  loading([reel.read, `Finding ${reel.foods[index].dish} on Swiggy`], 1);
  try {
    const loc = await where;
    const r = await post('/api/find', { id: reel.id, index, food: reel.foods[index], lat: loc.lat, lng: loc.lng });
    render(r, loc, reel, where);
  } catch (e) {
    failed(e, () => find(reel, index, where), reel, where);
  }
}

function pickView(reel, where) {
  setBar();
  const p = reel.products;
  show(h('div', { class: 'res' }, backTo(null),
    h('h2', { class: 'title' }, reel.foods.length > 1 && !p.length ? `${reel.foods.length} dishes in this reel` : 'Found in this reel'),
    h('p', { class: 'sub' }, 'Pick one to find it on Swiggy.'),
    h('ul', { class: 'picks' },
      reel.foods.map((f, i) => h('li', {}, h('button', { type: 'button', class: 'pick', onclick: () => find(reel, i, where) },
        h('span', { class: 'ic' }, icon('bowl')),
        h('span', {}, h('b', {}, cap(f.dish)), h('span', {}, f.restaurant ? [f.restaurant, f.area || f.city].filter(Boolean).join(', ') : 'No restaurant named')),
        icon('chevron')))),
      p.length > 0 && h('li', {}, h('button', { type: 'button', class: 'pick', onclick: () => shop(reel, where) },
        h('span', { class: 'ic im' }, icon('bag')),
        h('span', {}, h('b', {}, p.length === 1 ? `${p[0].name} on Instamart` : `${p.length} products on Instamart`), h('span', {}, p.length === 1 ? 'Packaged product' : p.map((x) => x.name).join(', '))),
        icon('chevron')))),
    howCard(reel)));
}

function render(r, loc, reel, where) {
  const views = { order: orderView, dineout: dineoutView, nearby: nearbyView, search: searchView, need_screenshot: screenshotView };
  setBar();
  if (r.demo) { // made-up places have made-up distances, which can't be true from where the viewer is
    for (const x of [r.restaurant, ...(r.options ?? [])]) if (x) { delete x.distanceKm; delete x.distance; }
  }
  const view = (views[r.outcome] ?? unknownView)(r, loc);
  show(h('div', { class: 'res' }, backTo(reel, where), view,
    sampleNote(r, 'restaurants'),
    loc?.fallback && note(`Location is off, so this assumes you're in ${FALLBACK.label}.`),
    howCard(r)));
}

function rateLine(avg, total, ...rest) {
  const parts = rest.filter(Boolean);
  if (!avg && !parts.length) return null;
  return h('div', { class: 'rate' },
    avg && h('span', { class: 'star' }, icon('starf')), avg && h('span', { class: 'num' }, Number(avg).toFixed(1)),
    avg && total && h('span', { class: 'sep' }, `(${total})`),
    parts.map((t, i) => [(avg || i > 0) && h('span', { class: 'sep', 'aria-hidden': 'true' }, '·'), h('span', {}, t)]));
}

// The signature move: the dish from the reel, drawn as a row of the restaurant's Swiggy menu.
function dishRow(d, button, caption) {
  return h('div', { class: 'dish' },
    h('div', {},
      h('div', { class: 'mark-row' }, vegMark(d.isVeg), d.isBestseller && h('span', { class: 'tag' }, icon('starf'), 'Bestseller')),
      h('h3', {}, d.name),
      h('p', { class: 'price num' }, `₹${d.price}`),
      d.rating && h('p', { class: 'drate' }, icon('starf'), String(d.rating), d.totalRatings && h('span', {}, ` (${d.totalRatings})`))),
    h('div', { class: d.imageUrl ? 'pic' : 'pic bare' }, d.imageUrl && h('img', { src: d.imageUrl, alt: d.name }), button, caption));
}

function orderView(r) {
  const x = r.restaurant;
  const d = r.dish;
  const links = { swiggy: menuLink(x), toing: toingLink(x) };
  const label = { swiggy: 'Order on Swiggy', toing: 'Order on toing' };
  const button = d && h('a', { class: 'order', href: links.swiggy, target: '_blank', rel: 'noopener' }, 'Order');
  const caption = d && h('small', {}, 'on Swiggy');
  const cta = h('a', { class: 'cta', href: links.swiggy, target: '_blank', rel: 'noopener' }, h('span', {}, d ? label.swiggy : 'Open their menu on Swiggy'), icon('out'));
  const pickApp = (app) => { // Swiggy or toing: the button on the dish and the bar follow the choice
    for (const a of [button, cta]) a?.setAttribute('href', links[app]);
    cta.className = app === 'toing' ? 'cta toing' : 'cta';
    cta.firstChild.textContent = label[app];
    if (caption) caption.textContent = app === 'toing' ? 'on toing' : 'on Swiggy';
  };
  setBar(cta);
  const closed = x.availabilityStatus && x.availabilityStatus !== 'OPEN';
  const eta = x.deliveryTimeRange?.toLowerCase() || mins(x.deliveryTimeMinutes);
  const n = named(x.name);
  return h('div', {},
    h('h2', { class: 'title' }, n.name, adTag(n.ad)),
    rateLine(x.avgRating, x.totalRatings, forTwo(x.costForTwo)),
    x.cuisines?.length > 0 && h('p', { class: 'cuisines' }, x.cuisines.slice(0, 3).join(', ')),
    h('p', { class: `state ${closed ? 'closed' : 'open'}` }, closed ? (x.nextOpenTime ? `Closed now, opens ${x.nextOpenTime}` : 'Closed right now') : 'Delivers to you'),
    h('div', { class: 'outlet' },
      h('div', {}, h('b', {}, 'Outlet'), h('span', {}, area(x.areaName) || 'Nearest branch')),
      h('div', {}, h('b', {}, eta || 'Delivery'), h('span', {}, x.distanceKm != null ? `${x.distanceKm} km away` : ''))),
    r.place?.mapsUrl && out('mini', r.place.mapsUrl, 'Directions', icon('out')),
    h('div', { class: 'well' }),
    h('h3', { class: 'h3' }, 'From the reel'),
    d ? dishRow(d, button, caption) : h('p', { class: 'missing' }, `${cap(r.found?.dish || 'This dish')} isn’t on their Swiggy menu right now. Their menu has the rest.`),
    d && r.toing && chooseApp(r.toing.city, pickApp));
}

// Shown only where toing runs and the dish is in its price range (server: lib/toing.js). Swiggy stays first.
function chooseApp(city, onPick) {
  const opt = (value, name, sub, checked) => [
    h('input', { type: 'radio', name: 'app', id: `app-${value}`, value, class: value, checked: checked || null, onchange: () => onPick(value) }),
    h('label', { for: `app-${value}` }, name, h('small', {}, sub)),
  ];
  return h('div', {},
    h('div', { class: 'choose', role: 'radiogroup', 'aria-label': 'Order on' },
      opt('swiggy', 'Swiggy', 'Delivers this dish', true), opt('toing', 'toing', `Budget meals in ${city}`)),
    note(`toing runs in ${city}, and this dish is in its price range. Its menu may differ from Swiggy's.`));
}

function dineoutView(r, loc) {
  const x = r.restaurant;
  const slots = h('div', { class: 'slots' });
  const button = h('button', { type: 'button', class: 'slots-btn', onclick: async () => {
    button.disabled = true;
    button.textContent = 'Checking tables…';
    try {
      const q = new URLSearchParams({ id: x.id, lat: loc.lat, lng: loc.lng, ...(r.sample?.dineout ? { sample: '1' } : {}) });
      const res = await fetch(`/api/slots?${q}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      slots.replaceChildren(...(data.slots.length ? data.slots.map((s) => h('span', { class: 'slot num' }, s.displayTime)) : [h('p', { class: 'sub' }, 'No free tables left today.')]));
      button.remove();
    } catch (e) {
      button.disabled = false;
      button.textContent = 'Show free tables today';
      slots.replaceChildren(h('p', { class: 'alert' }, icon('info'), h('span', {}, e.message || 'Could not check tables.')));
    }
  } }, 'Show free tables today');
  setBar(h('a', { class: 'cta', href: dineoutLink(x), target: '_blank', rel: 'noopener' }, h('span', {}, 'Book a table on Dineout'), icon('out')));
  const offer = x.offers?.[0]?.offerTitle;
  return h('div', {},
    x.imageUrl && h('img', { class: 'hero', src: x.imageUrl, alt: '', loading: 'lazy' }),
    h('h2', { class: 'title' }, x.name),
    rateLine(x.rating?.value, null, forTwo(x.costForTwo), [x.locality || x.area, x.distance].filter(Boolean).join(', ')),
    x.cuisine?.length > 0 && h('p', { class: 'cuisines' }, x.cuisine.slice(0, 3).join(', ')),
    h('p', { class: 'sub' }, `Swiggy doesn't deliver from here, but you can book a table${r.distanceKm != null ? `. It's about ${r.distanceKm} km away.` : '.'}`),
    offer && h('p', { class: 'offer' }, offer),
    r.place?.mapsUrl && h('p', {}, out('mini', r.place.mapsUrl, 'Directions', icon('out'))),
    h('div', {}, button), slots);
}

function nearbyView(r) {
  const f = r.found ?? {};
  const dish = f.dish || f.dish_search;
  let intro = null;
  if (f.restaurant && r.distanceKm != null && r.distanceKm > 50) intro = `${f.restaurant} is in ${r.place?.address || f.city || 'another city'}, about ${r.distanceKm} km away. Here's the same dish near you.`;
  else if (f.restaurant) intro = `${f.restaurant} isn't on Swiggy near you. Here's the same dish nearby.`;
  setBar(h('a', { class: 'cta', href: searchLink(dish), target: '_blank', rel: 'noopener' }, h('span', {}, 'See all on Swiggy'), icon('out')));
  return h('div', {},
    h('h2', { class: 'title' }, `${cap(dish)} near you`),
    intro && h('p', { class: 'sub' }, intro),
    r.options.length
      ? h('ul', { class: 'places' }, r.options.map((o, i) => placeRow(o, i)))
      : h('p', { class: 'sub' }, `No place near you has ${dish} on Swiggy right now.`),
    r.place?.mapsUrl && out('mini', r.place.mapsUrl, `${f.restaurant} on the map`, icon('out')));
}

function placeRow(o, i) {
  const img = o.dish?.imageUrl || o.imageUrl;
  const eta = o.deliveryTimeRange?.toLowerCase() || mins(o.deliveryTimeMinutes);
  const n = named(o.name);
  return h('li', { class: img ? 'place' : 'place bare' },
    img && h('img', { src: img, alt: '', loading: i < 3 ? 'eager' : 'lazy' }), // the rows on screen first load at once
    h('div', {},
      h('h3', {}, n.name, adTag(n.ad)),
      (o.avgRating || eta) && h('p', { class: 'drate' }, o.avgRating && icon('starf'), o.avgRating && Number(o.avgRating).toFixed(1), h('span', {}, [o.avgRating && eta && ' · ', eta].filter(Boolean).join(''))),
      o.dish && h('p', {}, h('span', { class: 'what' }, o.dish.name), o.dish.price != null && h('span', { class: 'num' }, ` · ₹${o.dish.price}`)),
      h('p', {}, [area(o.areaName), o.distanceKm != null && `${o.distanceKm} km`].filter(Boolean).join(', '))),
    h('div', { class: 'place-go' },
      out('mini stretch', menuLink(o), 'Swiggy', icon('chevron')),
      o.toing && out('mini toing', toingLink(o), 'toing', icon('chevron'))));
}

// Not signed in to Swiggy (the public server): what the reel names, opened in Swiggy's own search.
function searchView(r) {
  const f = r.found ?? {};
  const dish = f.dish_search || f.dish;
  setBar(out('cta', searchLink(f.restaurant || dish), h('span', {}, f.restaurant ? `Find ${f.restaurant} on Swiggy` : 'Find it on Swiggy'), icon('out')));
  return h('div', {},
    h('h2', { class: 'title' }, cap(f.dish || dish)),
    h('p', { class: 'sub' }, [f.restaurant, area(f.area), f.city].filter(Boolean).join(', ') || 'No restaurant named in the reel'),
    f.restaurant && out('mini', searchLink(dish), `${cap(dish)} near you`, icon('chevron')),
    note('This server isn’t signed in to Swiggy, so it opens Swiggy’s search for what the reel names, not the exact menu item.'));
}

function screenshotView(r) {
  setBar(...picker());
  return h('div', {},
    h('h2', { class: 'title' }, r.instagram ? 'Instagram only sent the link' : 'There was nothing to read'),
    h('p', { class: 'alert', style: 'margin-top:14px' }, icon('info'), h('span', {}, r.instagram
      ? 'Instagram doesn’t pass on the caption or video. A screenshot of the reel, with the caption showing, is enough.'
      : 'Add a screenshot that shows the dish and its caption.')),
    android && h('button', { type: 'button', class: 'ghost', onclick: () => android.openSetup() }, 'Turn on automatic screenshots'));
}

function unknownView() {
  setBar(...picker());
  return h('div', {},
    h('h2', { class: 'title' }, 'Couldn’t spot food or products'),
    h('p', { class: 'sub' }, 'Try a screenshot where the dish and its caption or location tag show, or a photo where the product’s label is readable.'));
}

function picker() {
  const input = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', id: 'retry', class: 'vh', onchange: async () => {
    if (input.files[0]) analyze({ image: await shrink(input.files[0]) });
  } });
  return [input, h('label', { class: 'cta', for: 'retry' }, h('span', {}, 'Add a screenshot'), icon('image'))];
}

function howCard(r) {
  const lines = [...(r.found?.evidence ?? r.evidence ?? []), ...(r.steps ?? [])];
  return lines.length > 0 && h('div', {}, h('div', { class: 'well' }),
    h('details', { class: 'how' }, h('summary', {}, 'How it found this', icon('down')), h('ol', {}, lines.map((t) => h('li', {}, t)))));
}

// Products from the photo, each found on Instamart.
async function shop(reel, where) {
  const n = reel.products.length;
  loading([reel.read, `Finding ${n === 1 ? reel.products[0].name : `${n} products`} on Instamart`], 1);
  try {
    const r = await post('/api/instamart', { id: reel.id, products: reel.products });
    const found = r.items.filter((x) => x.item);
    show(h('div', { class: 'res' }, backTo(reel, where), shopView(reel, r),
      sampleNote(r, 'products'),
      howCard(reel)));
    // One product, in the Android app: straight to it in Instamart (Instamart, unlike restaurants, links to the item).
    if (android && r.items.length === 1 && found.length === 1 && !r.sample) location.href = instamartLink(found[0].item);
  } catch (e) {
    failed(e, () => shop(reel, where), reel, where);
  }
}

function shopView(reel, r) {
  const rows = r.items.map((x, i) => ({ ...x, i, search: r.search }));
  if (r.search) { // not signed in to Swiggy: each product opens Instamart's search
    if (rows.length === 1) setBar(out('cta blue', instamartLink({ productId: null, name: rows[0].want.search }), h('span', {}, 'Find it on Instamart'), icon('out')));
    return h('div', {},
      h('div', { class: 'mart-head' }, h('span', { class: 'im-badge' }, icon('bag')),
        h('h2', { class: 'title' }, rows.length === 1 ? 'Find it on Instamart' : `${rows.length} products to find`)),
      h('div', { class: rows.length === 1 ? 'grid list' : 'grid' }, rows.map(productCard)),
      note('This server isn’t signed in to Swiggy, so each product opens Instamart’s search, not the item itself.'));
  }
  const found = rows.filter((x) => x.item);
  const one = rows.length === 1 && found.length === 1;
  const total = found.reduce((s, x) => s + (x.item.price ?? 0) * (x.want.quantity || 1), 0);
  if (one) setBar(out('cta blue', instamartLink(found[0].item), h('span', {}, 'Open in Instamart'), icon('out')));
  else if (found.length) setBar(...addToCart(reel, found, found.length > 1 ? `Add all ${found.length} to cart · ₹${total}` : `Add to cart · ₹${total}`, 'cta blue'));
  return h('div', {},
    h('div', { class: 'mart-head' }, h('span', { class: 'im-badge' }, icon('bag')),
      h('h2', { class: 'title' }, one ? 'On Instamart' : `${found.length} of ${rows.length} on Instamart`)),
    h('div', { class: one ? 'grid one' : 'grid' }, rows.map(productCard)),
    one && addToCart(reel, found, 'Add to my Instamart cart', 'ghost'));
}

// Swiggy sends the cart total as text ("₹127") or a number.
const total = (t) => (typeof t === 'number' ? ` · ₹${t}` : t ? ` · ${t}` : '');

// Only when the viewer taps: the found products go into the Instamart cart, keeping what's already there.
function addToCart(reel, found, label, cls) {
  const err = h('p', { class: 'err', role: 'alert', hidden: true });
  const button = h('button', { type: 'button', class: cls, onclick: async () => {
    button.disabled = true;
    button.firstChild.textContent = 'Adding…';
    err.hidden = true;
    try {
      const c = await post('/api/instamart/cart', { id: reel.id, picks: found.map((x) => x.i) });
      button.replaceWith(c.sample
        ? h('div', { class: 'cta green' }, h('span', {}, 'Sample data: nothing was added'), icon('check'))
        : out('cta green', INSTAMART_CART, h('span', {}, `Added. View cart${total(c.total)}`), icon('out')));
    } catch (e) {
      button.disabled = false;
      button.firstChild.textContent = label;
      err.textContent = e.message;
      err.hidden = false;
    }
  } }, h('span', {}, label), icon('bag'));
  return [err, button];
}

function productCard(x) {
  const p = x.item;
  if (!p) {
    return h('div', { class: x.search ? 'prod bare' : 'prod none' }, h('h3', {}, x.want.name),
      h('p', { class: 'size' }, x.search ? x.want.size || 'Seen in your photo' : 'Not on Instamart near you'),
      out(x.search ? 'open-im stretch' : 'open-im', instamartLink({ productId: null, name: x.want.search }), 'Search'));
  }
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  const flags = [x.want.quantity > 1 && `${x.want.quantity} in the photo`, !p.exact && 'Closest match'].filter(Boolean);
  return h('div', { class: p.image ? 'prod' : 'prod bare' },
    off >= 1 && h('span', { class: 'off' }, `${off}%`, h('br'), ' OFF'),
    p.image && h('div', { class: 'ph' }, h('img', { src: p.image, alt: p.name })),
    h('div', { class: 'prod-body' },
      h('h3', {}, p.name),
      h('p', { class: 'size' }, p.size),
      flags.length > 0 && h('p', { class: 'flag' }, flags.join(' · ')),
      h('div', { class: 'prod-foot' },
        h('p', { class: 'price num' }, `₹${p.price}`, off >= 1 && h('s', {}, `₹${p.mrp}`)),
        out('open-im stretch', instamartLink(p), 'Open'))));
}

async function loadStatus() {
  try {
    const s = await (await fetch('/api/status')).json();
    const both = s.swiggy.food && s.swiggy.dineout;
    const label = both ? 'Swiggy connected' : s.swiggy.food || s.swiggy.dineout ? 'Swiggy partly connected' : 'Links to Swiggy search';
    const canConnect = !both && location.hostname === 'localhost';
    $('#status').replaceChildren(...[h('span', { class: 'live', 'aria-hidden': 'true' }), label, canConnect && h('a', { href: '/auth/swiggy' }, 'Connect')].filter(Boolean));
  } catch {
    $('#status').textContent = 'Offline';
  }
}

const onScan = (input, mode) => input.addEventListener('change', async () => {
  const file = input.files[0];
  if (file) analyze({ image: await shrink(file), ...(mode && { mode }) });
});
onScan($('#scanFood'));
onScan($('#scanMart'), 'instamart');
onScan($('#shot'));
$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  const link = $('#link').value.trim();
  if (!link) return $('#link').focus();
  analyze({ link });
});
for (const b of document.querySelectorAll('[data-sample]')) b.addEventListener('click', () => analyze({ sample: b.dataset.sample }));
if (android) {
  locate(); // the app already holds location permission: fill in the delivery line now
  $('#settings').hidden = false;
  $('#settings').addEventListener('click', () => android.openSetup());
}

const params = new URLSearchParams(location.search);
if (params.get('popup')) document.body.classList.add('popup');
if (params.get('share')) {
  history.replaceState(null, '', '/');
  analyze({ share: params.get('share') });
}
loadStatus();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
