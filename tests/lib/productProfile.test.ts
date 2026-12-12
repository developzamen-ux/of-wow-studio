import { describe, expect, it } from 'vitest';
import {
  categoryProfile,
  deliveryLine,
  parseAmount,
  parseDuration,
  parseRegion,
  pickQuestionFor,
  productProfile,
} from '../../app/lib/productProfile';

// Names as real games stores on Salla write them: units spelled many ways, numbers
// before or after them, "K", thousands commas, currencies on either side.
describe('parseAmount', () => {
  it.each([
    ['نشحن لك 60 شدة', '60', 'شدة'],
    ['كود 10 شده', '10', 'شدة'],
    ['شدات ببجي 2125 UC', '2,125', 'شدة'],
    ['سوا بلاي (سوا جاكارو) - المتجر العالمي 1,470 الماس', '1,470', 'ماسة'],
    ['يلا لودو 830 ماسة', '830', 'ماسة'],
    ['يلا لودو 68,500 ذهب تقسيط', '68,500', 'ذهب'],
    ['9200 مجوهرة Arena Breakout', '9,200', 'جوهرة'],
    ['63000 مجوهرات Arena of Valor', '63,000', 'جوهرة'],
    ['جواكر 4250 توكن نشحنها لك', '4,250', 'توكن'],
    ['شحن ان داون 285 RC', '285', 'RC'],
    ['دلتا فورس 60 Delta Coins – شحن', '60', 'كوينز'],
    ['شحن لودو كلوب 30 ألف كوينز', '30,000', 'كوينز'],
    ['2 مليون ذهب', '2,000,000', 'ذهب'],
    ['ببجي نيوستيت 10230NC', '10,230', 'NC'],
    ['لودو كلوب | رصيد 20,000 كاش — السعودية', '20,000', 'كاش'],
    ['50K كروت شعبية', '50,000', 'شعبية'],
    ['شعبية متفرقات 30 الف شعبيه', '30,000', 'شعبية'],
    ['شعبية متفرقات 10 الاف شعبيه', '10,000', 'شعبية'],
    ['بلود سترايك عالمي 500 قولد | Blood Strike', '500', 'ذهب'],
    ['100000 ورقة ذهبية كملنا', '100,000', 'ورقة'],
    ['نقاط فيفا بوينت موبايل 12000 - 2024 سعودي', '12,000', 'نقطة'],
    ['شحن AFK Journey 21 كريستالة', '21', 'كريستالة'],
    ['39,960,000 ذهب – تربيعة بلوت', '39,960,000', 'ذهب'],
  ])('%s', (name, value, unit) => {
    const a = parseAmount(name);
    expect(a?.value).toBe(value);
    expect(a?.unit).toBe(unit);
  });

  it('reads currencies on either side and K for thousands', () => {
    expect(parseAmount('بطاقة ايتونز سعودي 50 ريال')).toMatchObject({ value: '50', unit: 'ريال', kind: 'currency' });
    expect(parseAmount('ستور بلايستيشن امريكي 200$')).toMatchObject({ value: '200', unit: '$' });
    expect(parseAmount('بطاقة 10$ قوقل بلاي امريكي')).toMatchObject({ value: '10', unit: '$' });
    expect(parseAmount('بطاقة تانجو $100')).toMatchObject({ value: '100', unit: '$' });
    expect(parseAmount('ستور سعودي 160 دلاور')).toMatchObject({ value: '160', unit: '$' });
    expect(parseAmount('Gold 50K coins')).toMatchObject({ value: '50,000', unit: 'كوينز' });
  });

  it('prefers the unit to the price in the name', () => {
    expect(parseAmount('شدات ببجي 325 شدة بـ 20 ريال')?.unit).toBe('شدة');
  });

  it('finds nothing in a name without an amount', () => {
    expect(parseAmount('Monthly Epic Bundle')).toBeUndefined();
    expect(parseAmount('بطاقات عبادي ستور')).toBeUndefined();
  });
});

describe('parseRegion and parseDuration', () => {
  it('names the region however it is written', () => {
    expect(parseRegion('بطاقة ايتونز سعودي 50 ريال')).toBe('سعودي');
    expect(parseRegion('بطاقة أمازون السعودية 100')).toBe('سعودي');
    expect(parseRegion('ستور بلايستيشن امريكي 25$')).toBe('أمريكي');
    expect(parseRegion('بطاقة 1$ Razer Gold Global')).toBe('عالمي');
    expect(parseRegion('فري فاير 100 مجوهرة (الشرق الأوسط)')).toBe('الشرق الأوسط');
    expect(parseRegion('نشحن لك 60 شدة')).toBeUndefined();
  });

  it('reads a subscription length', () => {
    expect(parseDuration('اشتراك كلمنا شهر 30 يوم')).toBe('شهر');
    expect(parseDuration('بلايستيشن بلس 90 يوم')).toBe('3 أشهر');
    expect(parseDuration('اشتراك 12 شهر')).toBe('12 أشهر');
    expect(parseDuration('قيم باس سنة')).toBe('سنة');
    expect(parseDuration('نشحن لك 60 شدة')).toBeUndefined();
  });
});

