import { describe, expect, it } from 'vitest';
import { tileGroups } from '../../../app/components/games/blocks/GamesGrid';

describe('grid card groups', () => {
  it('reads one key, several keys, or none', () => {
    expect(tileGroups({ group: 'games' })).toEqual(['games']);
    expect(tileGroups({ group: ' games, installment ' })).toEqual(['games', 'installment']);
    expect(tileGroups({ group: 'ألعاب،تقسيط' })).toEqual(['ألعاب', 'تقسيط']);
    expect(tileGroups({ group: '' })).toEqual([]);
    expect(tileGroups({})).toEqual([]);
  });
});
