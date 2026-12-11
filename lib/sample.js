// Sample data so the app runs before you have Swiggy or Google access.
// Every restaurant here is made up, and the page labels these results as sample data.

const R = (id, name, areaName, cuisines, avgRating, eta, distanceKm) => ({
  id, name, cuisines, avgRating, totalRatings: 1800, costForTwo: '₹500 for two', areaName, distanceKm,
  deliveryTimeMinutes: eta, deliveryTimeRange: `${eta - 5}-${eta} mins`, veg: false, offer: null, imageUrl: null,
  availabilityStatus: 'OPEN', nextOpenTime: null,
});

const FOOD = [
  R('s1', 'Demo Burger Co', 'Koramangala', ['Burgers', 'American'], 4.3, 28, 3.4),
  R('s2', 'Sample Biryani House', 'Indiranagar', ['Biryani', 'Hyderabadi'], 4.5, 32, 2.8),
  R('s3', 'Test Kitchen Biryani', 'HSR Layout', ['Biryani', 'Andhra'], 4.1, 38, 5.6),
  R('s4', 'Placeholder Pizza Bar', 'Jayanagar', ['Pizza', 'Italian'], 4.2, 30, 4.9),
  R('s5', 'Mock Momo Point', 'MG Road', ['Momos', 'Tibetan'], 4.4, 22, 1.2),
];

// [id, restaurant id, dish, price, search words]
const MENU = [
  ['m1', 's1', 'Classic Cheese Burger', 249, 'burger cheese'],
  ['m2', 's2', 'Hyderabadi Chicken Dum Biryani', 349, 'biryani chicken hyderabadi dum'],
  ['m3', 's3', 'Andhra Chicken Biryani', 299, 'biryani chicken andhra'],
  ['m4', 's4', 'Margherita Pizza', 279, 'pizza margherita cheese'],
  ['m5', 's5', 'Steamed Chicken Momos', 179, 'momos dumplings chicken'],
];

const DINEOUT = [{
  id: 'sd1', name: 'Sample Rooftop Bistro', cuisine: ['Continental'], locality: 'Indiranagar', area: 'Indiranagar',
  rating: { value: 4.6, count: 900 }, costForTwo: 1800, imageUrl: null, distance: '4.2 km',
  highlights: ['Rooftop seating'], offers: [], bankOffers: [], vendorHighlights: [], availableDeals: [],
}];

const PLACES = [{ name: 'Old City Biryani Palace', address: 'Charminar, Hyderabad (sample)', lat: 17.3616, lng: 78.4747, mapsUrl: null }];

const words = (q) => String(q).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
const title = (q) => String(q).replace(/\b\w/g, (c) => c.toUpperCase());
const hits = (q, text) => {
  const want = words(q);
  return want.length > 0 && want.every((w) => text.toLowerCase().includes(w));
};
const item = ([id, rid, name, price]) => ({
  menu_item_id: id, name, price, isVeg: false, inStock: true, restaurant_id: rid,
  restaurant_name: FOOD.find((r) => r.id === rid).name, imageUrl: null, hasVariants: false, hasAddons: false,
  priceModel: 'additive', variations: [], addons: [],
});

export const sampleSwiggy = {
  async searchRestaurants(query) {
    const dishes = MENU.filter((m) => hits(query, `${m[2]} ${m[4]}`))
      .map(([id, rid, name, price]) => ({ id, name, price, restaurantId: rid, restaurantName: FOOD.find((r) => r.id === rid).name }));
    let restaurants = FOOD.filter((r) => hits(query, `${r.name} ${r.cuisines.join(' ')}`) || dishes.some((d) => d.restaurantId === r.id));
    if (!restaurants.length) { // any other dish: three made-up kitchens that serve it
      restaurants = [1, 2, 3].map((n) => R(`g${n}`, `Sample Kitchen ${n}`, ['Indiranagar', 'Koramangala', 'Whitefield'][n - 1], [title(query)], 4.0 + n / 10, 25 + n * 5, n * 1.7));
      restaurants.forEach((r, i) => dishes.push({ id: `gd${i}`, name: title(query), price: 199 + i * 40, restaurantId: r.id, restaurantName: r.name }));
    }
    restaurants.sort((a, b) => a.distanceKm - b.distanceKm);
    return { restaurants, dishes, query, totalRestaurants: restaurants.length, hasMore: false, nextOffset: null };
  },
  async searchMenu(query) {
    const items = MENU.filter((m) => hits(query, `${m[2]} ${m[4]}`)).map(item);
    return { items, totalItems: items.length, hasMore: false, nextOffset: null };
  },
  async searchDineout(query) {
    return { restaurants: DINEOUT.filter((d) => hits(query, d.name)), total: 0, offset: 0, nextOffset: null };
  },
  async slots(restaurantId, loc, date) {
    const slots = ['7:00 PM', '7:30 PM', '8:30 PM', '9:00 PM'].map((displayTime, i) => ({
      slotId: i + 1, displayTime, reservationTime: 0, slotGroupName: 'Dinner', dateStr: date, availableInventory: 4 - i, isFree: true, deals: [],
    }));
    return { slots, restaurantId, restaurantName: DINEOUT[0].name, guestCount: 2 };
  },
};

