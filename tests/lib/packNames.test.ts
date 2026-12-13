import { describe, it, expect } from 'vitest';
import { shortPackNames } from '../../app/lib/packNames';

describe('shortPackNames', () => {
  it('drops the words every pack starts with (real Abady names)', () => {
    expect(shortPackNames(['نشحن لك 10 شدة', 'نشحن لك 60 شدة', 'نشحن لك 1,320 شدة'])).toEqual(['10 شدة', '60 شدة', '1,320 شدة']);
    expect(shortPackNames(['ستور بلايستيشن سعودي 100 ريال', 'ستور بلايستيشن سعودي 50 ريال'])).toEqual(['100 ريال', '50 ريال']);
    expect(shortPackNames([
      'سوا بلاي (سوا جاكارو) - المتجر العالمي 220 الماس',
      'سوا بلاي (سوا جاكارو) - المتجر العالمي 625 الماس',
    ])).toEqual(['220 الماس', '625 الماس']);
  });

  it('never cuts the end, where the unit or currency is', () => {
    expect(shortPackNames(['نشحن لك 60 شدة تقسيط', 'نشحن لك 325 شدة تقسيط'])).toEqual(['60 شدة تقسيط', '325 شدة تقسيط']);
    expect(shortPackNames(['بطاقة أمازون 50 ريال', 'بطاقة نون 100 ريال'])).toEqual(['أمازون 50 ريال', 'نون 100 ريال']);
  });

  it('reads a word and a number written together as two words', () => {
    expect(shortPackNames(['يلا لودو 830 ماسة', 'يلا لودو7470 ماسة'])).toEqual(['830 ماسة', '7470 ماسة']);
  });

  it('keeps different units apart and leaves names with nothing shared', () => {
    expect(shortPackNames(['يلا لودو 830 ماسة', 'يلا لودو 68,500 ذهب'])).toEqual(['830 ماسة', '68,500 ذهب']);
    expect(shortPackNames(['10 شدات ببجي', '985 شحن شدات', '1320 شدة'])).toEqual(['10 شدات ببجي', '985 شحن شدات', '1320 شدة']);
  });

  it('never empties a name, and keeps one pack as written', () => {
    expect(shortPackNames(['بطاقة تانجو', 'بطاقة تانجو $50'])).toEqual(['تانجو', 'تانجو $50']);
    expect(shortPackNames(['شحن ان داون 285 RC'])).toEqual(['شحن ان داون 285 RC']);
  });
});
