/** The shopper's last searches, kept on their own device only. */
export const RECENT_SEARCHES_KEY = 'ow:recent-searches';
export const RECENT_SEARCHES_MAX = 8;

const storage = (): Storage | undefined => {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
};

/** The saved searches, newest first; nothing when storage is blocked or holds junk. */
export function readRecentSearches(): string[] {
  try {
    const raw = JSON.parse(storage()?.getItem(RECENT_SEARCHES_KEY) ?? '[]');
    return Array.isArray(raw)
      ? raw.filter((v): v is string => typeof v === 'string' && !!v.trim()).slice(0, RECENT_SEARCHES_MAX)
      : [];
  } catch {
    return [];
  }
}

const write = (list: string[]) => {
  try {
    if (list.length) storage()?.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
    else storage()?.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    /* private mode or full: the list just isn't kept */
  }
  return list;
};

/** Put a search first, once (spacing and case ignored), keeping the newest few. */
export function addRecentSearch(term: string, list = readRecentSearches()): string[] {
  const clean = term.trim().replace(/\s+/g, ' ');
  if (!clean) return list;
  const key = clean.toLowerCase();
  return write([clean, ...list.filter((v) => v.trim().toLowerCase() !== key)].slice(0, RECENT_SEARCHES_MAX));
}

export function removeRecentSearch(term: string, list = readRecentSearches()): string[] {
  return write(list.filter((v) => v !== term));
}

export function clearRecentSearches(): string[] {
  return write([]);
}