// Made-up Instamart products, shaped like search_products results.
const V = (spinId, quantityDescription, offerPrice) => ({
  spinId, skuId: `sku-${spinId}`, quantityDescription, displayName: '', price: { mrp: offerPrice + 5, offerPrice },
  isInStockAndAvailable: true, imageUrl: null, maxQuantity: 6,
});
const SHOP = [
  { productId: 'sp-cola', brand: 'Demo Cola', displayName: 'Demo Cola Sparkling Soft Drink', inStock: true, variations: [V('cola-1', '750 ml', 40), V('cola-2', '750 ml x 2', 76)] },
  { productId: 'sp-book', brand: 'Sample Paper Co', displayName: 'Sample Paper Co Ruled Notebook (172 Pages)', inStock: true, variations: [V('book-1', '1 Piece', 59)] },
  { productId: 'sp-chips', brand: 'Mock Crisps', displayName: 'Mock Crisps Masala Potato Chips', inStock: true, variations: [V('chips-1', '52 g', 20), V('chips-2', '52 g x 3', 55)] },
];
sampleSwiggy.im = {
  async address() { return 'sample-address'; },
  async search(query) { return { products: SHOP.filter((p) => hits(query, `${p.brand} ${p.displayName}`)) }; },
  async getCart() { return { items: [] }; },
  async updateCart(items) { return { items, cartTotalAmount: null }; }, // nothing is really added
};

export const samplePlace = async (query) => PLACES.find((p) => query.includes(p.name)) ?? null;

const BURGER = { dish: 'Classic cheese burger', dish_search: 'cheese burger', cuisine: 'American', restaurant: 'Demo Burger Co', area: 'Koramangala', city: 'Bengaluru' };
const BIRYANI = { dish: 'Hyderabadi chicken dum biryani', dish_search: 'chicken biryani', cuisine: 'Hyderabadi', restaurant: 'Old City Biryani Palace', area: 'Charminar', city: 'Hyderabad' };

// Ready-made "reels" for trying the app without any keys: one per branch of the decision tree, and one with several dishes.
export const SAMPLES = {
  delivers: {
    foods: [BURGER],
    evidence: ['Caption: "Best burger in Koramangala, tag a friend"', 'Location tag: Demo Burger Co, Koramangala'],
  },
  dineout: {
    foods: [{ dish: 'Truffle mushroom pasta', dish_search: 'pasta', cuisine: 'Continental', restaurant: 'Sample Rooftop Bistro', area: 'Indiranagar', city: 'Bengaluru' }],
    evidence: ['Location tag: Sample Rooftop Bistro, Indiranagar', 'Hashtag: #bangalorefood'],
  },
  far: {
    foods: [BIRYANI],
    evidence: ['Caption: "Old City Biryani Palace, Charminar"', 'Hashtag: #hyderabadfood'],
  },
  desk: {
    foods: [],
    products: [
      { name: 'Demo Cola 750 ml', search: 'demo cola', size: '750 ml', quantity: 1 },
      { name: 'Sample Paper Co notebook', search: 'sample paper notebook', size: null, quantity: 2 },
      { name: 'Mock Crisps masala chips', search: 'mock crisps masala', size: null, quantity: 1 },
    ],
    evidence: ['On screen: a cola bottle, two ruled notebooks and a packet of masala chips on a desk'],
  },
  tour: {
    foods: [BURGER, { dish: 'Steamed chicken momos', dish_search: 'momos', cuisine: 'Tibetan', restaurant: null, area: null, city: 'Bengaluru' }, BIRYANI],
    evidence: ['Caption: "3 things I ate this week: the burger at @demoburgerco, momos from a street cart, and biryani at Old City Biryani Palace"', 'On screen: "Momos, ₹60 a plate"'],
  },
};
