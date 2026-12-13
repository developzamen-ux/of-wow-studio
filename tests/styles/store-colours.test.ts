import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const STYLES = join(__dirname, '../../app/styles');

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'vendor' ? [] : files(path);
    return /\.(s?css)$/.test(name) && !name.includes('generated') ? [path] : [];
  });

// The purples, teals and golds the theme once shipped as fixed values. A store's brand
// shades come from its own colour (`--color-primary`, `--gx-accent`), never from these.
const OLD_BRAND = /#(?:5e506f|8a7fa0|9a8fb0|6a6177|24213a|5d5470|594b64|7a6f86|c9c8ec|272e31|465259|1b1f22|b6c4c9|eff4f5|f6c544|b78c38|b2924b|9e7212|70460d|1a2833|3c5359|a4c6ce|3d484e)\b|rgba?\(\s*(?:38[ ,]+23[ ,]+68|246[ ,]+197[ ,]+68|107[ ,]+63[ ,]+192|36[ ,]+19[ ,]+63)\b/i;

describe('store colours', () => {
  it('ships no fixed brand colour: every brand shade follows the merchant', () => {
    const offenders = files(STYLES).filter((f) => OLD_BRAND.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('derives the accent from the store colour when the merchant sets none', () => {
    const css = readFileSync(join(STYLES, 'games-base.css'), 'utf8');
    expect(css).toMatch(/:root\{--gx-accent:color-mix\(in oklab, var\(--color-primary\)/);
    expect(css).toMatch(/--gx-accent:oklch\(from var\(--color-primary\)/);
  });

  it('leaves the accent setting empty by default, so a new store gets its own', () => {
    const manifest = JSON.parse(readFileSync(join(__dirname, '../../twilight.json'), 'utf8'));
    const accent = manifest.settings.find((s: { id?: string }) => s.id === 'accent_color');
    expect(accent.value).toBe('');
  });
});
