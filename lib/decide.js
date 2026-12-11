// The decision tree for one shared reel:
// restaurant delivers on Swiggy -> order; same city but no delivery -> Dineout;
// far away or not on Swiggy -> same dish near you; nothing recognised -> unknown.

const FILLER = new Set(['the', 'restaurant', 'restaurants', 'cafe', 'kitchen', 'hotel', 'and', 'co', 'by']);
const SAME_CITY_KM = 50;

// One spelling per word, so reels and menus agree: "Domino's" = "Dominos", "Rolls" = "Roll", "Biriyani" = "Biryani".
const SPELLING = { biriyani: 'biryani', biriani: 'biryani', briyani: 'biryani', biryanee: 'biryani', kabab: 'kebab', kabob: 'kebab',
  fuchka: 'phuchka', puchka: 'phuchka', parantha: 'paratha', porota: 'paratha', kheema: 'keema', qeema: 'keema', chap: 'chaap', kati: 'kathi' };
const one = (w) => SPELLING[w] ?? (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? SPELLING[w.slice(0, -1)] ?? w.slice(0, -1) : w);
const words = (s) => (s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '')
  .replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).map(one).filter((w) => w && !FILLER.has(w));

// Same place if every meaningful word of the shorter name is in the longer one ("Paradise" = "Paradise Biryani"),
// or the same letters are only spaced differently ("Sitaram" = "Sita Ram", but "Burger King" is not "Burger Kingdom").
export function sameRestaurant(a, b) {
  let [short, long] = [words(a), words(b)];
  if (short.length > long.length) [short, long] = [long, short];
  if (!short.length) return false;
  const have = new Set(long);
  return short.every((w) => have.has(w)) || spacedAlike(short, long);
}

function spacedAlike(a, b) {
  if (a.join('').length > b.join('').length) [a, b] = [b, a];
  const [needle, hay] = [a.join(''), b.join('')];
  const cuts = new Set([0]);
  let at = 0;
  for (const w of b) cuts.add(at += w.length);
  for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + 1)) if (cuts.has(i) && cuts.has(i + needle.length)) return true;
  return false;
}

// The matching restaurant with the closest name: "Arsalan" before "New Arsalan Biryani Palace"; ties keep Swiggy's order.
const extra = (a, b) => Math.abs(words(a).length - words(b).length);
const closest = (name, list = []) => list.filter((r) => sameRestaurant(name, r.name)).sort((x, y) => extra(name, x.name) - extra(name, y.name))[0];

// Menu items, best name match first: every search word, then the most of the dish's words and the fewest others.
// "Chicken biryani" ranks "Chicken Biryani" above "Chicken Boneless Biryani"; "chicken dum biryani" ranks "Chicken Dum Biryani" first.
// Equal names ("Chicken / Mutton / Vegetable Chelo Kebab" for "chelo kebab") go to the most rated, then Swiggy's order.
// least: drop items scoring below it, e.g. 1 keeps only items with more of the dish's words than other words.
function rank(items, dish, query, least = -Infinity) {
  const need = words(query);
  const want = new Set([...words(dish), ...need]);
  const score = (i) => {
    const w = words(i.name);
    return (need.every((n) => w.includes(n)) ? 100 : 0) + w.reduce((s, x) => s + (want.has(x) ? 1 : SOLD_AS.has(x) ? 0 : -1), 0);
  };
  return items.map((i) => [score(i), ratings(i.totalRatings), i]).filter(([s]) => s >= least)
    .sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(([, , i]) => i); // stable: full ties keep Swiggy's order
}

// Words that say how a dish is sold, not what it is: "Original Chelo Kebab Meal" is still the chelo kebab.
const SOLD_AS = new Set(['original', 'classic', 'special', 'signature', 'famous', 'authentic', 'meal', 'combo', 'plate',
  'full', 'half', 'regular', 'small', 'medium', 'large', 'portion', 'pack', 'serves', 'pcs', 'pc'].map(one));

// Swiggy writes rating counts as "10.4K+", "204K+" or "118".
function ratings(text) {
  const m = /^([\d.]+)\s*([km]?)/i.exec(String(text ?? ''));
  return m ? Number(m[1]) * ({ k: 1e3, m: 1e6 }[m[2].toLowerCase()] ?? 1) : 0;
}
const same = (a, b) => String(a) === String(b);

