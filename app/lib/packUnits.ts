import { packAmount } from './packLadder';
import { searchKey } from './quickBuyGroups';

export interface UnitGroup {
  /** Folded unit key («ماس» for «ماسة», «الماس», «ماسات»). */
  key: string;
  /** The unit as the first pack of the group writes it («ماسة»). */
  label: string;
  /** Indexes of the packs in this unit, in list order. */
  indexes: number[];
}

/** One unit word folded: «الماس», «ماسة», «ماسات» → «ماس»; «شدة», «شدات» → «شد». */
const foldWord = (word: string) => {
  const w = searchKey(word).replace(/^ال(?=\p{L}{2})/u, '');
  return w.length > 3 ? w.replace(/(?:ات|ه)$/, '') : w.replace(/ه$/, '');
};

/**
 * The units a category's packs come in, when it mixes two or more (يلا لودو: «830 ماسة»
 * and «1,687,020 ذهب»), so the page can offer «ماس | ذهب» before the amounts, as the
 * leading stores do. Read from the short names (the words every pack shares already
 * gone). Nothing when it is one unit, when a pack name holds no single number, or
 * when a unit would have a single pack: then the list stays as it is.
 */
export function packUnits(shortNames: readonly string[]): UnitGroup[] | undefined {
  if (shortNames.length < 4) return undefined;
  const groups = new Map<string, UnitGroup>();
  for (const [i, name] of shortNames.entries()) {
    const size = packAmount(name);
    if (!size) return undefined;
    const words = size.unit.split(/\s+/).filter((w) => /\p{L}/u.test(w));
    if (!words.length) return undefined;
    const key = words.map(foldWord).join(' ');
    const group = groups.get(key) ?? { key, label: words.join(' '), indexes: [] };
    group.indexes.push(i);
    groups.set(key, group);
  }
  const list = [...groups.values()];
  if (list.length < 2 || list.length > 4 || list.some((g) => g.indexes.length < 2)) return undefined;
  return list;
}
