/**
 * What a digital product *is*, read from Salla's own data first and its name second,
 * so the theme behaves the same in any store whatever the merchant calls things.
 *
 * Salla data (never depends on wording):
 * - `type: 'codes'`                       → a code delivered automatically
 * - `type: 'service'` + custom form       → topped up for the shopper (the form takes the ID)
 * - `type: 'service'` + a text option     → the same, the option takes the ID / phone / email
 * - `is_wallet_gift_card`                  → store wallet credit
 * - `type: 'digital'`                     → a file to download
 * - `group_products` / bundle              → a bundle
 *
 * The name (hints only): the amount and its unit ("2,125 شدة", "50K كوينز", "$25"),
 * the region ("سعودي", "Global") and a subscription's length ("شهر 30 يوم").
 */

export type SellMode = 'topup' | 'code' | 'wallet' | 'digital' | 'bundle' | 'service' | 'other';
export type InputKind = 'id' | 'phone' | 'email' | 'login';

export interface ProductAmount {
  /** Grouped Western digits: "2,125". */
  value: string;
  /** The number itself, for sorting. */
  number: number;
  /** Canonical unit ("شدة", "ماسة") or currency ("ريال", "$"). */
  unit: string;
  kind: 'unit' | 'currency';
}

export interface ProductProfile {
  mode: SellMode;
  /** What the shopper must give before buying, if anything. */
  input?: InputKind;
  /** Where that input is taken: the product's options (on the page) or Salla's custom form. */
  inputVia?: 'options' | 'form';
  amount?: ProductAmount;
  region?: string;
  /** "شهر", "3 أشهر", "سنة": a subscription's length. */
  duration?: string;
  /** Read from Salla's product type, or guessed from the name (a type like `product` says nothing). */
  source: 'data' | 'name';
}

export interface ProfileSource {
  name?: string | null;
  type?: string | null;
  has_custom_form?: boolean | null;
  is_wallet_gift_card?: boolean | null;
  has_bundle_products?: boolean | null;
  options?: { name?: string | null; type?: string | null }[] | null;
}

/* ---------- words ---------- */

const fold = (s: string) =>
  s
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة(?=\s|$)/g, 'ه')
    .replace(/ى(?=\s|$)/g, 'ي')
    .toLowerCase();

/** Spellings of each unit sold in games, folded, to one canonical word. */
const UNIT_SPELLINGS: Record<string, string[]> = {
  شدة: ['شده', 'شدات', 'uc'],
  ماسة: ['ماسه', 'ماسات', 'الماس', 'الماسه', 'diamond', 'diamonds'],
  جوهرة: ['جوهره', 'جواهر', 'مجوهره', 'مجوهرات', 'gems', 'gem'],
  ذهب: ['ذهب', 'gold', 'قولد', 'جولد'],
  ورقة: ['ورقه', 'اوراق', 'ورق'],
  شعبية: ['شعبيه', 'popularity'],
  توكن: ['توكن', 'توكنز', 'token', 'tokens'],
  كوينز: ['كوينز', 'كوين', 'عملات', 'عمله', 'coins', 'coin'],
  كريستالة: ['كريستاله', 'كريستال', 'crystals', 'crystal'],
  نقطة: ['نقطه', 'نقاط', 'points', 'point', 'بوينت', 'بوينتس'],
  بوند: ['بوند', 'bonds', 'bond'],
  'V-Bucks': ['v-bucks', 'vbucks', 'فيبكس', 'في بكس'],
  روبوكس: ['روبوكس', 'robux'],
  RC: ['rc'],
  NC: ['nc'],
  كاش: ['كاش', 'cash'],
  CP: ['cp'],
};
const UNIT_OF = new Map<string, string>();
for (const [canon, list] of Object.entries(UNIT_SPELLINGS)) {
  UNIT_OF.set(fold(canon), canon);
  for (const w of list) UNIT_OF.set(fold(w), canon);
}

