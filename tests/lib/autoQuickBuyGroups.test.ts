import { describe, expect, it } from 'vitest';
import { autoBuyWay, autoQuickBuyGroups, buildQuickBuyGroups, installmentFor, quickBuyGroup, readCategoryName } from '../../app/lib/quickBuyGroups';

let n = 0;
const cat = (name: string, subs: ReturnType<typeof cat>[] = []) => ({ id_: ++n, name, url: `/c${n}`, sub_categories: subs });

describe('reading a category name', () => {
  it('finds the game, the way and the installment', () => {
    expect(readCategoryName('ببجي نشحنها لك - تقسيط')).toEqual({ game: 'ببجي', kind: 'direct', installment: true });
    expect(readCategoryName('نشحنها لك ببجي')).toEqual({ game: 'ببجي', kind: 'direct', installment: false });
    expect(readCategoryName('اكواد ببجي Pubg Pins')).toEqual({ game: 'ببجي', kind: 'code', installment: false });
    expect(readCategoryName('يلا لودو - اشحنها بنفسك')).toEqual({ game: 'يلا لودو', kind: 'code', installment: false });
    expect(readCategoryName('سوا بلاي  Sawa Play')).toEqual({ game: 'سوا بلاي', kind: 'plain', installment: false });
    expect(readCategoryName('شحن دلتا فورس').game).toBe('دلتا فورس');
    expect(readCategoryName('تقسيط بطاقات ايتونز')).toEqual({ game: 'بطاقات ايتونز', kind: 'plain', installment: true });
    expect(readCategoryName('شعبية ببجي').game).toBe('شعبيه ببجي');
  });

  it('gives each way its line', () => {
    expect(autoBuyWay('ببجي نشحنها لك')).toMatchObject({ fulfilment: 'direct', label: 'نشحنها لك' });
    expect(autoBuyWay('اكواد ببجي')).toMatchObject({ fulfilment: 'code', label: 'أكواد' });
    expect(autoBuyWay('ببجي تقسيط')).toMatchObject({ label: 'تقسيط', note: 'ادفعها على دفعات.' });
    expect(autoBuyWay('ريزر قولد')).toEqual({});
  });
});

describe('groups from names (no buy_ways)', () => {
  it('pairs فيكتور’s categories, each installment page with its own way', () => {
    const pubg = cat('ببجي نشحنها لك');
    const pubgI = cat('ببجي نشحنها لك - تقسيط');
    const ludoDirect = cat('يلا لودو -نشحنها لك');
    const ludoSelf = cat('يلا لودو - اشحنها بنفسك');
    const ludoDirectI = cat('يلا لودو -نشحنها لك - تقسيط');
    const ludoSelfI = cat('يلا لودو - اشحنها بنفسك - تقسيط');
    const groups = autoQuickBuyGroups([
      cat('جميع المنتجات'),
      cat('شدات ببجي'),
      pubgI,
      pubg,
      cat('يلا لودو - تقسيط', [ludoDirectI, ludoSelfI]),
      cat('يلا لودو', [ludoDirect, ludoSelf]),
    ]);
    expect(groups.map((g) => g.name)).toEqual(['ببجي', 'يلا لودو']);
    const p = quickBuyGroup(groups, String(pubgI.id_))!;
    expect(p.tabs.map((t) => t.label)).toEqual(['نشحنها لك']);
    expect(installmentFor(p, String(pubg.id_))?.id).toBe(String(pubgI.id_));
    const l = quickBuyGroup(groups, String(ludoSelfI.id_))!;
    expect(l.tabs.map((t) => t.label)).toEqual(['نشحنها لك', 'اشحنها بنفسك']);
    expect(installmentFor(l, String(ludoSelf.id_))?.id).toBe(String(ludoSelfI.id_));
    expect(installmentFor(l, String(ludoDirect.id_))?.id).toBe(String(ludoDirectI.id_));
  });

  it('groups عبادي’s PUBG ways with codes, and leaves single categories alone', () => {
    const groups = autoQuickBuyGroups([
      cat('اكواد ببجي Pubg Pins'),
      cat('نشحنها لك ببجي'),
      cat('ببجي تقسيط'),
      cat('ريزر قولد'),
      cat('شعبية ببجي'),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].tabs.map((t) => t.label)).toEqual(['نشحنها لك', 'أكواد']);
    expect(groups[0].installment?.label).toBe('تقسيط');
  });

  it('keeps the merchant’s own buy_ways when set', () => {
    const a = cat('ببجي نشحنها لك');
    const b = cat('ببجي نشحنها لك - تقسيط');
    const groups = buildQuickBuyGroups([a, b], [{ group: 'X', category: String(a.id_), label: 'شحن' }, { group: 'X', category: String(b.id_), installment: true }]);
    expect(groups[0].name).toBe('X');
    expect(groups[0].installments).toBeUndefined();
  });

  it('pairs each of the merchant’s installment rows with its own way', () => {
    const gems = cat('يلا لودو - ماس');
    const gold = cat('يلا لودو - ذهب');
    const gemsI = cat('يلا لودو - ماس - تقسيط');
    const goldI = cat('يلا لودو - ذهب - تقسيط');
    const id = (c: ReturnType<typeof cat>) => String(c.id_);
    const groups = buildQuickBuyGroups([gems, gold, gemsI, goldI], [
      { group: 'يلا لودو', category: id(gems), label: 'ماس' },
      { group: 'يلا لودو', category: id(gold), label: 'ذهب' },
      { group: 'يلا لودو', category: id(gemsI), label: 'ماس - تقسيط', installment: true },
      { group: 'يلا لودو', category: id(goldI), label: 'ذهب - تقسيط', installment: true },
    ]);
    expect(installmentFor(groups[0], id(gems))?.id).toBe(id(gemsI));
    expect(installmentFor(groups[0], id(gold))?.id).toBe(id(goldI));
  });
});
