import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide, sameRestaurant } from '../lib/decide.js';

const HOME = { lat: 12.9716, lng: 77.5946 }; // Bengaluru, MG Road

// Fixtures mirror the documented fields of Swiggy's MCP results.
const truffles = {
  id: '12345', name: 'Truffles', cuisines: ['Burgers', 'American'], avgRating: 4.5, totalRatings: 10000,
  costForTwo: '₹450 for two', areaName: 'Koramangala', distanceKm: 3.2, deliveryTimeMinutes: 28,
  deliveryTimeRange: '25-30 mins', veg: false, offer: '20% OFF', imageUrl: 'https://example.com/t.jpg',
  availabilityStatus: 'OPEN', nextOpenTime: null,
};
const meghana = { ...truffles, id: '555', name: 'Meghana Foods', cuisines: ['Biryani'], areaName: 'Residency Road', distanceKm: 2.1 };
const nandhini = { ...truffles, id: '556', name: 'Nandhini Deluxe', cuisines: ['Andhra', 'Biryani'], areaName: 'Brigade Road', distanceKm: 1.4 };
const burgerAtTruffles = {
  menu_item_id: '987', name: 'All American Cheese Burger', price: 289, isVeg: false, inStock: true,
  restaurant_id: '12345', restaurant_name: 'Truffles', imageUrl: 'https://example.com/b.jpg',
  hasVariants: false, hasAddons: true, priceModel: 'additive', variations: [], addons: [],
};
const burgerElsewhere = { ...burgerAtTruffles, menu_item_id: '988', price: 199, restaurant_id: '777', restaurant_name: 'Burger Barn' };
const biryaniAtMeghana = { id: 'd1', name: 'Chicken Biryani', price: 320, restaurantId: '555', restaurantName: 'Meghana Foods' };
const toitDineout = {
  id: 'd-77', name: 'Toit', cuisine: ['Continental'], locality: 'Indiranagar', area: 'Indiranagar',
  rating: { value: 4.6, count: 5000 }, costForTwo: 2000, imageUrl: 'https://example.com/toit.jpg', distance: '6.1 km',
  highlights: [], offers: [], bankOffers: [], vendorHighlights: [], availableDeals: [],
};
const paradiseDineout = { ...toitDineout, id: 'd-88', name: 'Paradise Biryani', locality: 'Secunderabad' };
const paradisePlace = { name: 'Paradise Biryani', address: 'MG Road, Secunderabad, Hyderabad', lat: 17.4399, lng: 78.4983, mapsUrl: 'https://maps.google.com/?cid=1' };

// A fake Swiggy that answers only the exact queries it was given, and records every call.
function fakeSwiggy({ food = {}, menu = {}, dineout = {} } = {}) {
  const calls = { food: [], menu: [], dineout: [] };
  return {
    calls,
    async searchRestaurants(query) { calls.food.push(query); return food[query] ?? { restaurants: [], dishes: [] }; },
    async searchMenu(query) { calls.menu.push(query); return { items: menu[query] ?? [] }; },
    async searchDineout(query) { calls.dineout.push(query); return { restaurants: dineout[query] ?? [] }; },
  };
}

test('restaurant named in the reel that Swiggy delivers: order it, with the dish and its price there', async () => {
  const swiggy = fakeSwiggy({
    food: { Truffles: { restaurants: [truffles], dishes: [] } },
    menu: { 'cheese burger': [burgerElsewhere, burgerAtTruffles] },
  });
  const r = await decide({ found: { restaurant: 'Truffles', dish: 'Cheese burger', dish_search: 'cheese burger' }, location: HOME, deps: { swiggy } });
  assert.equal(r.outcome, 'order');
  assert.equal(r.restaurant.id, '12345');
  assert.equal(r.dish.price, 289);
});