const CURRENCY_OF: Record<string, string> = {
  ريال: 'ريال',
  'ر.س': 'ريال',
  sar: 'ريال',
  '$': '$',
  دولار: '$',
  دلاور: '$',
  دولارات: '$',
  usd: '$',
  درهم: 'درهم',
  aed: 'درهم',
  يورو: '€',
  '€': '€',
  eur: '€',
  جنيه: 'جنيه',
  '£': '£',
};

const REGIONS: [RegExp, string][] = [
  [/(?:^|\s)(?:ال)?سعودي(?:ه)?(?:\s|$)|\bksa\b|\bsa\b/, 'سعودي'],
  [/(?:^|\s)(?:ال)?امريكي(?:ه)?(?:\s|$)|\busa?\b/, 'أمريكي'],
  [/(?:^|\s)(?:ال)?اماراتي(?:ه)?(?:\s|$)|\buae\b/, 'إماراتي'],
  [/(?:^|\s)(?:ال)?كويتي(?:ه)?(?:\s|$)/, 'كويتي'],
  [/(?:^|\s)(?:ال)?بريطاني(?:ه)?(?:\s|$)|\buk\b/, 'بريطاني'],
  [/(?:^|\s)(?:ال)?اوروبي(?:ه)?(?:\s|$)|\beu\b/, 'أوروبي'],
  [/(?:^|\s)(?:ال)?تركي(?:ه)?(?:\s|$)/, 'تركي'],
  [/الشرق الاوسط|\bme\b|\bmena\b/, 'الشرق الأوسط'],
  [/(?:^|\s)(?:ال)?عالمي(?:ه)?(?:\s|$)|\bglobal\b|\bworldwide\b/, 'عالمي'],
];

/** Name hints for a product whose Salla type says nothing (some stores sell codes as `product`). */
const CODE_WORDS = /(?:^|\s)(?:بطاقه|بطاقات|كود|اكواد|كرت|كروت|قسيمه|card|cards|code|codes|pin|pins|gift)(?:\s|$)/;
const TOPUP_WORDS = /(?:^|\s)(?:نشحن|نشحنها|شحن|id|ايدي|اي دي)(?:\s|$)/;
const SUBSCRIPTION_WORDS = /(?:^|\s)(?:اشتراك|subscription|بلس|plus|pass|باس)(?:\s|$)/;

const INPUTS: [RegExp, InputKind][] = [
  [/كلمه (?:ال)?(?:سر|مرور)|password|باسورد/, 'login'],
  [/جوال|هاتف|موبايل|phone|mobile/, 'phone'],
  [/ايميل|بريد|email|e-mail/, 'email'],
  [/\bid\b|ايدي|اي دي|معرف|رقم (?:ال)?(?:حساب|لاعب)|uid|player/, 'id'],
];

/* ---------- name parsing ---------- */

const toNumber = (raw: string, k?: string) => {
  const n = Number(raw.replace(/,/g, ''));
  if (!Number.isFinite(n)) return null;
  return k ? n * (/m/i.test(k) ? 1_000_000 : 1_000) : n;
};

const grouped = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** Split digits from letters ("100ريال" → "100 ريال", "$25" → "$ 25"), keep thousands commas. */
const tokens = (name: string) =>
  fold(name)
    .replace(/(\d)\s*([kKmM])(?![a-z])/g, '$1$2 ')
    .replace(/(\d)(?=[^\d\s.,kKmM])/g, '$1 ')
    .replace(/([^\d\s.,])(?=\d)/g, '$1 ')
    .split(/[\s\-–—|()]+/)
    .filter(Boolean);

const NUMBER = /^(\d[\d,]*(?:\.\d+)?)([kKmM])?$/;

/**
 * The pack's amount: a number next to a unit ("2125 شدة", "Delta Coins 60" is "60" +
 * "coins") or a currency ("100$", "50 ريال"). A unit beats a currency: "شدات بـ 10$"
 * is still sold in شدة.
 */
