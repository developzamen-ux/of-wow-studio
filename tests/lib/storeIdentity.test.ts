import { describe, expect, it } from 'vitest';
import { IDENTITIES, signatureVars, storeIdentity } from '../../app/lib/storeLook';

describe('storeIdentity', () => {
  it('defaults to the Azhal identity', () => {
    expect(storeIdentity(undefined)).toBe('azhal');
    expect(storeIdentity({ theme_identity: 'nope' })).toBe('azhal');
  });

  it('reads the picked identity, as a value or a dropdown selection', () => {
    expect(storeIdentity({ theme_identity: 'olive' })).toBe('olive');
    expect(storeIdentity({ theme_identity: [{ value: 'orchid' }] })).toBe('orchid');
    expect(storeIdentity({ theme_identity: [{ value: 'maydan' }] })).toBe('maydan');
  });

  it('paints the primary colour and the accent from the identity, with no navy and gold left', () => {
    const vars = signatureVars('lagoon');
    expect(vars).toContain(`--color-primary:${IDENTITIES.lagoon.ink}`);
    expect(vars).toContain(`--sg-gold:${IDENTITIES.lagoon.accent}`);
    for (const id of Object.keys(IDENTITIES) as (keyof typeof IDENTITIES)[]) {
      expect(signatureVars(id)).not.toMatch(/#17122B|#EEB32B|Rubik/i);
    }
  });
});
