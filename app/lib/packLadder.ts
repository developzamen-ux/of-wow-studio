/**
 * The "ladder" pack picker: packs of one game lined up by size, so the shopper slides
 * along them. Everything comes from Salla's data: the size is the one number in the
 * pack's (short) name, the price is its price. A list where that does not hold for
 * every pack (two numbers in a name, a name without one, different units) gets no
 * ladder, and the picker stays a grid: nothing is guessed.
 */

/** The `pack_picker` dropdown setting (a string, or `[{ value }]`): true for "ruler". */
export function ladderPicker(settings: unknown): boolean {
  const raw = (settings as { pack_picker?: unknown } | undefined)?.pack_picker;
  const value = Array.isArray(raw) ? (raw[0] as { value?: unknown } | undefined)?.value : raw;
  // The grid is the default: the ladder only when the merchant picks «مسطرة», and
  // only when the packs fit it. The value is "ruler", not the old "ladder": versions
  // up to 1.25.0 defaulted to "ladder", and Salla keeps a store's saved value across
  // updates, so matching "ladder" would keep old stores on the ruler.
  return value === 'ruler';
}

export interface LadderPack {
  id: string;
  /** The pack's size as written in its name: 660 in «660 شدة». */
  amount: number;
  /** The words every pack's name shares, shown after the size: «شدة». */
  unit: string;
  price: number;
  /** The regular price when the pack is on sale. */
  was?: number;
  out: boolean;
}

/** Arabic-Indic and Persian digits as ASCII. */
const toAscii = (s: string) =>
  s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

/** One number as stores write it: 1,463,320 · 1.463.320 · 68.500 · 10M · 500K · M10. */
const NUMBER = /(?:[kKmM]\s?)?\d[\d,٬.]*(?:\s?[kKmM](?![a-zA-Z]))?/g;
/** Arabic words that multiply the number before them. */
const SCALE_WORDS: Array<[RegExp, number]> = [
  [/^\s*(?:مليون|ملايين)(?=$|\s)/, 1e6],
  [/^\s*(?:ال[فاآ]|[اأآ]لف|آلاف|الاف)(?=$|\s)/, 1e3],
];

/** «68.500» and «1.463.320» are thousands; «29.99» and «10.5» are fractions. */
const toNumber = (raw: string) => {
  const digits = raw.replace(/[,٬]/g, '');
  if (/^\d{1,3}(?:\.\d{3})+$/.test(digits)) return Number(digits.replace(/\./g, ''));
  return /^\d+(\.\d+)?$/.test(digits) ? Number(digits) : NaN;
};

/** The single number of a pack name and the words around it, or nothing. */
export function packAmount(name: string): { amount: number; unit: string } | undefined {
  const text = toAscii(String(name ?? '')).trim();
  const found = text.match(NUMBER);
  if (!found || found.length !== 1) return undefined;
  const raw = found[0].replace(/\s+/g, '');
  const scale = /[mM]/.test(raw) ? 1e6 : /[kK]/.test(raw) ? 1e3 : 1;
  let amount = toNumber(raw.replace(/[kKmM]/g, '')) * scale;
  let after = text.slice(text.indexOf(found[0]) + found[0].length);
  if (scale === 1) {
    for (const [re, by] of SCALE_WORDS) {
      const m = re.exec(after);
      if (m) {
        amount *= by;
        after = after.slice(m[0].length);
        break;
      }
    }
  }
  if (!(amount > 0)) return undefined;
  const before = text.slice(0, text.indexOf(found[0]));
  const unit = `${before} ${after}`.replace(/\s+/g, ' ').trim();
  return { amount, unit };
}

interface PackInput {
  id: string;
  name: string;
  price: number;
  regular?: number;
  out: boolean;
}

/**
 * The ladder, smallest first, or nothing when the packs don't make one: fewer than
 * three, a name without exactly one number, units that differ, or two packs of the
 * same size.
 */
