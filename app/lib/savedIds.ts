/**
 * Player IDs the shopper chose to keep, per game, on their own device only
 * (localStorage: nothing goes to the store or Salla). A game is the buy-way group
 * name ("ببجي") or the category id, so every way to buy one game shares its IDs.
 */
export const SAVED_IDS_KEY = 'ow:saved-ids';
/** The shopper said yes to keeping IDs: later ones are kept without asking. */
export const SAVE_IDS_PREF_KEY = 'ow:save-ids';
export const SAVED_IDS_MAX = 3;

type Saved = Record<string, string[]>;

const storage = (): Storage | undefined => {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
};

/** A player ID as typed: trimmed, inner spaces dropped; nothing when it can't be one. */
export function cleanId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const id = value.trim().replace(/\s+/g, '');
  return id.length >= 3 && id.length <= 64 ? id : undefined;
}

const gameKey = (game: string) => game.trim().toLowerCase();

/** The option the player ID is typed into: the product's first text (or number) field. */
export function idFieldOf(
  options: ReadonlyArray<{ id?: unknown; type?: unknown } | null | undefined> | null | undefined
): string | undefined {
  const field = (options ?? []).find((o) => o && (o.type === 'text' || o.type === 'number') && o.id != null);
  return field ? String(field.id) : undefined;
}

/** Words that name a player/account ID field, in the stores' Arabic and English. */
const ID_WORDS = /[آاأإ]يدي|\b(?:u?id|player|account)\b|معرف|رقم\s*(?:ال)?(?:لاعب|حساب)/i;

/**
 * The player ID field on a plain product page: a text (or number) field whose name says
 * ID. A text field alone is not one (a gift note, an engraving), so its name must.
 */
export function playerIdFieldOf(
  options: ReadonlyArray<{ id?: unknown; type?: unknown; name?: unknown } | null | undefined> | null | undefined
): string | undefined {
  const field = (options ?? []).find(
    (o) => o && (o.type === 'text' || o.type === 'number') && o.id != null && ID_WORDS.test(String(o.name ?? ''))
  );
  return field ? String(field.id) : undefined;
}

function readAll(): Saved {
  try {
    const raw = JSON.parse(storage()?.getItem(SAVED_IDS_KEY) ?? '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: Saved = {};
    for (const [key, list] of Object.entries(raw)) {
      if (!Array.isArray(list)) continue;
      const ids = list.map(cleanId).filter((v): v is string => !!v).slice(0, SAVED_IDS_MAX);
      if (ids.length) out[key] = ids;
    }
    return out;
  } catch {
    return {};
  }
}

function writeAll(all: Saved) {
  try {
    if (Object.keys(all).length) storage()?.setItem(SAVED_IDS_KEY, JSON.stringify(all));
    else storage()?.removeItem(SAVED_IDS_KEY);
  } catch {
    /* private mode or full: the IDs just aren't kept */
  }
}

/** The game's saved IDs, newest first. */
export function readSavedIds(game: string | undefined): string[] {
  if (!game?.trim()) return [];
  return readAll()[gameKey(game)] ?? [];
}

/** Keep an ID first for the game, once, with the newest few. Returns the game's list. */
export function saveId(game: string | undefined, value: string): string[] {
  const id = cleanId(value);
  if (!game?.trim() || !id) return readSavedIds(game);
  const all = readAll();
  const key = gameKey(game);
  const list = [id, ...(all[key] ?? []).filter((v) => v !== id)].slice(0, SAVED_IDS_MAX);
  writeAll({ ...all, [key]: list });
  return list;
}

export function forgetId(game: string | undefined, id: string): string[] {
  if (!game?.trim()) return [];
  const all = readAll();
  const key = gameKey(game);
  const list = (all[key] ?? []).filter((v) => v !== id);
  if (list.length) all[key] = list;
  else delete all[key];
  writeAll(all);
  return list;
}

/** Any ID kept for any game. */
export function hasSavedIds(): boolean {
  return Object.keys(readAll()).length > 0;
}

export function readSavePref(): boolean {
  try {
    return storage()?.getItem(SAVE_IDS_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeSavePref(on: boolean) {
  try {
    if (on) storage()?.setItem(SAVE_IDS_PREF_KEY, '1');
    else storage()?.removeItem(SAVE_IDS_PREF_KEY);
  } catch {
    /* not kept */
  }
}
