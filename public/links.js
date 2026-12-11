// Links into Swiggy. On a phone with the Swiggy app, swiggy.com links open the app (Swiggy's assetlinks.json claims them).
// Swiggy has no link to a single dish, so a dish opens on its restaurant's menu.
const SWIGGY = 'https://www.swiggy.com';
const real = (id) => /^\d+$/.test(String(id ?? '')); // sample data uses made-up ids like "s1"
const slug = (name) => String(name).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const searchLink = (query) => `${SWIGGY}/search?query=${encodeURIComponent(query)}`;
export const menuLink = (r) => (real(r.id) ? `${SWIGGY}/menu/${r.id}` : searchLink(r.name));
export const dineoutLink = (r) => (real(r.id) ? `${SWIGGY}/restaurants/${slug(r.name)}-${r.id}/dineout` : `${SWIGGY}/dineout`);

// toing (Swiggy's budget app) opens a restaurant by its Swiggy id; toingit.com links open the toing app when installed.
export const toingLink = (r) => (real(r.id) ? `https://www.toingit.com/menu/${r.id}` : 'https://www.toingit.com/');

// Instamart does link to a single product. Real product ids look like "4LE3T6Q2B7"; sample ones don't.
export const INSTAMART_CART = `${SWIGGY}/instamart/cart`;
export const instamartLink = (p) => (/^[A-Z0-9]{6,}$/.test(String(p.productId ?? ''))
  ? `${SWIGGY}/instamart/item/${p.productId}`
  : `${SWIGGY}/instamart/search?query=${encodeURIComponent(p.name)}`);
