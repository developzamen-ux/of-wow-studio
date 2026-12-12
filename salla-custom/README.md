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
