// Reads a shared reel (screenshot or thumbnail, plus caption, title and hashtags) with Google's Gemini
// (free tier) and returns every dish it shows, each with its restaurant if the reel names it, and where it is,
// plus any packaged products to buy on Instamart.
import { z } from 'zod';

const MODEL = 'gemini-3.5-flash-lite'; // free tier; fastest current Flash-Lite
const URL_ = 'https://generativelanguage.googleapis.com/v1beta/interactions';

export class ReadError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export const Food = z.object({
  dish: z.string().describe('The dish, named the way a diner would, e.g. "Hyderabadi chicken dum biryani"'),
  dish_search: z.string().describe('One to three words to search a delivery app for this dish, spelled the way Indian menus usually spell it, e.g. "chicken biryani", "mutton kebab"'),
  cuisine: z.string().nullable(),
  restaurant: z.string().nullable().describe('Where this dish is from, only if the reel actually shows or names it'),
  area: z.string().nullable().describe('Locality or branch, e.g. "Koramangala"'),
  city: z.string().nullable().describe('The city, also when only an area or landmark in it is named, e.g. "Kolkata" for Park Circus'),
});

export const Product = z.object({
  name: z.string().describe('The product as a shop lists it, e.g. "Coca-Cola 750 ml" or "Classmate notebook"'),
  search: z.string().describe('Brand and product to search a grocery app with, e.g. "coca cola", "classmate notebook", "lays magic masala"'),
  size: z.string().nullable().describe('Pack size if visible, e.g. "750 ml", "52 g"'),
  quantity: z.number().int().min(1).max(10).describe('How many of it are shown, usually 1'),
});

const Found = z.object({
  foods: z.array(Food).describe('Every different dish in the reel, the most prominent first. Empty if it shows no food.'),
  products: z.array(Product).default([]).describe('Packaged products to buy from a grocery app, most prominent first. Empty if none.'),
  evidence: z.array(z.string()).describe('Where each fact came from, e.g. "Location tag: Truffles, Koramangala"'),
});
const SCHEMA = z.toJSONSchema(Found);

const INSTRUCTIONS = `You read food reels and videos that people share from Instagram, YouTube and other apps, so a food delivery app can find the same food for them.

From the screenshot or thumbnail and any text that came with it, list every different dish the reel shows or names, each once, the most prominent first. A food tour or a "top 5" reel has several; a reel about one dish has one; a reel with no food has none. Leave out drinks, sides and garnishes unless the reel is about them.

For each dish give:
- a short search term for it;
- the restaurant, but only when it is actually named or shown for that dish: caption, location tag (often after a pin emoji), @mention of the restaurant's account, a hashtag of its name, signboard, menu, packaging or watermark. Never guess a restaurant from the dish alone, and don't mistake the creator's own handle for a restaurant unless the account belongs to the restaurant;
- the area and city, from location tags, captions or hashtags such as #bangalorefood. When only an area or landmark is named and you know which city it is in, give that city too (Park Circus is in Kolkata, Koramangala in Bengaluru, Bandra in Mumbai).

Write every dish, restaurant, area and city in English letters, the way a delivery app spells it, even when the reel is in Bengali, Hindi or another script (আরসালান is "Arsalan").

Ignore the app around the reel: its buttons, like and comment counts, the share panel and the names of friends in it.

Separately, list packaged products someone could buy from a grocery and essentials app like Swiggy Instamart: soft drinks and other bottled or canned drinks, snacks, chocolates, groceries, stationery, toiletries, household items. Read the brand and pack size off the label when you can. A cooked dish or a drink made at a restaurant or cafe is a dish, not a product. A photo of a desk, shelf, fridge or shopping list can show several products; a food reel usually shows none.

If "Reverse image search results" are included, use them only when they clearly point to one restaurant that fits the dish.
Use null for anything you can't find. Keep evidence short and quote what you read.`;

let current = 0; // index of the key that last worked, so the next read starts there

// images: [{ media_type, data }] for uploads or [{ url }] for public thumbnails. texts: strings.
export async function extract({ texts, images }) {
  const keys = (process.env.GEMINI_API_KEY ?? '').split(',').map((k) => k.trim()).filter(Boolean);
  if (!keys.length) throw new ReadError(500, 'Reading reels needs a free Gemini key: get one at https://aistudio.google.com/apikey and set GEMINI_API_KEY (in .env, or in the Vercel project settings), then restart.');
  const input = [
    ...images.map((img) => (img.url
      ? { type: 'image', uri: img.url, mime_type: 'image/jpeg' }
      : { type: 'image', data: img.data, mime_type: img.media_type })),
    { type: 'text', text: `${INSTRUCTIONS}\n\n---\n\n${texts.length ? texts.join('\n\n') : 'Only the image came with this share.'}` },
  ];
  const body = JSON.stringify({
    model: process.env.GEMINI_MODEL || MODEL,
    input,
    store: false,
    generation_config: { thinking_level: process.env.GEMINI_THINKING || 'minimal' }, // the person is waiting
    response_format: { type: 'text', mime_type: 'application/json', schema: SCHEMA },
  });
  let res, data;
  for (let tried = 0; tried < keys.length; tried++) {
    const key = keys[current % keys.length];
    try {
      res = await fetch(URL_, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body,
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new ReadError(502, "Can't reach Gemini. Check the internet connection.");
    }
    data = await res.json().catch(() => ({}));
    if (res.status !== 429 && res.status !== 503) break;
    current = (current + 1) % keys.length; // used up (429) or Gemini busy (503): switch to the next key
  }
  if (res.status === 429) throw new ReadError(429, 'The free Gemini limit is used up on every key for now. Try again in a minute.');
  if (res.status === 400 || res.status === 403) console.error('Gemini said:', [data].flat()[0]?.error?.message); // errors come wrapped in a list
  if (!res.ok) throw new ReadError(502, `Gemini couldn't read this one (error ${res.status}).`);

  const text = data.steps?.find((s) => s.type === 'model_output')?.content?.find((c) => c.type === 'text')?.text;
  let parsed;
  try { parsed = Found.safeParse(JSON.parse(text)); } catch { parsed = { success: false }; }
  if (!parsed.success) throw new ReadError(502, "Couldn't read this share. Try a clearer screenshot with the caption showing.");
  return parsed.data;
}
