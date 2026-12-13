import { describe, expect, it } from 'vitest';
import { offerEndsDate } from '../../app/lib/offerEnds';

const now = new Date(2026, 0, 1, 12, 0, 0).getTime();

describe('offerEndsDate', () => {
  it('reads Salla dates as the countdown format', () => {
    expect(offerEndsDate('2026-01-05 18:30:00', now)).toBe('01/05/2026 18:30:00');
    expect(offerEndsDate(String(Math.floor(new Date(2026, 1, 2, 9, 5, 7).getTime() / 1000)), now)).toBe('02/02/2026 09:05:07');
  });

  it('counts nothing for a past, empty or unreadable end', () => {
    expect(offerEndsDate('2025-12-31 23:59:59', now)).toBeNull();
    expect(offerEndsDate('', now)).toBeNull();
    expect(offerEndsDate(undefined, now)).toBeNull();
    expect(offerEndsDate('soon', now)).toBeNull();
  });
});