test("the dish comes from that restaurant's own menu, even when a Swiggy-wide dish search misses it", async () => {
  const scopedTo = [];
  const swiggy = {
    ...fakeSwiggy({ food: { Truffles: { restaurants: [truffles], dishes: [] } } }),
    async searchMenu(query, loc, restaurantId) {
      scopedTo.push(restaurantId);
      return { items: restaurantId === '12345' ? [burgerAtTruffles] : [burgerElsewhere] };
    },
  };
  const r = await decide({ found: { restaurant: 'Truffles', dish: 'Cheese burger', dish_search: 'cheese burger' }, location: HOME, deps: { swiggy } });
  assert.equal(r.dish?.menu_item_id, '987');
  assert.deepEqual(scopedTo, ['12345']);
});

test('picks the menu item closest to the dish in the reel, not just the first one Swiggy lists', async () => {
  const item = (id, name) => ({ ...burgerAtTruffles, menu_item_id: id, name, restaurant_id: '555' });
  const [boneless, plain, dum] = [item('1', 'Chicken Boneless Biryani'), item('2', 'Chicken Biryani'), item('3', 'Chicken Dum Biryani')];
  const swiggy = fakeSwiggy({ food: { 'Meghana Foods': { restaurants: [meghana], dishes: [] } }, menu: { 'chicken biryani': [boneless, plain, dum] } });
  const pick = async (dish) => (await decide({ found: { restaurant: 'Meghana Foods', dish, dish_search: 'chicken biryani' }, location: HOME, deps: { swiggy } })).dish.name;
  assert.equal(await pick('Chicken biryani'), 'Chicken Biryani');
  assert.equal(await pick('Hyderabadi chicken dum biryani'), 'Chicken Dum Biryani');
});

test('when several menu items fit the dish equally well, the most ordered one wins', async () => {
  const item = (id, name, totalRatings) => ({ ...burgerAtTruffles, menu_item_id: id, name, restaurant_id: '555', totalRatings });
  const swiggy = fakeSwiggy({
    food: { 'Meghana Foods': { restaurants: [meghana], dishes: [] } },
    menu: { 'chelo kebab': [item('v', 'Vegetable Chelo Kebab', '1.2K+'), item('c', 'Chicken Chelo Kebab', '3.4K+'), item('m', 'Mutton Chelo Kebab', '900')] },
  });
  const r = await decide({ found: { restaurant: 'Meghana Foods', dish: 'Chelo kebab', dish_search: 'chelo kebab' }, location: HOME, deps: { swiggy } });
  assert.equal(r.dish.name, 'Chicken Chelo Kebab');
});

test('words that only say how a dish is sold ("Original", "Meal") do not count against it', async () => {
  // Peter Cat's live menu for "chelo kebab" (Kolkata, 2026-12-10): its famous dish is the meal.
  const item = (id, name, totalRatings) => ({ ...burgerAtTruffles, menu_item_id: id, name, restaurant_id: '555', totalRatings });
  const swiggy = fakeSwiggy({
    food: { 'Meghana Foods': { restaurants: [meghana], dishes: [] } },
    menu: { 'chelo kebab': [item('o', 'Original Chelo Kebab Meal', '2.8K+'), item('v', 'Vegetable Chelo Kebab', '1.2K+'), item('m', 'Mutton Chelo Kebab', '1.2K+')] },
  });
  const r = await decide({ found: { restaurant: 'Meghana Foods', dish: 'Chelo kebab', dish_search: 'chelo kebab' }, location: HOME, deps: { swiggy } });
  assert.equal(r.dish.name, 'Original Chelo Kebab Meal');
});

test('restaurant in your city that Swiggy does not deliver: book a table on Dineout', async () => {
  const swiggy = fakeSwiggy({
    food: { Toit: { restaurants: [truffles], dishes: [] } }, // search returns a different place, which must not count
    dineout: { Toit: [toitDineout] },
  });
  const r = await decide({ found: { restaurant: 'Toit', dish: 'Pizza', dish_search: 'pizza' }, location: HOME, deps: { swiggy } });
  assert.equal(r.outcome, 'dineout');
  assert.equal(r.restaurant.id, 'd-77');
});