export function buildLadder(packs: readonly PackInput[]): LadderPack[] | undefined {
  if (packs.length < 3) return undefined;
  const rows: LadderPack[] = [];
  for (const p of packs) {
    const size = packAmount(p.name);
    if (!size || !(p.price > 0)) return undefined;
    rows.push({
      id: p.id,
      amount: size.amount,
      unit: size.unit,
      price: p.price,
      was: p.regular && p.regular > p.price ? p.regular : undefined,
      out: p.out,
    });
  }
  // One kind of thing: the words every name shares («شدات» in «60 شدات ببجي» and
  // «1800 شحن شدات») are the unit shown. Names with no word in common (gems and UC
  // in one list) are not one ladder.
  const unit = sharedWords(rows.map((r) => r.unit));
  if (unit === undefined) return undefined;
  if (new Set(rows.map((r) => r.amount)).size !== rows.length) return undefined;
  return rows.map((r) => ({ ...r, unit })).sort((a, b) => a.amount - b.amount);
}

/**
 * The words found in every text, in the order of the first one; "" when every text is
 * empty (bare numbers like «50K»), nothing when they share no word.
 */
function sharedWords(texts: readonly string[]): string | undefined {
  const words = texts.map((t) => t.split(/\s+/).filter(Boolean));
  if (words.every((w) => !w.length)) return '';
  // «شدة» and «شدات» are one unit: a word matches its singular or plural.
  const stems = words.map((w) => w.map(stem));
  const shared = words[0].filter((word) => stems.every((w) => w.includes(stem(word))));
  return shared.length ? shared.join(' ') : undefined;
}

/** A word without its Arabic plural or feminine ending: «شدات», «شدة» → «شد». */
const stem = (word: string) => word.replace(/(?:ات|ة|ه)$/, '') || word;

/** A pack the grid shows by its name: its name holds no single size. */
export interface NamedPack {
  id: string;
  name: string;
  price: number;
  was?: number;
  out: boolean;
}

/** A unit's words without their endings, in any order: «شدة ببجي» and «شدات ببجي» are one. */
const unitKey = (unit: string) => unit.split(/\s+/).filter(Boolean).map(stem).sort().join(' ');

/**
 * The one grid every list of packs is drawn with: the packs whose name is one size of
 * the list's unit, smallest first, and every other pack kept by its name after them. When
 * the units differ («10,000» beside «هيلوكبتر فوري 125K») the unit most packs share is
 * the sizes, and the rest are named. Fewer than three of a kind: all by name.
 */
export function buildPackGrid(packs: readonly PackInput[]): { sized: LadderPack[]; named: NamedPack[] } {
  const rows = packs
    .filter((p) => p.price > 0)
    .map((p) => ({ p, size: packAmount(p.name), was: p.regular && p.regular > p.price ? p.regular : undefined }));
  const units = rows.flatMap((r) => (r.size ? [r.size.unit] : []));
  // A bare size («325») is the same unit as its neighbours («70 شدة ببجي»): only the
  // sizes that name a unit must share it.
  // Where most sizes are bare («10,000», «60,000»), one that says more is another thing.
  const worded = units.filter(Boolean);
  // …unless those that say more all say the same thing («70 شدة ببجي», «120 شدة ببجي»
  // among «325», «660»): then that is the store's one unit, worded on a few only.
  const oneWorded = worded.length >= 2 && worded.every((u) => unitKey(u) === unitKey(worded[0]));
  const mostlyBare = !oneWorded && units.length - worded.length > worded.length;
  const shared = !worded.length ? '' : mostlyBare ? undefined : sharedWords(worded);
  let unit = shared;
  let fits = (own: string) => shared !== undefined || !own;
  if (shared === undefined) {
    const count = new Map<string, number>();
    for (const u of units) count.set(unitKey(u), (count.get(unitKey(u)) ?? 0) + 1);
    const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
    unit = units.find((u) => unitKey(u) === top) ?? '';
    fits = (own) => !own || unitKey(own) === top;
  }
  // Two packs of one size that say more than the size («125K فوري», «125K جحفلة») keep their names.
  const seen = new Map<number, number>();
  for (const { size } of rows) if (size && fits(size.unit)) seen.set(size.amount, (seen.get(size.amount) ?? 0) + 1);
  const isSized = ({ size }: (typeof rows)[number]) =>
    !!size && fits(size.unit) && ((seen.get(size.amount) ?? 0) < 2 || !size.unit || unitKey(size.unit) === unitKey(unit ?? ''));
  const enough = rows.filter(isSized).length >= 3;
  const sized: LadderPack[] = [];
  const named: NamedPack[] = [];
  for (const row of rows) {
    const { p, size, was } = row;
    if (enough && size && isSized(row)) sized.push({ id: p.id, amount: size.amount, unit: unit ?? '', price: p.price, was, out: p.out });
    else named.push({ id: p.id, name: p.name, price: p.price, was, out: p.out });
  }
  return { sized: sized.sort((a, b) => a.amount - b.amount), named };
}

