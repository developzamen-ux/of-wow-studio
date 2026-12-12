# Abady match for the OF WOW preview (Salla custom code)

The preview store runs the Raed Twig theme with custom JS and CSS from the Salla
dashboard (Theme > Advanced customization). These two files sit **after** that code.

- `abady-match.css`: append to the end of the dashboard's custom CSS.
- `abady-match.js`: append to the end of the dashboard's custom JS.

What they change (mobile only, up to 767px):
- PUBG UC packs: 5 compact pills per row, selected pill white with a dark border and price under it, no step numbers, flat cards. The pager dots recompute themselves.
- Yalla Ludo packs: same pill look, keeps the existing 6/4 per page paging.
- UC title in two colours ("الفئة." dark, "كم شدة تبي؟" grey).
- Cart badge hidden when it shows 0 (uses the `data-ow-empty` flag the current JS already sets).
- Home category tiles: image fills the tile, no shadow.

Content, products, prices, cart and checkout are untouched. Tested in a 390px frame
at 360/390/430 widths, nothing cropped; desktop unchanged.

## Quick buy (`quick-buy.js`)

Append to the end of the dashboard's custom JS, after `abady-match.js`.

It takes over the home dock's "تصفّح سريع" button and opens an Abady-style quick buy
sheet: search, the home filters as chips, the category tiles, then the chosen
category's real packs (read live with `salla.product.api.fetch`, available and
in stock only, cheapest first) in a two-row strip. "أضف للسلة" adds the pack with
`salla.cart.api.addItem`; "أضف وادفع" adds it and opens the cart page. A pack that
has options opens its own product page. A category with no ready packs shows a
"افتح القسم" link to the original page. No products, prices or checkout are changed.

Tested at 360/390/430: no cropping, last pack reachable, dock inside the screen.
Add to cart and the cart page were tested on the preview store, then the test item
was removed.

## Every category as quick buy (`live-final/tile-routes.js`, `live-final/quick-all.js`, `live-final/tile-routes.css`)

Added to the end of the dashboard custom JS/CSS on 2026-12-12.

- `tile-routes.js`: home tiles open the store's real category, found by name, instead of the
  old "معاينة فقط" snapshot. A tile with no category in the store keeps its old behaviour.
- `quick-all.js`: every category page (except the 4 PUBG pages, which have their own) shows
  the Abady-style quick buy built from that category's products: question, amount buttons with
  prices, sold-out last, total and confirm line, "اشترِ الآن" (add + cart page) and "أضف للسلة".
  Class prefix `owcq` (the old quick-buy sheet already uses `owq`).
- `tile-routes.css`: stops product-card "+" buttons from making phone pages slide sideways.