test('restaurant in another city: same dish near you, and Dineout is not searched', async () => {
  const swiggy = fakeSwiggy({
    food: { 'chicken biryani': { restaurants: [meghana, nandhini], dishes: [biryaniAtMeghana] } },
    dineout: { 'Paradise Biryani': [paradiseDineout] },
  });
  const findPlace = async (q) => (q.includes('Paradise Biryani') ? paradisePlace : null);
  const r = await decide({
    found: { restaurant: 'Paradise Biryani', city: 'Hyderabad', dish: 'Chicken biryani', dish_search: 'chicken biryani' },
    location: HOME, deps: { swiggy, findPlace },
  });
  assert.equal(r.outcome, 'nearby');
  assert.deepEqual(r.options.map((o) => o.id), ['555', '556']);
  assert.equal(r.options[0].dish.price, 320);
  assert.ok(r.distanceKm > 490 && r.distanceKm < 520, `distance was ${r.distanceKm}`); // hand-checked: about 506 km
  assert.equal(r.place.address, 'MG Road, Secunderabad, Hyderabad');
  assert.deepEqual(swiggy.calls.dineout, []);
});

test('no restaurant in the reel: reverse image search names it, then the same checks run', async () => {
  const swiggy = fakeSwiggy({ food: { Truffles: { restaurants: [truffles], dishes: [] } } });
  const seen = [];
  const reverseImage = async (img) => { seen.push(img); return { restaurant: 'Truffles' }; };
  const r = await decide({ found: { restaurant: null, dish: 'Burger', dish_search: 'burger' }, location: HOME, image: 'IMG', deps: { swiggy, reverseImage } });
  assert.deepEqual(seen, ['IMG']);
  assert.equal(r.outcome, 'order');
  assert.equal(r.found.restaurant, 'Truffles');
});

test('same dish near you: places serving the dish come first, best-named dish first, then other places', async () => {
  const butter = (id, rid, rname, name, price) => ({ ...burgerAtTruffles, menu_item_id: id, restaurant_id: rid, restaurant_name: rname, name, price });
  const swiggy = fakeSwiggy({
    food: { 'butter chicken': { restaurants: [meghana, nandhini], dishes: [] } }, // live restaurant search often lists no dishes
    menu: { 'butter chicken': [ // live dish search often lists places the restaurant search doesn't
      butter('b0', '900', 'Plan B', 'Chicken Makhani Pizza', 440),
      butter('b1', '556', 'Nandhini Deluxe', 'Butter Chicken Boneless', 330),
      butter('b2', '556', 'Nandhini Deluxe', 'Butter Chicken', 310),
    ] },
  });
  const r = await decide({ found: { restaurant: null, dish: 'Butter chicken', dish_search: 'butter chicken' }, location: HOME, deps: { swiggy } });
  assert.deepEqual(r.options.map((o) => [o.name, o.dish?.name ?? null]),
    [['Nandhini Deluxe', 'Butter Chicken'], ['Plan B', 'Chicken Makhani Pizza'], ['Meghana Foods', null]]);
});

test('reverse image search is not used when the caption already names the restaurant', async () => {
  const swiggy = fakeSwiggy({ food: { Truffles: { restaurants: [truffles], dishes: [] } } });
  let used = false;
  const reverseImage = async () => { used = true; return null; };
  await decide({ found: { restaurant: 'Truffles' }, location: HOME, image: 'IMG', deps: { swiggy, reverseImage } });
  assert.equal(used, false);
});

test('looks up where the restaurant is while Swiggy searches, not one after the other', async () => {
  const swiggy = fakeSwiggy({ food: { Truffles: { restaurants: [truffles], dishes: [] } } });
  let searchedMeanwhile = false;
  const findPlace = async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    searchedMeanwhile = swiggy.calls.food.length > 0;
    return null;
  };
  await decide({ found: { restaurant: 'Truffles' }, location: HOME, deps: { swiggy, findPlace } });
  assert.equal(searchedMeanwhile, true);
});

test('nothing recognisable: unknown, with no Swiggy searches', async () => {
  const swiggy = fakeSwiggy();
  const r = await decide({ found: { restaurant: null, dish: null, dish_search: null }, location: HOME, deps: { swiggy } });
  assert.equal(r.outcome, 'unknown');
  assert.deepEqual(swiggy.calls, { food: [], menu: [], dineout: [] });
});

