import { describe, expect, it } from 'vitest';
import { ID_HELP_TEXT, idHelpFor } from '../../app/lib/idHelp';

describe('idHelpFor', () => {
  const settings = {
    id_help_text: 'الآيدي تحت اسمك',
    id_help_1_image: 'pubg.png',
    id_help_1_categories: [{ value: 1381114388 }, { value: 1044187667 }],
    id_help_2_image: 'ff.png',
    id_help_2_categories: ['555'],
  };

  it('shows the picture of the slot whose picked categories include this one', () => {
    expect(idHelpFor(settings, ['1381114388'])).toEqual({ text: 'الآيدي تحت اسمك', image: 'pubg.png' });
    expect(idHelpFor(settings, [undefined, '555'])).toEqual({ text: 'الآيدي تحت اسمك', image: 'ff.png' });
  });

  it('never matches by name, and falls back to the default text', () => {
    expect(idHelpFor(settings, ['999'])).toEqual({ text: 'الآيدي تحت اسمك' });
    expect(idHelpFor(undefined, ['1381114388'])).toEqual({ text: ID_HELP_TEXT });
  });

  it("shows the merchant's text in the shopper's language", () => {
    const s = { id_help_text: { ar: 'الآيدي تحت اسمك', en: 'Your ID is under your name' } };
    expect(idHelpFor(s, [], 'en').text).toBe('Your ID is under your name');
    expect(idHelpFor(s, [], 'ar').text).toBe('الآيدي تحت اسمك');
  });
});
