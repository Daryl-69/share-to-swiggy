---
version: 1
slug: "public-index-html"
primary_target: "public/index.html"
related_targets: ["public/app.js","public/styles.css"]
---

## Scope

Mode: Operate. The whole web app (`public/`): home, reading/progress, results for Food (exact dish, Dineout, same dish nearby), Instamart (one product, several products with add-all), pick list, errors. Also shown inside the Android app's pop-up sheet over Instagram, and the app's setup screen.

## Audience and job

Swiggy customers on their phone who just shared a reel or scanned a dish/product: see the exact thing found and get to the right Swiggy screen in one tap. Primary action per state: scan or share (home), order/open/add-all (results).

## Constraints

Must read as part of Swiggy (user's binding direction), without Swiggy's logo or code; stays labelled as a hackathon prototype. Instamart parts carry Instamart's look, toing choices toing's. Works at 360-430 px wide (phone, pop-up at 88% height) and on a laptop.

## Direction contract

THESIS: The screen a Swiggy user lands on after sharing a reel is their dish already found, drawn as Swiggy draws a menu, one tap from ordering. It refuses the generic utility page: an upload form on top and a results card below.

OWN-WORLD: Swiggy's own app language. White ground with #F0F0F5 wells between sections; Urbanist (the free face closest to Swiggy's Gilroy) with 800-weight titles tracked -0.45px; ink #02060C stepped at 92/75/60/45%; brand orange #FF5200 for the header band and primary actions; Swiggy green #1BA672 for ratings, open now and ADD-style buttons; alert pink #FA3C5A on #FFECEF; Instamart blue #0050FF only inside Instamart; toing green only on toing choices. Cards radius 16 with a soft 0 0 8px shadow, 12px photo radius, veg/non-veg marks.

STORY: The user shares or scans, watches it being read in named steps, sees the exact dish at the exact restaurant as a Swiggy menu row (or products as Instamart cards), and taps once: order on Swiggy (or toing when it fits), book on Dineout, open the product, or add all products to the cart.

FIRST VIEWPORT: Home: orange header band with the name, connection status and the delivery hint; a white Swiggy-style search field for pasting a reel link (white, not grey, because it sits on the orange band, as the search bar does on Swiggy's app home); the delivery line shows the phone's own city, never a saved address, since a teammate may use the same server; two large category tiles side by side, FOOD (scan a dish, share a reel) and INSTAMART (scan any product), each with a real photo; below, how to share from Instagram. On a result: a compact header, the found item filling the viewport, and the one action in a sticky bottom bar. Signature move: the found dish as a real Swiggy menu row whose ADD-position button reads ORDER.

FORM: Pinned by the user, not rolled: "make it look more professional like it's a part of Swiggy use the Swiggy's layout". seed: none (pinned)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
