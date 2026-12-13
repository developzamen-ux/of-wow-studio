import { beforeEach, describe, expect, it } from 'vitest';
import {
  SAVED_IDS_KEY,
  SAVED_IDS_MAX,
  cleanId,
  forgetId,
  hasSavedIds,
  idFieldOf,
  playerIdFieldOf,
  readSavePref,
  readSavedIds,
  saveId,
  writeSavePref,
} from '../../app/lib/savedIds';

beforeEach(() => localStorage.clear());

describe('saved player IDs', () => {
  it('cleans what was typed, and refuses what cannot be an ID', () => {
    expect(cleanId(' 512 345 6789 ')).toBe('5123456789');
    expect(cleanId('12')).toBeUndefined();
    expect(cleanId('')).toBeUndefined();
    expect(cleanId(42)).toBeUndefined();
    expect(cleanId('x'.repeat(65))).toBeUndefined();
  });

  it('keeps the newest first, once, per game (case and spaces ignored)', () => {
    saveId('ببجي', '111111');
    saveId('ببجي', '222222');
    saveId(' ببجي ', '111111');
    saveId('Free Fire', '333333');
    expect(readSavedIds('ببجي')).toEqual(['111111', '222222']);
    expect(readSavedIds('free fire')).toEqual(['333333']);
    expect(readSavedIds('')).toEqual([]);
    expect(readSavedIds(undefined)).toEqual([]);
  });

  it('keeps only the last few', () => {
    for (let i = 0; i < SAVED_IDS_MAX + 2; i++) saveId('ببجي', `10000${i}`);
    expect(readSavedIds('ببجي')).toHaveLength(SAVED_IDS_MAX);
    expect(readSavedIds('ببجي')[0]).toBe(`10000${SAVED_IDS_MAX + 1}`);
  });

  it('forgets one; the storage goes once nothing is left', () => {
    saveId('ببجي', '111111');
    saveId('ببجي', '222222');
    expect(forgetId('ببجي', '222222')).toEqual(['111111']);
    expect(hasSavedIds()).toBe(true);
    expect(forgetId('ببجي', '111111')).toEqual([]);
    expect(hasSavedIds()).toBe(false);
    expect(localStorage.getItem(SAVED_IDS_KEY)).toBeNull();
  });

  it('reads junk as nothing', () => {
    localStorage.setItem(SAVED_IDS_KEY, '{oops');
    expect(readSavedIds('ببجي')).toEqual([]);
    localStorage.setItem(SAVED_IDS_KEY, JSON.stringify({ ببجي: ['123456', 7, ' '], x: 'no' }));
    expect(readSavedIds('ببجي')).toEqual(['123456']);
    expect(readSavedIds('x')).toEqual([]);
  });

  it("remembers the shopper's yes", () => {
    expect(readSavePref()).toBe(false);
    writeSavePref(true);
    expect(readSavePref()).toBe(true);
    writeSavePref(false);
    expect(readSavePref()).toBe(false);
  });
});

describe('the ID field', () => {
  const options = [
    { id: 1, type: 'select', name: 'السيرفر' },
    { id: 2, type: 'text', name: 'ملاحظة الهدية' },
    { id: 3, type: 'text', name: 'آيدي اللاعب' },
  ];

  it('on a direct top-up: the first text field', () => {
    expect(idFieldOf(options)).toBe('2');
    expect(idFieldOf([{ id: 1, type: 'select' }])).toBeUndefined();
    expect(idFieldOf(undefined)).toBeUndefined();
  });

  it('anywhere else: only a field whose name says ID', () => {
    expect(playerIdFieldOf(options)).toBe('3');
    for (const name of ['ايدي حسابك', 'Player ID', 'UID', 'معرف اللاعب', 'رقم الحساب', 'رقم اللاعب']) {
      expect(playerIdFieldOf([{ id: 9, type: 'text', name }]), name).toBe('9');
    }
    for (const name of ['ملاحظة الهدية', 'الاسم على البطاقة', 'شحن عادي', 'Guide']) {
      expect(playerIdFieldOf([{ id: 9, type: 'text', name }]), name).toBeUndefined();
    }
    expect(playerIdFieldOf([{ id: 9, type: 'select', name: 'آيدي' }])).toBeUndefined();
  });
});