export function km(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export async function decide({ found, location, image = null, deps }) {
  const { swiggy, findPlace, reverseImage } = deps;
  const f = { ...found };
  const steps = [];

  // Image search is the last resort: only when the caption, tags and on-screen text named no restaurant.
  if (!f.restaurant && image && reverseImage) {
    const hint = await reverseImage(image);
    if (hint?.restaurant) {
      Object.assign(f, { restaurant: hint.restaurant, area: hint.area ?? f.area, city: hint.city ?? f.city });
      f.dish ||= hint.dish; f.dish_search ||= hint.dish_search;
      steps.push(`Reverse image search points to ${hint.restaurant}`);
    } else steps.push('Reverse image search found no restaurant');
  }

  const out = { found: f, steps, outcome: 'unknown', restaurant: null, dish: null, place: null, distanceKm: null, options: [] };
  const dishQuery = f.dish_search || f.dish;

  if (f.restaurant) {
    // Search Swiggy by name even when the filmed outlet is far: chains often have a branch near you.
    const [place, food] = await Promise.all([
      findPlace ? findPlace([f.restaurant, f.area, f.city].filter(Boolean).join(' ')) : null,
      swiggy.searchRestaurants(f.restaurant, location),
    ]);
    out.place = place;
    if (out.place) {
      out.distanceKm = Math.round(km(location, out.place));
      steps.push(`${out.place.name} is at ${out.place.address}, about ${out.distanceKm} km from you`);
    }

    const match = closest(f.restaurant, food.restaurants);
    if (match) {
      steps.push(`Swiggy delivers from ${match.name}${match.areaName ? `, ${match.areaName}` : ''}`);
      // Search that restaurant's own menu: a Swiggy-wide dish search rarely includes the one place from the reel.
      const menuOf = async (q) => ((await swiggy.searchMenu(q, location, match.id)).items ?? []).filter((i) => same(i.restaurant_id, match.id));
      let dish = dishQuery ? rank(await menuOf(dishQuery), f.dish, dishQuery)[0] : null;
      // Nothing under the reel's name for it: search the kind of dish ("roll"), keeping only items closer to the dish than not.
      const kind = dishQuery?.trim().split(/\s+/).at(-1);
      if (!dish && kind && kind !== dishQuery.trim()) dish = rank(await menuOf(kind), f.dish, dishQuery, 1)[0];
      return { ...out, outcome: 'order', restaurant: match, dish: dish ?? null };
    }
    steps.push(`Swiggy doesn't deliver from ${f.restaurant} to you`);

    if (out.distanceKm === null || out.distanceKm <= SAME_CITY_KM) {
      const dine = await swiggy.searchDineout(f.restaurant, location);
      const table = closest(f.restaurant, dine.restaurants);
      if (table) {
        steps.push(`${table.name} takes table bookings on Swiggy Dineout`);
        return { ...out, outcome: 'dineout', restaurant: table };
      }
    }
  }

  if (dishQuery) {
    steps.push(`Looking for ${dishQuery} near you`);
    // Restaurants and the dish itself at once: the restaurant search alone often lists no dishes,
    // and the dish search finds places the restaurant search doesn't.
    const [res, menu] = await Promise.all([swiggy.searchRestaurants(dishQuery, location), swiggy.searchMenu(dishQuery, location)]);
    const restaurants = res.restaurants ?? [];
    const options = [];
    for (const dish of rank(menu.items ?? [], f.dish, dishQuery)) { // each place once, with its best-named dish
      if (options.some((o) => same(o.id, dish.restaurant_id))) continue;
      const r = restaurants.find((x) => same(x.id, dish.restaurant_id))
        ?? { id: dish.restaurant_id, name: dish.restaurant_name, areaName: dish.restaurant_area, deliveryTimeMinutes: dish.deliveryTimeMinutes, distanceKm: dish.distanceKm };
      options.push({ ...r, dish });
    }
    for (const r of restaurants) {
      if (!options.some((o) => same(o.id, r.id))) options.push({ ...r, dish: (res.dishes ?? []).find((d) => same(d.restaurantId, r.id)) ?? null });
    }
    return { ...out, outcome: 'nearby', options: options.slice(0, 6) };
  }
  return out;
}
