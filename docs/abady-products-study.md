# Abady products study (2026-12-13)

Read-only study of abadystore.com: its whole catalogue through the storefront API, and its
pages on desktop (1440) and phone (375). Nothing was added to its cart or changed.

## The catalogue

63 categories, about 450 products. Every product is one of two Salla types:

| Kind | Salla type | Fields the shopper fills | Examples |
|---|---|---|---|
| Top-up by ID | `service` + custom form | one `number` field (the ID) | PUBG, Ludo, Sawa Play, Baloot, Jawaker, Delta Force |
| Top-up by ID + second field | `service` | two `number` fields (ID + zone) | Mobile Legends |
| Top-up by ID + server | `service` | `number` + a required `single-option` / `multiple-options` list | Undawn, Arena of Valor |
| Named items | `service` | `number` (a player tag like `#GF5KL9HG`) | PUBG popularity, outfits |
| Codes | `codes` | none | PUBG pins, iTunes, PlayStation, Google Play, Razer, Xbox |
| Codes by region | `codes` in a parent with region sub-categories (سعودي / أمريكي) | none | iTunes, PlayStation, Google Play, Amazon |
| Gift balance | `codes` with `digital-code-value` (amount list) | pick an amount | رصيد عبادي |
| Installment | a separate category of the same packs | same as the cash version | ببجي تقسيط, يلا لودو تقسيط |

Other data worth handling:
- `promotion_title` on many packs: «الأكثر طلباً 🔥», «تسليم فوري», «+14 نقطة رويال 👑».
- `subtitle`: «كاش باك فوري», «نقاط ولاء و مكافآت فورية».
- Codes are `giftable`; top-ups are not. Codes have a small `max_quantity` (stock).
- Option types seen that our engine did not list before: `country`, `digital-code-value`,
  `single-option`, `multiple-options` (all pick lists).

## How Abady shows them

Category page (desktop: packs on one side, «أكمل الشراء» panel on the other; phone: stacked):

1. Banner: game image, game name, the chosen pack, and a region badge (🇸🇦 سعودي).
2. Tabs inside the game: «نشحنها لك / أكواد / تقسيط» (sibling categories of one game).
3. «اكسب كاش باك مع الطلب» strip, always shown.
4. Step «بلد الحساب» with flag pills when the category has region sub-categories,
   plus the warning «لازم يطابق بلد حسابك، وإلا ما يشتغل الكود».
5. Step «اختر الفئة»: **short pack names** — the words every pack shares are dropped
   («نشحن لك 10 شدة» → «10 شدة», «ستور بلايستيشن سعودي 100 ريال» → «100 ريال»).
6. Panel: pack summary, the ID field relabelled «آيدي حسابك في {اللعبة}» with
   «وين ألقاه؟» and the hint «أرقام بس – تلقاه في صفحتك داخل اللعبة», quantity, total
   with the old price struck, Apple Pay, «اشترِ الآن» and a cart icon.
7. A category with one product opens that product's page directly (رصيد عبادي).
8. A server list (Undawn) falls back to Salla's plain form: Abady's weak spot.

Quick buy (`/quick-buy`, the middle button of the phone dock):

1. One tile per **game** (ببجي, يلا لودو, ايتونز…), with the category's own picture; chips
   الكل / ألعاب / متاجر التطبيقات / اتصالات / تسوق / تقسيط.
2. Tapping a game: a yellow card with its picture, «نشحنها لك · ببجي», «تغيير», and the
   tabs نشحنها لك / أكواد / تقسيط.
3. «الفئة. كم تبي؟» with bare amounts (10, 60, 325…).
4. After a pick it folds to «الفئة 10 شدة · تغيير», then «الآيدي. وين نشحنها؟» with the field.
5. Pinned bar: «ببجي · 10 شدة · 1.49» with «أضف وادفع» and «أضف للسلة».

## Where our theme differs

| # | Ours today | Abady | Proposal (setting → default) |
|---|---|---|---|
| 1 | Full pack names («985 شحن شدات») | Short names | `pack_names`: full / short → **short**: drop the words all packs of the category share; never touch a name that would become empty |
| 2 | Region sub-categories listed as links | «بلد الحساب» step with flags and a warning | `region_step` → **on**: a parent whose sub-categories hold the packs shows them as region pills; Salla's `country` option the same way |
| 3 | Quick buy lists every category (39 tiles, installment and duplicates included) | One tile per game, tabs inside | **group by the merchant's buy ways** (the existing `buy_ways`); a category that is a tab of a group is not a tile of its own |
| 4 | Letter tiles when a category has no picture | Real pictures | **fallback to the first product's picture** before the letter |
| 5 | The merchant's field label as written («ضع هنا ايدي ببجي(ل…») | «آيدي حسابك في {اللعبة}» + hint | `id_label` text with `{game}` → **empty = merchant's label**; filled = used for the first required ID field of direct top-ups |
| 6 | Server lists drawn by Salla's form | Same (plain) | draw required pick lists as **chips**, like the packs |
| 7 | Cashback shown after a pick | Strip always on top | **always on top** when the store has cashback |
| 8 | Quick buy: «اختر الفئة» + full names | «الفئة. كم تبي؟» + bare amounts | same short names as #1 in quick buy |
| 9 | One-product category shows the packs view | Opens the product page | `single_product_opens_page` → **on** |
| 10 | Banner shows the pack | Banner shows pack + region badge | add the region badge |

Every default above follows the store's own Salla data (categories, sub-categories,
product types, options), not its wording, so it behaves the same in any games store.
