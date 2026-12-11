# Share to Swiggy

Share a food reel or screenshot from your phone, scan a dish or a product with the camera, or click the extension on your laptop, and it finds it on Swiggy. It looks and works like a part of the Swiggy app.

Food (share a reel, or the FOOD scan tile):

```
Share a reel, a screenshot or a link
  → Gemini reads the caption, hashtags, location tag and any text on screen, and lists every dish
  → one dish: straight on to Swiggy. Several: you pick one.
     ├─ restaurant found, and Swiggy delivers to you → open it on Swiggy, with the dish and its price
     ├─ restaurant in your city, but too far to deliver → book a table on Swiggy Dineout (free tables shown)
     ├─ restaurant in another city → the same dish from places near you
     └─ no restaurant named → reverse image search as a last try, then the same checks
```

**toing**: where toing (Swiggy's budget food app) runs, Kolkata and Pune for now, and when the dish costs ₹250 or less, the result also offers **Order on toing** (`toingit.com/menu/<restaurant id>` opens that restaurant in the toing app). Swiggy stays selected first. There is no official way to check toing's menu, so the app says it may differ. Add cities in `lib/toing.js` as toing expands.

Instamart (the INSTAMART scan tile, or a shared photo of packaged things like a cold drink, chips or a notebook) finds each one on Instamart. The INSTAMART tile sends everything in the photo to Instamart; a shared reel decides by itself.

```
  → one product: straight to that product in Instamart (the Android app opens it by itself)
  → several: each with its photo, pack size and price, and one "Add all to my Instamart cart" button
```

The cart button keeps what's already in your Instamart cart (Swiggy's `update_cart` replaces the whole cart, so the app sends the old items back with the new ones), and refuses rather than wiping a cart it can't read. Instamart uses your Food sign-in and your first saved Swiggy address.

Hackathon prototype, not an official Swiggy app.

## Try it

- **On the web:** https://share-to-swiggy.vercel.app (works on a phone or a laptop; try the samples, scan a dish or a product, or add a reel screenshot).
- **Android app:** download [`releases/Share-to-Swiggy.apk`](releases/Share-to-Swiggy.apk), install it (allow installing from that source when Android asks), then share a reel from Instagram to **Share to Swiggy**. It uses the public server, so it works without a laptop.

The public version reads reels for anyone, but it isn't signed in to Swiggy: Swiggy only sends sign-ins back to localhost, and a public server must never act as one person's Swiggy account. So it opens Swiggy's own search for the restaurant and dish the reel names (and Instamart's search for products) instead of the exact menu item. For the exact dish, the Dineout tables and Add to cart, run your own copy and connect Swiggy (below). Each visitor can read 30 reels or photos per 10 minutes, since everyone shares the free Gemini keys.

## Run it

Needs Node.js 22.9 or newer.

```
npm install
npm start      # http://localhost:3000
npm test
```

Open http://localhost:3000 and try the sample reels at the bottom of the page, one of them with several dishes. They need no accounts.

## Connect the real services (all optional)

- **Gemini** reads the reels, on Google's free tier. Get a free key at https://aistudio.google.com/apikey (sign in with a Google account, no card) and put `GEMINI_API_KEY=...` in a `.env` file (several keys separated by commas also work: when one hits its limit or Gemini is busy, the next is used). If Windows already has a `GEMINI_API_KEY` set, that one wins over `.env`. The free tier has a per-minute limit, and Google may use what you send to improve its products, so don't share private screenshots. Without a key, only the sample reels work.
- **Swiggy**: on the laptop, press **Connect Swiggy** at the top of http://localhost:3000. You sign in twice, once for Food and once for Dineout. Until then, real reels open Swiggy's own search, as on the public version. Swiggy's MCP is invite-only through Builders Club (https://mcp.swiggy.com/builders). Its docs say development on localhost needs no approval; if sign-in is refused, apply there. Tokens are saved in `.swiggy-auth.json`, which git ignores. Don't share that file.
- **Google**: one `GOOGLE_API_KEY` in `.env` turns on three things. Places API (New) finds where a restaurant is and how far away. Cloud Vision does the reverse image search (first 1,000 a month free). YouTube Data API v3 adds full video descriptions and tags. Enable all three on the key's project.

