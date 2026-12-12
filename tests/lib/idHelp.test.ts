import { describe, expect, it } from 'vitest';
import { ID_HELP_TEXT, idHelpFor } from '../../app/lib/idHelp';

describe('idHelpFor', () => {
  const settings = {
    id_help_text: 'الآيدي تحت اسمك',
    id_help_1_game: 'فري فاير',
    id_help_1_image: 'ff.png',
    id_help_2_game: 'ببجي، pubg',
    id_help_2_image: 'pubg.png',
    id_help_3_game: 'لودو',
  };

  it("picks the picture of the game the category is about", () => {
    expect(idHelpFor(settings, 'شدات ببجي نشحنها لك')).toEqual({ text: 'الآيدي تحت اسمك', image: 'pubg.png' });
    expect(idHelpFor(settings, 'جواهر فري فاير')).toEqual({ text: 'الآيدي تحت اسمك', image: 'ff.png' });
  });

  it('gives the text alone when no game with a picture matches', () => {
    expect(idHelpFor(settings, 'يلا لودو ذهب')).toEqual({ text: 'الآيدي تحت اسمك' });
    expect(idHelpFor(undefined, 'ببجي')).toEqual({ text: ID_HELP_TEXT });
  });
});

describe('idHelpFor languages', () => {
  it("shows the merchant's text in the shopper's language", () => {
    const settings = { id_help_text: { ar: 'الآيدي تحت اسمك', en: 'Your ID is under your name' } };
    expect(idHelpFor(settings, 'ببجي', 'en').text).toBe('Your ID is under your name');
    expect(idHelpFor(settings, 'ببجي', 'ar').text).toBe('الآيدي تحت اسمك');
  });
});
