---
name: Share to Swiggy
description: A reel or a scan turned into the exact dish or product, drawn in Swiggy's own app language and one tap from ordering.
colors:
  ink: "rgba(2, 6, 12, 0.92)"
  ink-75: "rgba(2, 6, 12, 0.75)"
  ink-60: "rgba(2, 6, 12, 0.6)"
  ink-15: "rgba(2, 6, 12, 0.15)"
  ink-08: "rgba(2, 6, 12, 0.08)"
  white: "#ffffff"
  well: "#f0f0f5"
  orange: "#ff5200"
  orange-text: "#cf3e00"
  orange-tint: "#fff1ea"
  green: "#1ba672"
  green-text: "#116649"
  green-tint: "#e9f7f1"
  red-text: "#c0213c"
  red-tint: "#ffecef"
  veg: "#0f8a65"
  nonveg: "#e43b4f"
  blue: "#0050ff"
  blue-tint: "#eef3ff"
  toing: "#0e6b2d"
  toing-tint: "#e8f5ec"
  chip-scrim: "rgba(0, 0, 0, 0.25)"
  timeline-dot: "#c4c4c9"
  shadow-button: "rgba(40, 44, 63, 0.08)"
  shadow-button-strong: "rgba(40, 44, 63, 0.12)"
typography:
  title:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.45px"
  header:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.45px"
  section:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "19px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.45px"
  item:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "17px"
    fontWeight: 800
    lineHeight: 1.2
  body:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "-0.2px"
  support:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.4
  meta:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.3
  small:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.3
  note-heading:
    fontFamily: '"Urbanist", system-ui, sans-serif'
    fontSize: "21px"
    fontWeight: 800
    letterSpacing: "-0.45px"
  caption:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "12px"
    fontWeight: 600
  ad-tag:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "0"
  action-large:
    fontFamily: '"Urbanist", system-ui, -apple-system, Roboto, sans-serif'
    fontSize: "19px"
    fontWeight: 800
    letterSpacing: "-0.3px"
rounded:
  tag: "4px"
  tag-flow: "6px"
  control: "8px"
  inner: "10px"
  field: "12px"
  segment: "11px"
  track: "14px"
  card: "16px"
  tile: "20px"
  full: "50%"
spacing:
  hair: "4px"
  xs: "6px"
  sm: "8px"
  md: "12px"
  gutter: "16px"
  section: "20px"
  band: "12px"
  page-max: "560px"
