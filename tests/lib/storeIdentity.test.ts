import { describe, expect, it } from 'vitest';
import { IDENTITIES, signatureVars, storeIdentity } from '../../app/lib/storeLook';

describe('storeIdentity', () => {
  it('defaults to the Azhal identity', () => {
    expect(storeIdentity(undefined)).toBe('azhal');
    expect(storeIdentity({ theme_identity: 'nope' })).toBe('azhal');
  });

  it('reads the picked identity, as a value or a dropdown selection', () => {
    expect(storeIdentity({ theme_identity: 'emerald' })).toBe('emerald');
    expect(storeIdentity({ theme_identity: [{ value: 'neon' }] })).toBe('neon');
  });

  it('paints the primary colour and the accent from the identity, with no navy and gold left', () => {
    const vars = signatureVars('cyber');
    expect(vars).toContain(`--color-primary:${IDENTITIES.cyber.ink}`);
    expect(vars).toContain(`--sg-gold:${IDENTITIES.cyber.accent}`);
    for (const id of Object.keys(IDENTITIES) as (keyof typeof IDENTITIES)[]) {
      expect(signatureVars(id)).not.toMatch(/#17122B|#EEB32B|Rubik/i);
    }
  });
});