## Android app (recommended on a phone)

Share a reel from Instagram to **Share to Swiggy** and the app screenshots it by itself, pops up over Instagram, and finds the food. One tap in the share menu, nothing else.

1. In `.env`, set `HOST=0.0.0.0` so the phone can reach the laptop, then `npm start`. The server prints the address to give the app, like `http://10.129.27.146:3000`. The phone and laptop must be on the same Wi-Fi or hotspot.
2. Install `Share-to-Swiggy.apk` on the phone (allow installing from that source when Android asks).
3. Open the app once and set it up:
   - **Server link**: the link the server printed, with its `?key=…` (the Wi-Fi one at home, the tunnel one from anywhere). **Check the connection** tests it.
   - **Automatic screenshots**: turn on Share to Swiggy under Accessibility. Android greys the switch out for apps installed from a file: open App info, tap ⋮, choose **Allow restricted settings**, then turn it on. The service takes one screenshot when you share to the app, and nothing else: it gets no window content and no other app's events (`android/res/xml/shot_service.xml`).
   - **Location**: so it finds restaurants that deliver to you.
4. In Instagram: Share → **Share to Swiggy**. YouTube works the same way. Sharing a screenshot works too, and needs no automatic screenshots. In the app, the FOOD and INSTAMART tiles open the camera to scan a dish or a product.

