import { test } from 'node:test';
import assert from 'node:assert/strict';
import { menuLink, dineoutLink, searchLink, instamartLink, INSTAMART_CART, toingLink } from '../public/links.js';

// Each expected link was opened on swiggy.com and showed the right page.
test('a delivery restaurant opens on its own menu page', () => {
  assert.equal(menuLink({ id: '229', name: 'Meghana Foods' }), 'https://www.swiggy.com/menu/229');
});

test('a Dineout restaurant opens on its booking page, with its name written the way Swiggy writes it', () => {
  assert.equal(dineoutLink({ id: '1487601', name: 'VOIT Resto Bar (Roof Top)' }), 'https://www.swiggy.com/restaurants/voit-resto-bar-roof-top-1487601/dineout');
});

test('a dish opens Swiggy search, which lists the restaurants that serve it', () => {
  assert.equal(searchLink('chicken biryani'), 'https://www.swiggy.com/search?query=chicken%20biryani');
});

test('an Instamart product opens on its own page, and sample products fall back to an Instamart search', () => {
  assert.equal(instamartLink({ productId: '4LE3T6Q2B7', name: 'Classmate notebook' }), 'https://www.swiggy.com/instamart/item/4LE3T6Q2B7');
  assert.equal(instamartLink({ productId: 'sp-cola', name: 'Demo Cola' }), 'https://www.swiggy.com/instamart/search?query=Demo%20Cola');
  assert.equal(INSTAMART_CART, 'https://www.swiggy.com/instamart/cart');
});

test('a restaurant opens in toing by the same id, and a sample one opens toing itself', () => {
  assert.equal(toingLink({ id: '229', name: 'Meghana Foods' }), 'https://www.toingit.com/menu/229');
  assert.equal(toingLink({ id: 's1', name: 'Demo Burger Co' }), 'https://www.toingit.com/');
});

test('sample restaurants have no real Swiggy page, so they fall back to a search', () => {
  assert.equal(menuLink({ id: 's1', name: 'Demo Burger Co' }), searchLink('Demo Burger Co'));
  assert.equal(dineoutLink({ id: 'sd1', name: 'Sample Rooftop Bistro' }), 'https://www.swiggy.com/dineout');
});
