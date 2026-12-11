// Instamart: find the products from a photo or reel, and put them in the cart.
// `im` is Swiggy's Instamart server or the sample stand-in: { address, search, getCart, updateCart }.

const words = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
const compact = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ''); // "750 ml x 2" -> "750mlx2"

// The variation to buy: a product with every search word in its name, in the size shown, in the smallest pack.
// Ties keep Instamart's own order.
export function bestVariation(products, want) {
  const need = words(want.search);
  const size = compact(want.size);
  let best = null;
  let bestScore = -Infinity;
  products.forEach((p, order) => {
    if (p.inStock === false) return;
    const name = words(`${p.brand} ${p.displayName}`);
    const named = need.length && need.every((w) => name.includes(w)) ? 100 : 0;
    for (const v of p.variations ?? []) {
      if (v.isInStockAndAvailable === false) continue;
      const q = compact(v.quantityDescription);
      const packs = Number(/x(\d+)$/.exec(q)?.[1] ?? 1);
      const score = named + (size && q.startsWith(size) ? 50 : 0) - (packs - 1) - order / 100;
      if (score > bestScore) [best, bestScore] = [{ p, v, named }, score];
    }
  });
  if (!best) return null;
  const { p, v, named } = best;
  return {
    productId: p.productId, spinId: v.spinId, skuId: v.skuId,
    name: v.displayName || p.displayName, brand: v.brandName || p.brand, size: v.quantityDescription,
    price: v.price?.offerPrice ?? v.price?.mrp, mrp: v.price?.mrp, image: v.imageUrl ?? null,
    exact: named > 0, // false: nothing carried that name, so this is Instamart's closest
  };
}

// From the Instamart scan button: whatever the photo shows is to be bought on Instamart, so dishes become products too.
export function asProducts(found) {
  const fromDishes = found.foods.map((f) => ({ name: f.dish, search: f.dish_search || f.dish, size: null, quantity: 1 }));
  return { ...found, foods: [], products: [...found.products, ...fromDishes] };
}

// Every product searched at once, for the same delivery address.
export async function findProducts(products, im) {
  const addressId = await im.address();
  return Promise.all(products.map(async (want) => {
    const res = await im.search(want.search, addressId);
    return { want, item: bestVariation(res.products ?? [], want) };
  }));
}

// Swiggy's update_cart replaces the whole cart, so the items already in it are sent again with the new ones.
export async function addToCart(items, im) {
  const addressId = await im.address();
  const cart = await im.getCart();
  const kept = (cart.items ?? []).map((i) => ({ spinId: i.spinId, skuId: i.skuId, quantity: i.quantity }));
  if (kept.some((i) => !i.spinId || !(i.quantity > 0))) {
    throw new Error("Your Instamart cart already has items this app can't read, so adding would remove them. Empty it in Swiggy first.");
  }
  for (const it of items) {
    const same = kept.find((k) => k.spinId === it.spinId);
    if (same) same.quantity += it.quantity;
    else kept.push({ spinId: it.spinId, skuId: it.skuId, quantity: it.quantity });
  }
  return im.updateCart(kept, addressId);
}
