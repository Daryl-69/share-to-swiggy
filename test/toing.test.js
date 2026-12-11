import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toingFor, withToing } from '../lib/toing.js';

const KOLKATA = { lat: 22.5535, lng: 88.3519 }; // Park Street
const PUNE = { lat: 18.5308, lng: 73.8475 }; // Shivajinagar
const BENGALURU = { lat: 12.9352, lng: 77.6245 };

test('offers toing where it runs, for a dish in its price range', () => {
  assert.equal(toingFor(KOLKATA, 180), 'Kolkata');
  assert.equal(toingFor(PUNE, 99), 'Pune');
});

test('never offers toing outside its cities', () => {
  assert.equal(toingFor(BENGALURU, 180), null);
});

test('never offers toing for a dish above its price range, or one with no price', () => {
  assert.equal(toingFor(KOLKATA, 251), null);
  assert.equal(toingFor(KOLKATA, undefined), null);
});

test('marks a found dish, and each nearby place, where toing fits; Swiggy results stay as they are', () => {
  const order = withToing({ outcome: 'order', restaurant: { id: '539618' }, dish: { name: 'Egg Chicken Roll', price: 150 } }, KOLKATA);
  assert.deepEqual(order.toing, { city: 'Kolkata' });
  assert.equal(withToing({ outcome: 'order', dish: { price: 150 } }, BENGALURU).toing, undefined);
  const nearby = withToing({ outcome: 'nearby', options: [{ dish: { price: 240 } }, { dish: { price: 444 } }, {}] }, KOLKATA);
  assert.deepEqual(nearby.options.map((o) => o.toing), [true, false, false]);
});