components:
  header-band:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.white}"
    typography: "{typography.header}"
    padding: "14px 0 16px"
  status-chip:
    backgroundColor: "{colors.chip-scrim}"
    textColor: "{colors.white}"
    typography: "{typography.meta}"
    rounded: "{rounded.control}"
    padding: "3px 9px 3px 8px"
  search-field:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    height: "50px"
    padding: "0 14px"
  button-go:
    backgroundColor: "{colors.white}"
    textColor: "{colors.orange-text}"
    rounded: "{rounded.field}"
    height: "50px"
    padding: "0 18px"
  category-tile:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
    padding: "16px 14px 14px"
  tile-cta-food:
    backgroundColor: "{colors.orange-text}"
    textColor: "{colors.white}"
    rounded: "{rounded.inner}"
    height: "40px"
    padding: "0 14px 0 12px"
  tile-cta-mart:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
    rounded: "{rounded.inner}"
    height: "40px"
    padding: "0 14px 0 12px"
  button-order:
    backgroundColor: "{colors.white}"
    textColor: "{colors.green}"
    typography: "{typography.action-large}"
    rounded: "{rounded.control}"
    height: "44px"
    width: "112px"
  button-mini:
    backgroundColor: "{colors.white}"
    textColor: "{colors.orange-text}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 12px"
  button-mini-toing:
    backgroundColor: "{colors.white}"
    textColor: "{colors.toing}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 12px"
  button-open-im:
    backgroundColor: "{colors.white}"
    textColor: "{colors.blue}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 14px"
  button-outline:
    backgroundColor: "{colors.white}"
    textColor: "{colors.orange-text}"
    rounded: "{rounded.field}"
    height: "50px"
    padding: "0 16px"
  button-ghost:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink-75}"
    rounded: "{rounded.field}"
    height: "50px"
  cta:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.white}"
    typography: "{typography.action-large}"
    rounded: "{rounded.field}"
    height: "54px"
    padding: "0 18px"
  cta-blue:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
  cta-green:
    backgroundColor: "{colors.green-text}"
    textColor: "{colors.white}"
  cta-toing:
    backgroundColor: "{colors.toing}"
    textColor: "{colors.white}"
  pill:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink-75}"
    rounded: "{rounded.field}"
    padding: "9px 14px"
  choose-track:
    backgroundColor: "{colors.well}"
    rounded: "{rounded.track}"
    padding: "4px"
  choose-selected:
    backgroundColor: "{colors.white}"
    textColor: "{colors.orange-text}"
    rounded: "{rounded.segment}"
  product-card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.card}"
    padding: "10px"
  alert:
    backgroundColor: "{colors.red-tint}"
    textColor: "{colors.red-text}"
    rounded: "{rounded.field}"
    padding: "12px 14px"
  offer:
    backgroundColor: "{colors.green-tint}"
    textColor: "{colors.green-text}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  chip-ok:
    backgroundColor: "{colors.green-tint}"
    textColor: "{colors.green-text}"
    rounded: "{rounded.control}"
    padding: "4px 10px"
  chip-todo:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink-75}"
    rounded: "{rounded.control}"
    padding: "4px 10px"
---

# Design System: Share to Swiggy

## Overview

**Creative North Star: "Already Inside Swiggy"**

Every screen should read as a page of Swiggy's own app that happens to open with the user's dish already found. The language is measured from Swiggy's live mobile web (Gilroy, ink #02060C in opacity steps, brand orange, Swiggy green, Instamart blue, white cards on a #F0F0F5 page) and rebuilt without Swiggy's logo or code. Urbanist stands in for the proprietary Gilroy. The product stays labelled as a hackathon prototype in its footer; the visuals do not pretend otherwise, they just speak the host app's dialect.

The page is white, dense and phone-first. Sections are split by grey wells, not boxes. The orange header band carries the name and live status; the found item fills the viewport as a Swiggy menu row, an Instamart product card or a list of nearby places; the one action waits in a white sticky bar at the bottom. Each Swiggy sub-brand keeps its own colour inside its own parts: orange for Swiggy Food, blue for Instamart, deep green for toing.

Depth is soft and low: small ambient shadows lift white cards and buttons a hair off white ground. Type is a single family at heavy weights (800 for anything you scan for, 500 for what you read past), tracked slightly tight.

**Key Characteristics:**
- White ground, #F0F0F5 wells as section breaks, one orange header band.
- One family (Urbanist), 800-weight titles tracked -0.45px, ink in opacity steps rather than greys.
- Sub-brand colour stays inside its sub-brand: orange Swiggy, blue Instamart, deep green toing.
- White buttons with a hairline ink border and soft shadow; filled colour only for the one primary action.
- The found dish is a real Swiggy menu row whose ADD-position button reads ORDER.

## Colors

Swiggy's measured palette: near-black ink in opacity steps on white, one hot orange, a ratings green, and two sub-brand colours fenced into their own parts.

### Primary
- **Swiggy Orange** (orange): the header band, the sticky primary CTA, the brand dot in the how-to steps, spinner and caret, the focus ring (at 55% alpha) and text selection (at 22%). White text sits on it only at 19px+ bold (3.25:1, a large-text pass) or on the dark status chip.
- **Readable Orange** (orange-text): every small orange thing: links, the Find button label, cuisine lines, tags, mini buttons, the selected choice, and the small filled tile button on the Food tile (4.84:1 on white).
- **Orange Mist** (orange-tint): icon wells in the pick list, the spinner's track.