describe('productProfile', () => {
  it("trusts Salla's type over the name", () => {
    expect(productProfile({ name: 'نشحن لك 60 شدة', type: 'service', has_custom_form: true })).toMatchObject({
      mode: 'topup',
      input: 'id',
      inputVia: 'form',
    });
    expect(productProfile({ name: 'نشحنها لك 60 شدة', type: 'codes' }).mode).toBe('code');
    expect(productProfile({ name: 'بطاقات المتجر', type: 'codes', is_wallet_gift_card: true }).mode).toBe('wallet');
    expect(productProfile({ name: 'حزمة', type: 'group_products' }).mode).toBe('bundle');
    expect(productProfile({ name: 'تصميم', type: 'service' }).mode).toBe('service');
  });

  it('falls back on the name when the type says nothing (cards sold as `product`)', () => {
    expect(productProfile({ name: 'بطاقة ايتونز سعودي 50 ريال', type: 'product' })).toMatchObject({ mode: 'code', source: 'name' });
    expect(productProfile({ name: 'اشتراك ديسكورد نيترو شهر', type: 'product' })).toMatchObject({ mode: 'code', duration: 'شهر' });
    expect(productProfile({ name: 'ببجي نيوستيت 3850NC', type: 'product' })).toMatchObject({ mode: 'code' });
    expect(productProfile({ name: 'نشحن لك 60 شدة', type: 'product' })).toMatchObject({ mode: 'topup', input: 'id' });
    expect(productProfile({ name: 'تيشيرت', type: 'product' })).toMatchObject({ mode: 'other', source: 'name' });
  });

  it('reads what a text option asks for', () => {
    const p = (name: string) => productProfile({ name: '60 شدة', type: 'service', options: [{ name, type: 'text' }] });
    expect(p('آيدي اللاعب')).toMatchObject({ mode: 'topup', input: 'id', inputVia: 'options' });
    expect(p('Player ID')).toMatchObject({ input: 'id' });
    expect(p('رقم الجوال')).toMatchObject({ input: 'phone' });
    expect(p('البريد الإلكتروني')).toMatchObject({ input: 'email' });
    expect(p('كلمة المرور')).toMatchObject({ input: 'login' });
    expect(p('ملاحظات')).toMatchObject({ input: 'id' });
  });
});

describe('categoryProfile', () => {
  it('takes the unit and mode most packs share', () => {
    const c = categoryProfile(
      ['نشحن لك 60 شدة', 'نشحن لك 325 شدة', 'عرض الرويل باس'].map((name) => ({ name, type: 'service', has_custom_form: true }))
    );
    expect(c).toMatchObject({ mode: 'topup', input: 'id', unit: 'شدة', regions: [], subscription: false });
    expect(pickQuestionFor(c)).toBe('كم شدة تبي؟');
  });

  it('offers regions when the packs come from several', () => {
    const c = categoryProfile(
      ['ستور بلايستيشن سعودي 100 ريال', 'ستور بلايستيشن امريكي 25$', 'ستور بلايستيشن سعودي 50 ريال'].map((name) => ({
        name,
        type: 'codes',
      }))
    );
    expect(c.regions).toEqual(['سعودي', 'أمريكي']);
    expect(c.mode).toBe('code');
    expect(pickQuestionFor(c)).toBe('أي بطاقة تبي؟');
  });

  it('spots a subscription', () => {
    const c = categoryProfile(['اشتراك شهر', 'اشتراك 3 شهور', 'اشتراك سنة'].map((name) => ({ name, type: 'codes' })));
    expect(c.subscription).toBe(true);
    expect(pickQuestionFor(c)).toBe('كم مدة الاشتراك؟');
  });
});

describe('deliveryLine', () => {
  it('promises what the product does', () => {
    expect(deliveryLine({ mode: 'topup', input: 'id', inputVia: 'options', source: 'data' }, '60 شدة')).toBe('نشحن 60 شدة على الآيدي اللي تكتبه.');
    expect(deliveryLine({ mode: 'topup', input: 'id', inputVia: 'form', source: 'data' }, '60 شدة')).toContain('بعد الإضافة للسلة');
    expect(deliveryLine({ mode: 'topup', input: 'phone', inputVia: 'options', source: 'data' }, '100 ريال')).toContain('رقم الجوال');
    expect(deliveryLine({ mode: 'code', source: 'data' }, 'آيتونز 50 ريال')).toBe('آيتونز 50 ريال، الكود يوصلك فورًا بعد الدفع.');
  });
});
