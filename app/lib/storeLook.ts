/**
 * The theme's look (`store_look` in twilight.json).
 *
 * "signature" is the theme's own finish: a deep ink header, ink buttons, champagne
 * gold for savings, one hairline for every border. It does not read the store's
 * colour. "store" keeps everything drawn from the merchant's primary colour.
 * The signature look is the default: a store whose editor has no such setting yet
 * gets it too.
 */
export type StoreLook = 'signature' | 'store';

export function storeLook(settings: unknown): StoreLook {
  const raw = (settings as { store_look?: unknown } | undefined)?.store_look;
  const value = Array.isArray(raw) ? (raw[0] as { value?: unknown } | undefined)?.value : raw;
  return value === 'store' ? 'store' : 'signature';
}

/**
 * The signature palette. `--color-primary` is what every theme rule and Salla
 * component reads, so setting it here recolours them all at once. Salla writes the
 * store's colours inline on <html>, so these go on <body>, which every rule inherits from.
 */
/** The design's two faces: IBM Plex Sans Arabic for text, Alexandria for headings and numbers. */
export const SIGNATURE_FONTS =
  'https://fonts.googleapis.com/css2?family=Alexandria:wght@500;600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap';

export const SIGNATURE_VARS = [
  '--font-main:"IBM Plex Sans Arabic",sans-serif',
  '--sg-display:Alexandria,"IBM Plex Sans Arabic",sans-serif',
  '--color-primary:#17122B',
  '--color-primary-dark:#0F0B1E',
  '--color-primary-light:#F4F3F7',
  '--color-primary-reverse:#FFFFFF',
  '--color-title:#160F2B',
  '--color-secondary:#17122B',
  '--theme-brand:#17122B',
  '--gx-accent:#EEB32B',
  '--sg-ink:#17122B',
  '--sg-night:#140A30',
  '--sg-glow:#2A1766',
  '--sg-text:#160F2B',
  '--sg-muted:#6B6680',
  '--sg-page:#F6F5FB',
  '--sg-line:#E4E1EA',
  '--sg-line-soft:#EFEDF3',
  '--sg-tint:#F4F3F7',
  '--sg-gold:#EEB32B',
  '--sg-gold-ink:#1D1300',
  '--sg-gold-soft:#FFF8E1',
  '--sg-gold-line:#D9A21F',
].join(';');