### Secondary
- **Swiggy Green** (green): the rating star disc and the ORDER button's label, which is 19px/800 so its 3.11:1 passes as large text.
- **Readable Green** (green-text): small green text (open now, dish rating, offers, step chip), the progress tick, and the green CTA variant (6.95:1 on white).
- **Green Mist** (green-tint): offer and success backgrounds.

### Tertiary
- **Instamart Blue** (blue): Instamart only: the Instamart tile button, its badge, Open buttons on product cards, the blue CTA, the Instamart sample pill and pick icons (5.85:1 on white).
- **Blue Mist** (blue-tint): Instamart icon wells.
- **toing Green** (toing): toing only: the toing choice when selected, toing mini buttons and the toing CTA.
- **toing Mist** (toing-tint): reserved toing tint, declared alongside toing.

### Neutral
- **Ink** (ink): headings and body text.
- **Ink 75** (ink-75): secondary lines, dish names in the menu row, ghost button labels, how-to copy.
- **Ink 60** (ink-60): meta, placeholders, notes, struck MRP, unselected choice labels.
- **Ink 15** (ink-15): hairline borders on white buttons, pills, slots, the outlet timeline rule.
- **Ink 08** (ink-08): dividers between list rows and the product photo frame.
- **White** (white): the page and every card.
- **Well Grey** (well): 12px section bands, the choice track, image placeholders, empty product cards, neutral icon wells.
- **Alert Red** (red-text on red-tint): errors and warnings, as Swiggy's pink alert strip (5.25:1).
- **Veg / Non-veg** (veg, nonveg): only inside the veg and non-veg marks.
- **Chip Scrim** (chip-scrim): the dark chip behind white text on the orange band: the status and delivery chips, and the Android setup subtitle. It exists for contrast: white on it over #FF5200 reaches 5.4:1, where white on bare orange is 3.25:1.
- **Timeline Dot** (timeline-dot): the dots on the outlet timeline (outlet, delivery time), on the ink-15 rule.
- **Button Shadow Ink** (shadow-button, shadow-button-strong): the warmer shadow colour used only for white buttons on content: mini buttons at 8%, the ORDER button on the dish photo at 12%. Card and bar shadows use rgba(27,30,36) instead.

