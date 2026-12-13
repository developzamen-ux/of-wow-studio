/**
 * Salla's `discount_ends` as the date `<salla-count-down>` reads
 * ("MM/DD/YYYY HH:mm:ss"), or null when there is no end in the future to count
 * down to. Accepts "YYYY-MM-DD HH:mm:ss", ISO, or a Unix time in seconds.
 */
export function offerEndsDate(value: unknown, now: number = Date.now()): string | null {
  if (value == null || value === '') return null;
  let time: number;
  if (typeof value === 'number' || /^\d{9,11}$/.test(String(value))) {
    time = Number(value) * 1000;
  } else {
    time = Date.parse(String(value).trim().replace(' ', 'T'));
  }
  if (!Number.isFinite(time) || time <= now) return null;
  const d = new Date(time);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(d.getMonth() + 1)}/${two(d.getDate())}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}
