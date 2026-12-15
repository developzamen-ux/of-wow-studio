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
 * and the announcement. "azhal" comes from the theme's logo and is the default.
 */
export type Identity = 'azhal' | 'cyber' | 'emerald' | 'neon';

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
  // The logo's: plum ink on warm paper, a coral accent, sunflower light in the header.
  azhal: {
    ink: '#1D1447',
    night: '#1D1447',
    glow: '#7A2E6E',
    glowSoft: '#FFC9B8',
    text: '#1D1447',
    muted: '#6F6580',
    page: '#FFF8F0',
    line: '#EEE3D6',
    lineSoft: '#F5ECE1',
    tint: '#FFF1E4',
    accent: '#FF5A5F',
    accentInk: '#FFFFFF',
    accentSoft: '#FFE8E4',
    accentLine: '#FFB3AE',
    accentDeep: '#B3262C',
  },
  cyber: {
    ink: '#0F172A',
    night: '#0F172A',
    glow: '#0E4C6E',
    glowSoft: '#9FE8F5',
    text: '#0F172A',
    muted: '#64748B',
    page: '#F5F9FD',
    line: '#DCE6F0',
    lineSoft: '#EAF1F7',
    tint: '#E0F2FE',
    accent: '#00D1B2',
    accentInk: '#03211C',
    accentSoft: '#E3FBF6',
    accentLine: '#7FE6D6',
    accentDeep: '#007A68',
  },
  emerald: {
    ink: '#0A3D30',
    night: '#0A3D30',
    glow: '#12704F',
    glowSoft: '#A7F0CF',
    text: '#0A2F25',
    muted: '#5E7268',
    page: '#F5FAF7',
    line: '#DCEAE2',
    lineSoft: '#E9F3EE',
    tint: '#ECFDF5',
    accent: '#F97316',
    accentInk: '#FFFFFF',
    accentSoft: '#FFF1E6',
    accentLine: '#FDBA8C',
    accentDeep: '#B4500A',
  },
  neon: {
    ink: '#1E113E',
    night: '#1E113E',
    glow: '#5B2BB5',
    glowSoft: '#D9C8FF',
    text: '#1E113E',
    muted: '#6B6385',
    page: '#F8F6FF',
    line: '#E6E0F5',
    lineSoft: '#F0ECFA',
    tint: '#F5F3FF',
    accent: '#EC4899',
    accentInk: '#FFFFFF',
    accentSoft: '#FDE7F3',
    accentLine: '#F5A3CB',
    accentDeep: '#A61E62',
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