export function parseAmount(name: string): ProductAmount | undefined {
  const words = tokens(name);
  let currency: ProductAmount | undefined;
  for (let i = 0; i < words.length; i++) {
    const m = NUMBER.exec(words[i]);
    if (!m) continue;
    let number = toNumber(m[1], m[2]);
    if (number == null || number <= 0) continue;
    // "30 ألف كوينز", "2 مليون ذهب": the word multiplies, the unit comes after it.
    let at = i;
    const scale = ({ الف: 1_000, الاف: 1_000, آلاف: 1_000, مليون: 1_000_000 } as Record<string, number>)[words[i + 1] ?? ''];
    if (scale) {
      number *= scale;
      at = i + 1;
    }
    for (const j of [at + 1, i - 1, at + 2]) {
      const w = words[j];
      if (!w) continue;
      const pair = j === at + 2 ? `${words[at + 1]} ${w}` : w;
      const unit = UNIT_OF.get(w) ?? UNIT_OF.get(pair);
      if (unit) return { value: grouped(number), number, unit, kind: 'unit' };
      const cur = CURRENCY_OF[w];
      if (cur && !currency) currency = { value: grouped(number), number, unit: cur, kind: 'currency' };
    }
  }
  if (currency) return currency;
  // The unit further from its number ("نقاط فيفا بوينت موبايل 12000 - 2024"): the
  // number nearest a unit word anywhere in the name.
  let best: ProductAmount | undefined;
  let bestGap = Infinity;
  words.forEach((w, u) => {
    const unit = UNIT_OF.get(w);
    if (!unit) return;
    words.forEach((n, i) => {
      const m = NUMBER.exec(n);
      const number = m ? toNumber(m[1], m[2]) : null;
      if (number && number > 0 && Math.abs(i - u) < bestGap) {
        bestGap = Math.abs(i - u);
        best = { value: grouped(number), number, unit, kind: 'unit' };
      }
    });
  });
  return best;
}

export function parseRegion(name: string): string | undefined {
  const n = ` ${fold(name)} `;
  return REGIONS.find(([re]) => re.test(n))?.[1];
}

export function parseDuration(name: string): string | undefined {
  const n = fold(name);
  const m = /(\d+)\s*(يوم|ايام|شهر|اشهر|شهور|سنه|سنوات)/.exec(n);
  if (m) {
    const count = Number(m[1]);
    const unit = m[2];
    if (/يوم|ايام/.test(unit)) return count % 30 === 0 ? (count === 30 ? 'شهر' : `${count / 30} أشهر`) : `${count} يوم`;
    if (/سنه|سنوات/.test(unit)) return count === 1 ? 'سنة' : `${count} سنوات`;
    return count === 1 ? 'شهر' : `${count} أشهر`;
  }
  if (/(?:^|\s)(?:شهري|شهر)(?:\s|$)/.test(n)) return 'شهر';
  if (/(?:^|\s)(?:سنوي|سنه)(?:\s|$)/.test(n)) return 'سنة';
  return undefined;
}

/* ---------- profiles ---------- */

function inputFromOptions(options: ProfileSource['options']): InputKind | undefined {
  for (const o of options ?? []) {
    if (o?.type !== 'text' && o?.type !== 'textarea' && o?.type !== 'number') continue;
    const name = fold(String(o.name ?? ''));
    return INPUTS.find(([re]) => re.test(name))?.[1] ?? 'id';
  }
  return undefined;
}