### Named Rules
**The Small Orange Rule.** Orange text or orange fills under 19px bold use Readable Orange (#CF3E00), never Swiggy Orange. White on #FF5200 is allowed only at 19px+ at 800 weight, or on the rgba(0,0,0,.25) chip.

**The Small Green Rule.** Green text under 19px bold uses Readable Green (#116649). Swiggy Green (#1BA672) appears as text only in the 19px ORDER label and as the star disc.

**The Fenced Sub-brand Rule.** Instamart Blue appears only in Instamart parts; toing Green appears only on toing choices. Swiggy Orange is never used inside an Instamart result.

## Typography

**Display Font:** Urbanist, set on the web app's body as `"Urbanist", system-ui, -apple-system, Roboto, sans-serif`, which every role inherits.
**Body Font:** the same family. Inputs (web and Android) and every Android screen use the shorter stack `"Urbanist", system-ui, sans-serif`.
**Label/Mono Font:** none; prices and counts use tabular numerals.

**Character:** One geometric sans standing in for Swiggy's Gilroy, self-hosted as a variable font (100-900). Weight does the hierarchy work: 800 for names, titles and actions, 700 for meta that must be found, 500 for prose.

### Hierarchy
- **Title** (800, 26px, 1.15): the restaurant or result name at the top of a result.
- **Header** (800, 22px, 1.1): the app name in the orange band (19px in the pop-up sheet).
- **Section** (800, 19px): section heads (From Instagram or YouTube, Try a sample, From the reel), the dish name in the menu row (in ink-75), Android step heads. The same size and weight carry the CTA and ORDER labels.
- **Item** (800, 17px, 1.2): place names, pick-list names, the uppercase tile name (tracked +0.2px), the details summary.
- **Body** (400, 16px, 1.4, -0.2px): base text and field input (input at 500).
- **Support** (500, 15px): sub-lines, the tile's second line (700, ink-75), alerts (600).
- **Meta** (700 or 500, 14px): ratings, cuisines, open state, pills, chips, notes and how-to steps (500).
- **Small** (500, 13px): tile sub-lines, footer, sizes, the caption under ORDER.
- **Caption** (600, 12px): the sub-label under each Swiggy/toing option; the discount flag uses the same 12px at 800.
- **Ad tag** (700, 11px, 0 tracking): the "Ad" mark beside sponsored names, the smallest text in the system.
- **Note heading** (800, 21px, Android only): the heading of the Android app's own note screens (sending, can't reach the server).

### Named Rules
**The Heavy-Light Rule.** Things you scan for are 800; things you read are 500. 600 and 700 fill the gap for meta and alerts; 300 and below are never used.

**The Tight Heading Rule.** Headings track at -0.45px and body at -0.2px. Positive tracking appears only on the uppercase tile name (+0.2px) and the uppercase ORDER label (+0.3px).

## Layout

A single centred column, max 560px with 16px side gutters, phone-first (360-430px, and the 88%-height pop-up sheet over Instagram). The home stacks the orange band with search, two category tiles side by side (12px gap), a three-column how-to, and a horizontally scrolling row of sample pills that bleeds to the screen edge. Results stack: back link, title block, a 12px #F0F0F5 well band that bleeds edge to edge (20px above and below), then the found item. When a result has an action, the page reserves the 76px sticky bar height plus 24px at the bottom.

Rhythm runs on 4/6/8/12/16/20px; 12px is the default gap between cards, tiles and list items, 14px the vertical padding of list rows. At 760px and up, the band grows to 22-24px padding, tiles to 20/18px padding with 128px photos, and the pills wrap instead of scrolling. The Android setup screen uses the same column at 18px gutters, with each step separated by a 12px well border.

## Elevation & Depth

Hybrid: wells and hairlines separate sections; small ambient shadows in a cool near-black lift white cards and white buttons. Coloured shadows appear only under the filled CTA, tinted with its own colour. No hard offset shadows, no blur effects.

### Shadow Vocabulary
- **Card** (`box-shadow: 0 2px 8px rgba(27, 30, 36, 0.08)`): category tiles, pills, outline buttons, the selected choice.
- **Product** (`box-shadow: 0 0 8px rgba(27, 30, 36, 0.1)`): Instamart product cards, the even all-round glow Instamart uses.
- **Lift** (`box-shadow: 0 6px 20px rgba(27, 30, 36, 0.12)`): the round photos breaking out of the category tiles.
- **Button on photo** (`box-shadow: 0 3px 8px rgba(40, 44, 63, 0.12)`): the ORDER button sitting on the dish photo.
- **Band control** (`box-shadow: 0 4px 12px rgba(115, 30, 0, 0.18)`): white search field and Find button on the orange band.
- **CTA glow** (`box-shadow: 0 4px 12px rgba(207, 62, 0, 0.25)`): the orange CTA; blue, green and toing variants use their own colour at 25%.
- **Bar** (`box-shadow: 0 -4px 16px rgba(27, 30, 36, 0.1)`): the sticky action bar.

### Named Rules
**The Wells Not Boxes Rule.** Sections of a result are split by a full-bleed 12px #F0F0F5 band, never by bordered panels.

## Shapes

Gently rounded throughout, scaled to the element: 4px for the Ad tag, 6px for the in-flow discount tag on product cards without a photo, 8px for buttons and chips, 12px for fields, photos, the CTA and icon wells, 16px for product cards and hero images, 20px for the category tiles; 10px and 14px sit between as nested or list sizes (tile button, slots, choice track, place photos). The selected Swiggy/toing option is 11px, a step inside its 14px track so the nested corners read as one shape. Circles for the rating disc, the tile photos, status dot and progress ticks. White buttons carry a 1px ink-15 hairline (0.8px on Instamart's Open button). The Instamart discount flag is the one asymmetric shape (10px 0 8px 0), clipped into the card's corner over the photo; on a card without a photo it becomes a plain 6px-radius tag.

## Components

### Buttons
- **Shape:** 8px for row-level buttons, 12px for full-width and banded buttons.
- **Primary (CTA):** full width, 54px min height, Swiggy Orange fill, white 19px/800 label with a trailing arrow icon, CTA glow. Variants: Instamart Blue, Readable Green, toing Green. Lives only in the sticky bar (and the Android setup bar).
- **ORDER:** the signature. White, 112px by 44px, 8px radius, ink-15 hairline, Swiggy Green 19px/800 uppercase label, overlapping the bottom edge of the dish photo the way Swiggy places ADD. Without a photo it stands alone, full width of its column.
- **Mini:** white, 40px tall and at least 44px wide, 8px radius, hairline and a faint shadow, Readable Orange 14px/800 (toing variant in toing Green, Instamart's Open in Instamart Blue). On a place row and a product card, the Swiggy or Open link stretches over the whole row or card, so the row is the tap target (a pressed row tints ink-08, a pressed card rings in blue tint); the toing mini sits above that stretch.
- **Outline / Ghost:** white 50px buttons at 12px radius, full width on phones; outline labels in Readable Orange (Show free tables today), ghost labels in ink-75 (Or add a screenshot on the home, Turn on automatic screenshots).
- **Find:** white 50px on the band, Readable Orange 16px/800.
- **Text link:** Readable Orange 15px/800 with a leading icon, no underline.
- **Press:** buttons nudge down 1px on `:active`; tiles scale to 0.985. Focus is a 3px orange ring at 55% alpha, 2px offset.

### Chips
- **Status chip (header):** rgba(0,0,0,.25) on the orange band, white 14px/700, 8px radius, with a live dot or location icon (5.4:1).
- **Step chips (Android):** done in Green Mist with Readable Green, to-do in Well Grey with ink-75, 14px/800, 8px radius.
- **Sample pills:** white, 12px radius, hairline plus card shadow, ink-75 14px/700; the Instamart pill in Instamart Blue.
- **Ad mark:** 11px/700 ink-60 in a 4px-radius hairline box beside sponsored names.

### Cards / Containers
- **Category tile:** white, 20px radius, card shadow, 196px min height. Uppercase 17px/800 name, a 15px/700 line, a 13px sub-line, a small filled button at the foot (Readable Orange for Food, Instamart Blue for Instamart) and a round real photo cropped off the bottom-right corner.
- **Instamart product card:** white, 16px radius, product glow, 10px padding; square photo frame in an ink-08 hairline at 12px radius; name 15px/700 clamped to two lines; price 16px/800 with the MRP struck below; Open button at the foot. A single product lays out as a 150px photo beside the text. The discount flag (white 12px/800 on deep green) is a two-line corner ribbon over the photo ("11%" over "OFF"); when the card has no photo it leaves the corner and joins the card's flow as a one-line tag ("11% OFF", 6px radius, 3px 7px padding) above the name, so it never floats over text. Not found: a Well Grey card without shadow.
- **Alert:** Alert Red text on its tint, 12px radius, 12px 14px padding, info icon, 15px/600.
- **Note:** no box; 14px/500 ink-60 with an info icon, for honest caveats (sample data, fallback location, toing menu may differ). A sample (demo) result carries the made-up-sample note and shows no distances anywhere (outlet line, place rows, Dineout copy), since made-up places have no true distance from the viewer.
- **Offer:** Green Mist chip, Readable Green 14px/700, 8px radius.

### Inputs / Fields
- **Search field:** white on the orange band (as Swiggy's home search sits on colour), 50px, 12px radius, leading link icon, ink-60 placeholder, band-control shadow. Focus adds a 3px white ring at 70%.
- **Android field:** the same shape in Well Grey on white, 52px, 15px/600 input.

### Navigation
- **Header band:** full-width Swiggy Orange, the app mark (40px, 32px in the pop-up) beside the 22px/800 name and the status chips; a 44px round translucent-white icon button at the right; the search row below on the home. On results and in the pop-up the band compacts (32px mark, 19px name, only the delivery chip) and the search hides.
- **Back link:** ink-75 15px/700 with an arrow, no box, a 44px tap target. The phone's back gesture and the browser's back button do the same: each result is one history entry above the home.

### Menu Row (signature)
The found dish drawn as a Swiggy menu row: a two-column grid (text, then a 132px photo column, 16px gap). Left: veg/non-veg mark with tags, dish name 19px/800 in ink-75, price 17px/700 with struck MRP, rating in Readable Green. Right: 132x124px photo at 12px radius with the ORDER button straddling its bottom edge and a 13px "on Swiggy" caption below.

### Swiggy / toing Choice
A segmented two-way choice: Well Grey track at 14px radius and 4px padding, two 52px options at 11px radius. Unselected labels are ink-60 16px/800; the selected option turns white with the card shadow and its own colour (Readable Orange for Swiggy, toing Green for toing). Swiggy is always first.

### Place Row
List rows split by ink-08 hairlines: a 92px photo at 14px radius, name 17px/800, rating, a 14px/500 ink-60 line with the matched item in ink-75/700, and a stack of mini buttons at the right.

### Sticky Action Bar
Fixed to the bottom, white, bar shadow, 10px 16px padding plus the safe-area inset, slides up on entry. Holds the screen's one action as a CTA (and an error line above it in Alert Red when the action fails): order, book, see all, add to cart, try again, and Add a screenshot when there was nothing to read.

### Step List
Two forms. Home how-to: three columns, each a 40px Well Grey icon well at 12px radius (the brand step filled orange with the white mark) over 14px/500 copy with the key word at 800. Reading progress: rows of 16px/700 text led by a Readable Green tick disc (done, text drops to ink-60), a live state, or an ink-15 ring (next, at 600).

### Motion
One ease, cubic-bezier(0.16, 1, 0.3, 1). Results rise 18px over 0.55s, the bar slides up over 0.5s, the details chevron turns over 0.3s, the choice cross-fades over 0.25s. Loading uses Swiggy's grey shimmer (1.3s) and a 0.8s orange spinner. Reduced motion removes every animation and transition.

## Do's and Don'ts

### Do:
- **Do** use Readable Orange (#CF3E00) for every orange label or fill below 19px bold, and Readable Green (#116649) for every small green label.
- **Do** separate result sections with a full-bleed 12px Well Grey band.
- **Do** keep one filled primary action per state, in the sticky bottom bar; everything else is a white button with an ink-15 hairline.
- **Do** keep sub-brand colour inside its sub-brand: Instamart Blue in Instamart parts, toing Green on toing choices.
- **Do** step text colour by ink opacity (92/75/60%), not by new greys.
- **Do** show the found item the way Swiggy draws it: a menu row for a dish, a product card for Instamart, list rows for places.
- **Do** drop any figure a sample result cannot truthfully show (distances), rather than displaying a made-up one.

### Don't:
- **Don't** put white text on Swiggy Orange below 19px/800 unless it sits on the rgba(0,0,0,.25) chip.
- **Don't** use Swiggy Orange inside Instamart results or for toing choices.
- **Don't** use Swiggy's logo or wordmark; the app mark is its own.
- **Don't** fill secondary buttons with colour; only the CTA, the tile buttons and the Instamart badge are filled.
- **Don't** wrap result sections in bordered panels; use wells and hairline row dividers.
- **Don't** set text below weight 400 or add a second typeface.
