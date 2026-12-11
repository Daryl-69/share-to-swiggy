# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The interface is one web app (`public/`), shown three ways: inside the Android app (`android/`, a WebView, including a pop-up sheet over Instagram after a share), in a laptop browser, and from the Chrome extension.

## Users

Swiggy customers on their phone (confirmed as the primary user). They see food in an Instagram or YouTube reel, or a product in front of them (a cold drink, chips, a notebook), and want to order that exact thing in seconds, without retyping or searching. Secondary: the user's hackathon teammate, and judges watching a demo.

## Product Purpose

Share a reel or screenshot, or scan a dish or a product, and the app finds it on Swiggy:

- a dish at a named restaurant that delivers: that restaurant, with the exact dish, its photo and price, and one tap to order;
- a restaurant in the user's city that doesn't deliver: book a table on Swiggy Dineout;
- far away or no restaurant named: the same dish at places near the user;
- packaged products: each one on Instamart, opened directly, or all added to the Instamart cart in one tap.

Success: from seeing it to the right Swiggy screen in one share and one tap, within seconds.

## Positioning

It reads what people actually share (the reel's caption, location tag, hashtags and on-screen text, or a photo of the product) and lands on the exact item at the exact restaurant or store, instead of a generic search.

## Operating Context

- Phone: Instagram → Share → Share to Swiggy. The app screenshots the reel by itself and pops up over Instagram as a bottom sheet. The app also has Scan buttons that open the camera.
- The server runs on the user's laptop (Gemini free tier reads the image; Swiggy's MCP servers for Food, Instamart and Dineout). A teammate reaches it over a Cloudflare tunnel with an access key.
- Results hand off to the Swiggy app (or Toing) through swiggy.com / toingit.com links.

## Capabilities and Constraints

- Food: Swiggy has no link to a single dish; "Order" opens the restaurant's menu (`swiggy.com/menu/<id>`), so the app itself shows the exact dish.
- Instamart: product pages link directly (`swiggy.com/instamart/item/<id>`); "Add all to cart" goes through Swiggy's cart and keeps items already in it. Nothing is ordered or paid without the user, in Swiggy.
- Dineout: the restaurant's booking page, and free table slots for today.
- Toing (Swiggy's budget food app): Swiggy is always the first choice. Toing is offered only when it is likely to have that food (user's decision); there is no official way to check Toing's menu, so the app must not claim more than it knows. Toing links: `toingit.com/menu/<restaurant id>`.
- Instamart has its own Scan button: everything in that photo is searched on Instamart. Shared reels decide by themselves (dish → restaurants, packaged product → Instamart).
- Everything must stay free to run (Gemini free tier, no paid APIs).
- Sample data exists for demos without accounts and is always labelled as sample.

## Brand Commitments

- The user's binding direction: it must look like a part of Swiggy, following Swiggy's own app layout.
- Name: Share to Swiggy. It stays labelled as a hackathon prototype, not an official Swiggy app.

## Evidence on Hand

Live results checked on 2026-12-10: a Meghana Foods biryani reel → Chicken Biryani ₹365 at the nearest branch; a desk photo → Coca-Cola 750 ml ₹38, Classmate notebook ₹59, Lay's Magic Masala ₹19 on Instamart. No user numbers, testimonials or business metrics exist; none may be invented.

## Product Principles

1. One share and one tap: every screen ends in the single next action.
2. Show the exact thing: the dish or product itself, with photo and price, never only a name.
3. Say what is true: sample data, closest matches and uncertain options are labelled as such.
4. Fast enough to feel instant: work in parallel, show progress, never block on optional steps.
5. Never change the user's cart, order or booking without their tap.