export function productProfile(p: ProfileSource): ProductProfile {
  const name = String(p.name ?? '');
  const optionInput = inputFromOptions(p.options);
  const base: ProductProfile = {
    mode: 'other',
    source: 'data',
    amount: parseAmount(name),
    region: parseRegion(name),
    duration: parseDuration(name),
  };
  if (p.is_wallet_gift_card) return { ...base, mode: 'wallet' };
  if (p.type === 'group_products' || p.has_bundle_products) return { ...base, mode: 'bundle' };
  if (p.type === 'codes') return { ...base, mode: 'code' };
  if (p.type === 'digital') return { ...base, mode: 'digital' };
  if (optionInput) return { ...base, mode: 'topup', input: optionInput, inputVia: 'options' };
  // Every games store surveyed sells ID top-ups as a service with a custom form, whose
  // fields the API does not send: the form asks for the player ID.
  if (p.has_custom_form && (p.type === 'service' || TOPUP_WORDS.test(fold(name)))) {
    return { ...base, mode: 'topup', input: 'id', inputVia: 'form' };
  }
  if (p.type === 'service') return { ...base, mode: 'service' };
  // A type that says nothing (`product`, or none): the name decides.
  const n = ` ${fold(name)} `;
  if (TOPUP_WORDS.test(n) && !CODE_WORDS.test(n)) return { ...base, source: 'name', mode: 'topup', input: 'id' };
  if (CODE_WORDS.test(n) || base.duration || SUBSCRIPTION_WORDS.test(n) || base.amount) {
    return { ...base, source: 'name', mode: 'code' };
  }
  return { ...base, source: 'name' };
}

export interface CategoryProfile {
  /** The mode most of its products share. */
  mode: SellMode;
  input?: InputKind;
  /** The unit most packs are counted in, when most are. */
  unit?: string;
  /** Two regions or more: offer them as a first choice. */
  regions: string[];
  /** Most packs are lengths of a subscription. */
  subscription: boolean;
}

const top = <T,>(list: (T | undefined)[]) => {
  const counts = new Map<T, number>();
  for (const v of list) if (v !== undefined) counts.set(v, (counts.get(v) ?? 0) + 1);
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return best ? { value: best[0], count: best[1] } : undefined;
};

export function categoryProfile(products: ProfileSource[]): CategoryProfile {
  const profiles = products.map(productProfile);
  const n = profiles.length || 1;
  const mode = top(profiles.map((p) => p.mode))?.value ?? 'other';
  const unit = top(profiles.map((p) => p.amount?.unit));
  const regions = [...new Set(profiles.map((p) => p.region).filter((r): r is string => !!r))];
  return {
    mode,
    input: top(profiles.map((p) => p.input))?.value,
    unit: unit && unit.count >= n / 2 ? unit.value : undefined,
    regions: regions.length > 1 ? regions : [],
    subscription: profiles.filter((p) => p.duration).length >= n / 2,
  };
}

/** The picker's question in the store's own unit: "كم شدة تبي؟", "أي بطاقة تبي؟". */
export function pickQuestionFor(profile: CategoryProfile): string {
  if (profile.subscription) return 'كم مدة الاشتراك؟';
  if (profile.unit && !/^[$€£]$|^(?:ريال|درهم|جنيه)$/.test(profile.unit)) return `كم ${profile.unit} تبي؟`;
  if (profile.mode === 'code' || profile.mode === 'wallet') return 'أي بطاقة تبي؟';
  return 'وش تبي؟';
}

/** What the buy step promises, in the shopper's words. */
export function deliveryLine(profile: ProductProfile, what: string): string {
  if (profile.mode === 'topup') {
    const to = { id: 'الآيدي', phone: 'رقم الجوال', email: 'الإيميل', login: 'حسابك' }[profile.input ?? 'id'];
    return profile.inputVia === 'form'
      ? `نشحن ${what} على ${to} اللي تكتبه بعد الإضافة للسلة.`
      : `نشحن ${what} على ${to} اللي تكتبه.`;
  }
  if (profile.mode === 'code') return `${what}، الكود يوصلك فورًا بعد الدفع.`;
  if (profile.mode === 'wallet') return `${what}، يضاف رصيدها لمحفظتك.`;
  if (profile.mode === 'digital') return `${what}، تحمّله فورًا بعد الدفع.`;
  return `${what}، توصلك فورًا بعد الدفع.`;
}
