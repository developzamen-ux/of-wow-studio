/** A wa.me link from the store's WhatsApp contact (a URL, or a number in any format). */
export function whatsappUrl(value: string | undefined): string | undefined {
  const v = value?.trim();
  if (!v) return undefined;
  if (/^https?:\/\//.test(v)) return v;
  const digits = v.replace(/\D/g, '').replace(/^00/, '');
  return digits ? `https://wa.me/${digits}` : undefined;
}
