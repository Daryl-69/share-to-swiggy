import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestVariation, findProducts, addToCart, asProducts } from '../lib/instamart.js';

// Fixtures follow live search_products results (Bengaluru, 2026-12-10), trimmed.
const v = (spinId, quantityDescription, offerPrice, extra = {}) => ({
  spinId, skuId: `sku-${spinId}`, quantityDescription, displayName: '', price: { mrp: offerPrice + 5, offerPrice }, isInStockAndAvailable: true, imageUrl: `https://img/${spinId}`, maxQuantity: 6, ...extra,
});
const coke = { productId: 'B0Z8BDCTUF', brand: 'Coca Cola', displayName: 'Coca-Cola PET - Cola Sparkling Soft Drink', inStock: true, variations: [v('K9DKJG8895', '750 ml x 12', 437), v('G18LL86W8Q', '750 ml x 2', 76)] };
const pepsi = { productId: '54ZJRDYZYL', brand: 'Pepsi', displayName: 'Pepsi Zero Sugar Soft Drink', inStock: true, variations: [v('TUO2UR4OFX', '750 ml', 40)] };
const coke2l = { productId: 'X9HXARY580', brand: 'Coca Cola', displayName: 'Coca-Cola PET - Cola Sparkling Soft Drink', inStock: true, variations: [v('NUC8H13WGF', '2 ltr x 4', 368), v('V4ABQ7KSLA', '2 ltr', 94)] };
const lays = { productId: 'OVACG3I2JD', brand: "Lay's", displayName: "Lay's (India's Magic Masala) Crunchy Potato Chips", inStock: true, variations: [v('K7KLQQBA39', '52.9 g x 2', 42), v('S9AE4DAA9O', '52.9 g', 19)] };

test('an Instamart scan turns everything in the photo into products, dishes included', () => {
  const found = { foods: [{ dish: 'Mango lassi', dish_search: 'mango lassi' }], products: [], evidence: ['x'] };
  assert.deepEqual(asProducts(found), {
    foods: [], evidence: ['x'],
    products: [{ name: 'Mango lassi', search: 'mango lassi', size: null, quantity: 1 }],
  });
  const both = { foods: [{ dish: 'Cake', dish_search: 'cake' }], products: [{ name: 'Milk', search: 'milk', size: '1 l', quantity: 1 }], evidence: [] };
  assert.deepEqual(asProducts(both).products.map((p) => p.search), ['milk', 'cake']);
});

test('picks the product named in the photo, in the size shown, in the smallest pack', () => {
  const item = bestVariation([coke, pepsi, coke2l], { search: 'coca cola', size: '750 ml' });
  assert.equal(item.spinId, 'G18LL86W8Q'); // 750 ml x 2, not Pepsi's single 750 ml or the 12-pack
  assert.equal(item.productId, 'B0Z8BDCTUF');
  assert.equal(item.price, 76);
});

test('with no size shown, a single pack wins', () => {
  assert.equal(bestVariation([lays], { search: 'lays magic masala', size: null }).spinId, 'S9AE4DAA9O');
});

test('out of stock variations are never picked', () => {
  const gone = { ...lays, variations: [v('S9AE4DAA9O', '52.9 g', 19, { isInStockAndAvailable: false }), v('K7KLQQBA39', '52.9 g x 2', 42)] };
  assert.equal(bestVariation([gone], { search: 'lays', size: null }).spinId, 'K7KLQQBA39');
  assert.equal(bestVariation([{ ...lays, inStock: false }], { search: 'lays', size: null }), null);
});

test('searches every product at once, looking up the delivery address once', async () => {
  const started = [];
  let addresses = 0;
  const im = {
    async address() { addresses += 1; return 'addr1'; },
    async search(query, addressId) {
      started.push([query, addressId]);
      await new Promise((r) => setTimeout(r, 10));
      return { products: query === 'coca cola' ? [coke] : [lays] };
    },
  };
  const found = await findProducts([{ search: 'coca cola', size: '750 ml', quantity: 1 }, { search: 'lays', size: null, quantity: 2 }], im);
  assert.equal(addresses, 1);
  assert.deepEqual(started, [['coca cola', 'addr1'], ['lays', 'addr1']]);
  assert.deepEqual(found.map((f) => f.item?.spinId), ['G18LL86W8Q', 'S9AE4DAA9O']);
});

test("adding to the cart keeps what's already in it, since Swiggy replaces the whole cart", async () => {
  let sent;
  const im = {
    async address() { return 'addr1'; },
    async getCart() { return { items: [{ spinId: 'MILK1', skuId: 'm', quantity: 1 }, { spinId: 'S9AE4DAA9O', skuId: 'l', quantity: 1 }] }; },
    async updateCart(items, addressId) { sent = { items, addressId }; return { items }; },
  };
  await addToCart([{ spinId: 'S9AE4DAA9O', skuId: 'l', quantity: 2 }, { spinId: 'G18LL86W8Q', skuId: 'c', quantity: 1 }], im);
  assert.equal(sent.addressId, 'addr1');
  assert.deepEqual(sent.items, [
    { spinId: 'MILK1', skuId: 'm', quantity: 1 },
    { spinId: 'S9AE4DAA9O', skuId: 'l', quantity: 3 },
    { spinId: 'G18LL86W8Q', skuId: 'c', quantity: 1 },
  ]);
});

test("refuses rather than wiping a cart whose items it can't read", async () => {
  let updated = false;
  const im = {
    async address() { return 'addr1'; },
    async getCart() { return { items: [{ name: 'Milk', quantity: 1 }] }; },
    async updateCart() { updated = true; },
  };
  await assert.rejects(addToCart([{ spinId: 'X', quantity: 1 }], im), /Empty it in Swiggy first/);
  assert.equal(updated, false);
});
