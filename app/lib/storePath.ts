/**
 * Menus and Salla widgets hand out absolute links ("https://store.com/ar/games/c123").
 * The router wants a path inside the store ("/games/c123"), so a link to this store
 * keeps client-side navigation instead of reloading the page. Links elsewhere, and
 * logout / checkout (served outside the theme), are returned unchanged.
 */
export function toStorePath(href: string | undefined, storeUrl: string | undefined): string {
  if (!href) return '/';
  if (!storeUrl) return href;
  let link: URL;
  let store: URL;
  try {
    link = new URL(href);
    store = new URL(storeUrl);
  } catch {
    return href; // already relative
  }
  if (link.origin !== store.origin) return href;
  const base = store.pathname.replace(/\/$/, '');
  if (base && link.pathname !== base && !link.pathname.startsWith(base + '/')) return href;
  const path = link.pathname.slice(base.length) || '/';
  if (path === '/logout' || path.startsWith('/checkout')) return href;
  return path + link.search + link.hash;
}
