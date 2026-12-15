/**
 * The theme's look (`store_look` in twilight.json).
 *
 * "signature" is the theme's own finish, in one of its identities (`theme_identity`):
 * a deep ink header and buttons, one accent for what is picked or saved, one hairline
 * for every border. It does not read the store's colour. "store" keeps everything drawn from the merchant's primary colour.
 * The signature look is the default: a store whose editor has no such setting yet
 * gets it too.
 */
export type StoreLook = 'signature' | 'store';

export function storeLook(settings: unknown): StoreLook {
  const raw = (settings as { store_look?: unknown } | undefined)?.store_look;
  const value = Array.isArray(raw) ? (raw[0] as { value?: unknown } | undefined)?.value : raw;
  return value === 'store' ? 'store' : 'signature';
}

/** One face for text, headings and numbers alike. */
export const SIGNATURE_FONTS =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap';

/**
 * The theme's own identities (`theme_identity`), for the signature look. Each is a
 * dark ink for text, header and buttons, a glow for the header's light, and one
 * accent for what is picked or saved: the way card, the picked pack, savings tags
 * and the announcement. Muted, deep inks and one considered accent each, picked to
 * sit together like a designer's palette rather than a bright default.
 */
export type Identity = 'azhal' | 'lagoon' | 'olive' | 'orchid';

interface Palette {
  ink: string;
  night: string;
  glow: string;
  glowSoft: string;
  text: string;
  muted: string;
  page: string;
  line: string;
  lineSoft: string;
  tint: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  accentLine: string;
  accentDeep: string;
}

export const IDENTITIES: Record<Identity, Palette> = {
  // Aubergine ink on warm ivory, with a copper-rose accent: the default.
  azhal: {
    ink: '#2B1530',
    night: '#24112A',
    glow: '#6E2F57',
    glowSoft: '#F2C6B4',
    text: '#2B1530',
    muted: '#786A74',
    page: '#FAF6F1',
    line: '#ECE2D8',
    lineSoft: '#F3ECE4',
    tint: '#F7EEE6',
    accent: '#B8654A',
    accentInk: '#FFFFFF',
    accentSoft: '#F6E6DE',
    accentLine: '#DDA791',
    accentDeep: '#8A4330',
  },
  // Deep midnight teal with a turquoise-stone accent.
  lagoon: {
    ink: '#102A35',
    night: '#0C222B',
    glow: '#1F5C63',
    glowSoft: '#A9DCD6',
    text: '#102A35',
    muted: '#5F7178',
    page: '#F4F7F6',
    line: '#DDE6E4',
    lineSoft: '#EAF0EE',
    tint: '#E9F3F1',
    accent: '#1E8C82',
    accentInk: '#FFFFFF',
    accentSoft: '#E0F2EF',
    accentLine: '#8CCBC3',
    accentDeep: '#126159',
  },
  // Forest green on linen, with a terracotta accent.
  olive: {
    ink: '#1F3329',
    night: '#182A21',
    glow: '#3E5E45',
    glowSoft: '#D9C9A3',
    text: '#1F3329',
    muted: '#6B7166',
    page: '#F6F3EC',
    line: '#E4DED0',
    lineSoft: '#EEEAE0',
    tint: '#F1ECE1',
    accent: '#C0603C',
    accentInk: '#FFFFFF',
    accentSoft: '#F7E6DD',
    accentLine: '#E0A68C',
    accentDeep: '#8F4024',
  },
  // Royal plum with an orchid accent.
  orchid: {
    ink: '#261B3F',
    night: '#1F1636',
    glow: '#4C3A7E',
    glowSoft: '#CFC2F0',
    text: '#261B3F',
    muted: '#6E6884',
    page: '#F7F5FA',
    line: '#E5E0EE',
    lineSoft: '#EFECF4',
    tint: '#F0ECF8',
    accent: '#8A5CC7',
    accentInk: '#FFFFFF',
    accentSoft: '#EEE7F8',
    accentLine: '#C3A9E6',
    accentDeep: '#63409A',
  },
};

export function storeIdentity(settings: unknown): Identity {
  const raw = (settings as { theme_identity?: unknown } | undefined)?.theme_identity;
  const value = Array.isArray(raw) ? (raw[0] as { value?: unknown } | undefined)?.value : raw;
  return typeof value === 'string' && value in IDENTITIES ? (value as Identity) : 'azhal';
}

/**
 * An identity as CSS variables. `--color-primary` is what every theme rule and Salla
 * component reads, so setting it here recolours them all at once. Salla writes the
 * store's colours inline on <html>, so these go on <body>, which every rule inherits from.
 */
export function signatureVars(identity: Identity = 'azhal'): string {
  const c = IDENTITIES[identity];
  return [
    "--font-main:'IBM Plex Sans Arabic',sans-serif",
    "--sg-display:'IBM Plex Sans Arabic',sans-serif",
    `--color-primary:${c.ink}`,
    `--color-primary-dark:${c.night}`,
    `--color-primary-light:${c.tint}`,
    '--color-primary-reverse:#FFFFFF',
    `--color-title:${c.text}`,
    `--color-secondary:${c.ink}`,
    `--theme-brand:${c.ink}`,
    `--gx-accent:${c.accent}`,
    `--az-ink:${c.ink}`,
    `--az-accent:${c.accent}`,
    `--az-accent-ink:${c.accentInk}`,
    `--az-accent-hi:color-mix(in oklab,${c.accent} 45%,white)`,
    `--az-accent-lo:${c.accentDeep}`,
    `--sg-ink:${c.ink}`,
    `--sg-night:${c.night}`,
    `--sg-glow:${c.glow}`,
    `--sg-glow-soft:${c.glowSoft}`,
    `--sg-text:${c.text}`,
    `--sg-muted:${c.muted}`,
    `--sg-page:${c.page}`,
    `--sg-line:${c.line}`,
    `--sg-line-soft:${c.lineSoft}`,
    `--sg-tint:${c.tint}`,
    `--sg-gold:${c.accent}`,
    `--sg-gold-ink:${c.accentInk}`,
    `--sg-gold-soft:${c.accentSoft}`,
    `--sg-gold-line:${c.accentLine}`,
    `--sg-gold-deep:${c.accentDeep}`,
  ].join(';');
}

/** The default identity's variables, for code that has no settings at hand. */
export const SIGNATURE_VARS = signatureVars('azhal');
