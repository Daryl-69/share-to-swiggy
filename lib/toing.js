// toing is Swiggy's budget food app: dishes from ₹49, most under ₹250, only in some cities.
// No official API says what's on its menus, so it is offered only where it runs and for dishes in its price range.
import { km } from './decide.js';

// Pune since launch (Sept 2025); Kolkata confirmed by the user. Add cities as toing expands.
const CITIES = [
  { name: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567 },
];
const CITY_KM = 40;
const MAX_PRICE = 250;

// The toing city when it fits, else null.
export function toingFor(location, price) {
  if (!(price <= MAX_PRICE)) return null;
  return CITIES.find((c) => km(location, c) <= CITY_KM)?.name ?? null;
}

// Marks a found dish, and each nearby place, where toing fits too. Swiggy stays the first choice.
export function withToing(r, location) {
  if (r.outcome === 'order' && r.dish) {
    const city = toingFor(location, r.dish.price);
    if (city) r.toing = { city };
  }
  if (r.outcome === 'nearby') for (const o of r.options) o.toing = Boolean(toingFor(location, o.dish?.price));
  return r;
}