Build it again (for example after the laptop's address changes) with `bash android/build.sh`. It needs no Gradle: just Android build-tools 35.0.1 and platform 35, unpacked to `../tools/sdk-bt` and `../tools/sdk-pf`, and a JDK 17+ (`JAVA_HOME`). The first build makes a signing key, `android/release.jks`; keep it, since updates must be signed with the same key.

## Android web app (no install)

The phone needs an https address, so run a tunnel on the laptop:

```
npx cloudflared tunnel --url http://localhost:3000
```

1. Open the `https://….trycloudflare.com` address in Chrome on the phone, then menu → **Install app** (or **Add to Home screen**).
2. **Share to Swiggy** now appears in the phone's share menu.
   - YouTube and Shorts: Share → Share to Swiggy. The link is enough.
   - Instagram: take a screenshot with the caption showing, then share the screenshot. Instagram passes only the link to other apps, and the link can't be read from a server: Instagram answers with an error page, and Meta's official preview API returns neither the caption nor the cover image (Meta removed the image in November 2025).
3. Connect Swiggy on the laptop first: Swiggy only sends sign-ins back to localhost.

Anyone with the tunnel address can search with your connected Swiggy account and use your Gemini free quota. Don't post it, and stop the tunnel after the demo.

iPhones don't let web apps receive shares; that needs a native app. On an iPhone, use the page's link box or screenshot button instead.

## On a laptop (Chrome extension)

1. Go to `chrome://extensions`, turn on **Developer mode**, press **Load unpacked** and pick the `extension` folder.
2. Pause a YouTube video or Instagram reel where the food and caption show.
3. Click the extension and press **Find this food on Swiggy**. It screenshots the tab, reads the caption, and opens the result in a new tab.

## Put it online (Vercel)

The repo deploys to Vercel as is: `api/index.js` runs the whole server as one function and `vercel.json` sends every path to it.

1. Import the repo at https://vercel.com/new (or run `npx vercel` in this folder).
2. Add the environment variable `GEMINI_API_KEY` (one key, or several separated by commas).
3. Deploy. `.vercelignore` keeps `.env`, `.swiggy-auth.json` and the Android signing files out of the upload, and the server never reads a Swiggy sign-in on Vercel anyway.

To point the Android app at your copy, build it with `SERVER=https://your-app.vercel.app bash android/build.sh`, or type the address on the app's setup screen.

## How well it reads

`eval/` scores the reel reader on 24 stand-in reel screens (`eval/cases.js`): captions with the restaurant, location tags with only an area, creator handles that aren't restaurants, Hinglish and Bengali captions, cut-off captions, Instagram's share panel over the caption, on-video text, food tours, desks of products and more. Chrome draws each screen once (`eval/reel.html`), then Gemini reads it.

```
node --env-file=.env eval/run.js                          # the reader's own model
node --env-file=.env eval/run.js gemini-3.5-flash-lite gemini-3.5-flash   # compare models
```

It spends one free Gemini call per case and model. Today it scores 72 of 72 with `gemini-3.5-flash-lite`, at about 1.3 s a read.

Matching on Swiggy is covered by `test/decide.test.js`: names match despite apostrophes, plurals, spacing and spelling ("Domino's" = "Dominos", "Biriyani" = "Biryani", "Sita Ram" = "Sitaram"); of several restaurants with the name, the closest wins ("Arsalan" over "New Arsalan Biryani Palace"); and when the restaurant's menu has nothing under the reel's dish name, a broader search by the kind of dish ("roll") finds it, without ever swapping in a different dish.

## How it's built

- `server.js`: one Node server with no framework. It handles the phone share target (`POST /share`), extension captures, `/api/analyze` (reads the reel and lists its dishes), `/api/find` (one dish through the decision tree), Dineout table slots and the Swiggy sign-in. The page asks for your location while Gemini reads, so neither waits for the other.
- `lib/instamart.js`: picks the product, size and pack from Instamart's results and adds to the cart without dropping what's in it.
- `lib/decide.js`: the decision tree above. It looks up where a restaurant is and searches Swiggy at the same time.
- `lib/extract.js`: Gemini (`gemini-3.5-flash-lite`, free tier, minimal thinking for speed) reads the screenshot or thumbnail and the text, and returns JSON that is checked against a schema before use.
- `lib/swiggy.js`: Swiggy's MCP servers (`search_restaurants`, `search_menu`, `search_restaurants_dineout`, `get_available_slots`) with OAuth. `lib/sample.js` stands in until you connect.
- `lib/google.js`: Places, Cloud Vision web detection and the YouTube Data API.
- `api/index.js` and `vercel.json`: the same server as one Vercel Function.
- `eval/`: the reading eval above.
- `public/`: the installable web app (`public/links.js` builds the Swiggy links). `android/`: the Android app, plain Java around the same web app. `extension/`: the Chrome extension. The icons are the app mark (an arrow into a bowl, the `i-mark` symbol in `public/index.html`) on Swiggy orange; on Android it is an adaptive vector icon (`android/res/drawable/ic_mark.xml`).

## Limits

- Nothing gets ordered or booked: the app hands you to Swiggy for that. Swiggy's tools return IDs but no links, and Swiggy has no link to a single dish. So **Order on Swiggy** opens the restaurant's menu (`swiggy.com/menu/<id>`), and the app shows the exact dish there, with its photo and price, to pick. **Book on Swiggy Dineout** opens the restaurant's booking page, and **See them all on Swiggy** opens a Swiggy search for the dish. On a phone with the Swiggy app, these swiggy.com links open the app.
- The dish comes from that restaurant's own menu (Swiggy's dish search, limited to the restaurant), and the item named most like the reel's dish wins: "chicken biryani" picks Chicken Biryani over Chicken Boneless Biryani.
- A reel is read from its caption and one frame (the thumbnail or your screenshot), not the whole video. A dish that only appears mid-video and isn't in the caption is missed.
- Reverse image search rarely finds a restaurant from a frame of a new reel, since that frame isn't anywhere else on the web. The caption, tags and on-screen text do most of the work. It runs only for reels with one dish, since one frame can't say which of several dishes it matched.
- A screenshot over 5 MB shared straight from the gallery is skipped. Adding it with the page's screenshot button shrinks it first.
