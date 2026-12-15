import { describe, expect, it } from 'vitest';
import { autoQuickBuyGroups, gameSections, payPair, quickBuyGroup, readCategoryName } from '../../app/lib/quickBuyGroups';
import { packAmount } from '../../app/lib/packLadder';
import { cleanPackName, salesPromise } from '../../app/lib/packNames';

type Tree = string | [string, Tree[]];
const build = (list: Tree[]) => {
  let n = 0;
  const ids = new Map<string, string>();
  const mk = (x: Tree): { id_: number; name: string; url: string; sub_categories: unknown[] } => {
    const id = ++n;
    const name = typeof x === 'string' ? x : x[0];
    ids.set(name, String(id));
    return { id_: id, name, url: `/c${id}`, sub_categories: typeof x === 'string' ? [] : x[1].map(mk) };
  };
  return { cats: list.map(mk), id: (name: string) => ids.get(name)! };
};
const tabsOf = (cats: ReturnType<typeof build>['cats'], id: string) => quickBuyGroup(autoQuickBuyGroups(cats as never), id);

describe('category names of the surveyed stores', () => {
  it('reads كاش, اقساط and units', () => {
    expect(readCategoryName('شعبية ببجي كاش')).toMatchObject({ game: 'شعبيه ببجي', installment: false });
    expect(readCategoryName('سوا بلاي اقساط')).toMatchObject({ game: 'سوا بلاي', installment: true });
    expect(readCategoryName('لودو ألماس كاش')).toMatchObject({ game: 'يلا لودو', unit: 'ماس' });
    expect(readCategoryName('يلا لودو - ذهب - تقسيط')).toMatchObject({ game: 'يلا لودو', unit: 'ذهب', installment: true });
  });

  it('pairs each cash part with its installment twin (نمبر براونز)', () => {
    const s = build(['شعبية ببجي تقسيط', 'شعبية ببجي كاش', 'براين روت كاش', 'براين روت تقسيط']);
    const pair = payPair(tabsOf(s.cats, s.id('شعبية ببجي كاش')), s.id('شعبية ببجي كاش'));
    expect(pair.installment?.id).toBe(s.id('شعبية ببجي تقسيط'));
  });

  it('turns unit categories into «ماس | ذهب» (بينقو, نمبر ون, واو برو)', () => {
    const b = build(['لودو ذهب كاش', 'لودو ألماس كاش', 'يلا لودو تقسيط']);
    expect(tabsOf(b.cats, b.id('لودو ذهب كاش'))?.tabs.map((t) => t.label)).toEqual(['ماس', 'ذهب']);
    const n = build(['يلا لودو', 'لودو ألماس']);
    expect(tabsOf(n.cats, n.id('يلا لودو'))?.tabs.map((t) => t.label)).toEqual(['ماس', 'ذهب']);
    const w = build(['يلا لودو ذهب', 'تقسيط يلا لودو ذهب', 'نشحنها لك يلا لودو', 'تقسيط يلا لودو']);
    const g = tabsOf(w.cats, w.id('يلا لودو ذهب'))!;
    expect(g.tabs.map((t) => t.label)).toEqual(['ماس', 'ذهب']);
    expect(payPair(g, w.id('يلا لودو ذهب')).installment?.id).toBe(w.id('تقسيط يلا لودو ذهب'));
    expect(payPair(g, w.id('نشحنها لك يلا لودو')).installment?.id).toBe(w.id('تقسيط يلا لودو'));
  });

  it('joins «تقسيط شدات ببجي» to «نشحنها لك ببجي» (باور)', () => {
    const s = build([['منتجات التقسيط', ['تقسيط شدات ببجي']], ['بطاقات ألعاب', ['نشحنها لك ببجي']]]);
    expect(payPair(tabsOf(s.cats, s.id('نشحنها لك ببجي')), s.id('نشحنها لك ببجي')).installment?.id).toBe(s.id('تقسيط شدات ببجي'));
  });

  it('lists a game’s parts, its own top-up first', () => {
    const s = build(['شعبية ببجي', 'ببجي نشحنها لك', 'ببجي نشحنها لك - تقسيط', 'اكواد ببجي', 'براين روت ببجي', 'سيارات ببجي', 'يلا لودو']);
    const { sections, current } = gameSections(s.cats as never, s.id('ببجي نشحنها لك - تقسيط'));
    expect(sections.map((x) => x.label)).toEqual(['شدات', 'شعبية', 'براين روت', 'سيارات']);
    expect(current).toBe(s.id('ببجي نشحنها لك'));
    expect(gameSections(s.cats as never, s.id('يلا لودو')).sections).toEqual([]);
  });
});

describe('pack names of the surveyed stores', () => {
  it('drops sales words and reads every number format', () => {
    expect(cleanPackName('60 شدة ببجي - خصم رائع والشحن في 30 ثانيه')).toBe('60 شدة ببجي');
    expect(cleanPackName('325 شدة ببجي - كاش - باقل سعر - ببجي')).toBe('325 شدة ببجي');
    expect(cleanPackName('ببجي هيبه 67- تقسيط تابي وتمارا باقل سعر')).toBe('ببجي هيبه 67');
    expect(cleanPackName('بدلة x البنفسجية (نسخة)')).toBe('بدلة x البنفسجية');
    expect(packAmount('يلا لودو 68.500 ذهب')?.amount).toBe(68500);
    expect(packAmount('يلا لودو 1.463.320 ذهب')?.amount).toBe(1463320);
    expect(packAmount('شعبية ببجي متفرقات 10M')?.amount).toBe(10_000_000);
    expect(packAmount('شعبية ببجي متفرقات M10')?.amount).toBe(10_000_000);
    expect(packAmount('شعبية ببجي متفرقات 2 مليون')).toEqual({ amount: 2_000_000, unit: 'شعبية ببجي متفرقات' });
    expect(packAmount('70 الف توكن جواكر')).toEqual({ amount: 70_000, unit: 'توكن جواكر' });
    expect(packAmount('29.99')?.amount).toBe(29.99);
  });

  it('says the delivery promise once', () => {
    expect(salesPromise(['60 شدة - خصم رائع والشحن في 30 ثانيه', '325 شدة والشحن في 30 ثانيه'])).toBe('الشحن خلال 30 ثانية');
    expect(salesPromise(['60 شدة', '325 شدة'])).toBeUndefined();
  });
});