const unitPrice = (p: LadderPack) => p.price / p.amount;

/**
 * How much a pack saves, in whole percent: the unit price against the smallest pack
 * on sale, or Salla's own sale price, whichever is more. 0 when it saves nothing.
 */
export function packSaving(ladder: readonly LadderPack[], pack: LadderPack): number {
  const base = ladder.find((p) => !p.out) ?? ladder[0];
  const perUnit = base === pack ? 0 : 1 - unitPrice(pack) / unitPrice(base);
  const sale = pack.was ? 1 - pack.price / pack.was : 0;
  const best = Math.round(Math.max(perUnit, sale) * 100);
  return best >= 1 ? best : 0;
}

/** The three packs on sale that save the most, by size; fewer when fewer save. */
export function topDeals(ladder: readonly LadderPack[], count = 3): LadderPack[] {
  return ladder
    .filter((p) => !p.out && packSaving(ladder, p) > 0)
    .sort((a, b) => packSaving(ladder, b) - packSaving(ladder, a) || a.amount - b.amount)
    .slice(0, count)
    .sort((a, b) => a.amount - b.amount);
}

export interface Upgrade {
  pack: LadderPack;
  /** What the shopper pays on top. */
  extra: number;
  /** How much cheaper each unit is, in whole percent. */
  cheaper: number;
}

/**
 * The next bigger pack on sale when its unit price is lower than the chosen one's:
 * «زد 52 وخذ 1800 شدة، أرخص عليك 19%». Nothing when no bigger pack is cheaper per unit.
 */
export function upgradeFor(ladder: readonly LadderPack[], id: string): Upgrade | undefined {
  const at = ladder.findIndex((p) => p.id === id);
  if (at < 0 || ladder[at].out) return undefined;
  const current = ladder[at];
  const next = ladder.slice(at + 1).find((p) => !p.out);
  if (!next) return undefined;
  const cheaper = Math.round((1 - unitPrice(next) / unitPrice(current)) * 100);
  if (cheaper < 1) return undefined;
  // In halalas, so 49.99 − 29.99 reads 20 and not 20.000000000000004.
  const extra = Math.round((next.price - current.price) * 100) / 100;
  return { pack: next, extra, cheaper };
}

/** A pack's tier, as games colour loot: grey, blue, purple, and gold for the biggest. */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

/**
 * The tier of the pack at `index` in a list of `count` sizes, smallest first: the
 * biggest is legendary, the rest split in thirds. None when fewer than three packs.
 */
export function packRarity(index: number, count: number): Rarity | undefined {
  if (count < 3 || index < 0 || index >= count) return undefined;
  if (index === count - 1) return 'legendary';
  const third = Math.floor((index * 3) / (count - 1));
  return third >= 2 ? 'epic' : third === 1 ? 'rare' : 'common';
}