test('restaurant names match despite branch suffixes and filler words', () => {
  assert.equal(sameRestaurant('Paradise', 'Paradise Biryani'), true);
  assert.equal(sameRestaurant('Meghana Foods', 'Meghana Foods - Residency Road'), true);
  assert.equal(sameRestaurant('The Fatty Bao', 'Fatty Bao'), true);
  assert.equal(sameRestaurant('Toit', 'Truffles'), false);
  assert.equal(sameRestaurant('Burger King', 'Burger Barn'), false);
});

test('restaurant names match despite apostrophes, plurals and spacing, but not a longer word', () => {
  assert.equal(sameRestaurant('Dominos', "Domino's Pizza"), true);
  assert.equal(sameRestaurant("Brahmin's Coffee Bar", 'Brahmins Coffee Bar'), true);
  assert.equal(sameRestaurant('Kusum Roll', 'Kusum Rolls'), true);
  assert.equal(sameRestaurant('Sitaram Diwan Chand', 'Sita Ram Diwan Chand'), true);
  assert.equal(sameRestaurant('Burger King', 'Burger Kingdom'), false);
});

test('of several restaurants sharing the name, the closest name wins over a look-alike', async () => {
  const newArsalan = { ...truffles, id: '901', name: 'New Arsalan Biryani Palace' };
  const arsalan = { ...truffles, id: '902', name: 'Arsalan' };
  const swiggy = fakeSwiggy({ food: { Arsalan: { restaurants: [newArsalan, arsalan], dishes: [] } } });
  const r = await decide({ found: { restaurant: 'Arsalan', dish: 'Mutton biryani', dish_search: 'mutton biryani' }, location: HOME, deps: { swiggy } });
  assert.equal(r.restaurant.id, '902');
});

test('a dish spelt differently on the menu ("Biriyani") still beats other dishes', async () => {
  const item = (id, name, totalRatings) => ({ ...burgerAtTruffles, menu_item_id: id, name, totalRatings });
  const swiggy = fakeSwiggy({
    food: { Truffles: { restaurants: [truffles], dishes: [] } },
    menu: { 'chicken biryani': [item('1', 'Chicken Lollipop', '2K+'), item('2', 'Chicken Biriyani', '500')] },
  });
  const r = await decide({ found: { restaurant: 'Truffles', dish: 'Chicken biryani', dish_search: 'chicken biryani' }, location: HOME, deps: { swiggy } });
  assert.equal(r.dish.name, 'Chicken Biriyani');
});

test("when the restaurant's menu has nothing under the reel's dish name, a broader search finds it", async () => {
  const item = (id, name) => ({ ...burgerAtTruffles, menu_item_id: id, name });
  const swiggy = fakeSwiggy({
    food: { Truffles: { restaurants: [truffles], dishes: [] } },
    menu: { roll: [item('1', 'Veg Roll'), item('2', 'Double Egg Chicken Roll')] },
  });
  const r = await decide({ found: { restaurant: 'Truffles', dish: 'Egg chicken roll', dish_search: 'egg chicken roll' }, location: HOME, deps: { swiggy } });
  assert.deepEqual(swiggy.calls.menu, ['egg chicken roll', 'roll']);
  assert.equal(r.dish.name, 'Double Egg Chicken Roll');
});

test('the broader search never swaps in a different dish: no egg chicken roll means no dish, not "Veg Roll"', async () => {
  const swiggy = fakeSwiggy({
    food: { Truffles: { restaurants: [truffles], dishes: [] } },
    menu: { roll: [{ ...burgerAtTruffles, name: 'Veg Roll' }] },
  });
  const r = await decide({ found: { restaurant: 'Truffles', dish: 'Egg chicken roll', dish_search: 'egg chicken roll' }, location: HOME, deps: { swiggy } });
  assert.equal(r.outcome, 'order');
  assert.equal(r.dish, null);
});
