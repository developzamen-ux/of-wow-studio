/**
 * The merchant's accent colour (`accent_color` in twilight.json) as a safe CSS
 * value, or null to keep the theme default. Only hex colours pass, so the value
 * can go straight into a `<style>` element.
 */
export function accentColor(settings: unknown): string | null {
  const raw = (settings as { accent_color?: unknown } | undefined)?.accent_color;
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : null;
}
