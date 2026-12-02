# Tommy Grips design notes

## Five-line direction
- Product: silicone grip donuts, sold as a pair, that target the Hegu pressure point so dirt bike and motocross riders fight arm pump.
- Character: loud, gritty, race-day. Chrome and electric blue on black, straight from the logo.
- World: the pits and the start gate. Black paddock at night, handlebars, the blister pack on the shop wall.
- Moments: the home hero (big product photo with live color swatches) and the product gallery. Everything else stays quiet.
- Signature: the grip ring. A small hollow circle (the product's own silhouette) is the color swatch, the list marker, and the cart count badge. Used the same way everywhere.

Directions considered (5b): A "Pit board" (black, chrome, logo blue, condensed type, picked), B "Gate drop" (start-gate yellow and black, rejected: not the brand's colors), C "Garage white" (light paper background, rejected: fights the black logo artwork and the dark product photos).

## Tokens
- --bg #07080c, --panel #0e1017, --line rgba(255,255,255,0.08), --ink #eef0f6, --ink-2 #b4b8c6, --muted #8a8fa0
- --blue #1a6fff (accent, used for the one primary action per screen), --blue-ink #6ea1ff (links on dark)
- Radius: 12px panels, 8px buttons and inputs, 50% only for the ring swatches.
- Spacing on a 4px grid. Section padding clamp(56px, 9vw, 110px). Max width 1180px.

## Type
- Display: Teko 500/600, uppercase allowed for H1 and H2 only (race-number feel, already the brand's look). Max desktop H1 ~96px.
- Body and UI: Barlow 400/500, sentence case. Barlow Condensed 500 for small labels, sentence case, no letter-spaced eyebrows.
- Tabular figures on all prices.

## Rules
- No glows, colored shadows, gradient text, hue gradients or ambient blobs. A dark scrim over a photo is fine.
- No emoji icons. One inline SVG icon set (stroke 1.75, 20px).
- Motion: one easing (cubic-bezier(.2,.7,.2,1)), 160 to 240ms, no loops, no transition-all, no card hover scale. Respect prefers-reduced-motion.
- One label per action: "Add to cart", "Checkout", "Shop grips".
- No claim, review, price or policy that is not in public/data/products.js or the original site. Unknown facts render as "Coming soon" text, never as fake specifics.
