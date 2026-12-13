/**
 * What the phone needs to put the store on its home screen: a name, an icon and,
 * when the merchant turns on `home_screen_app`, a manifest that opens it full
 * screen like an app.
 */
export interface AppShellStore {
  name?: unknown;
  logo?: unknown;
  icon?: unknown;
  url?: unknown;
}

export interface AppShell {
  /** The name under the home-screen icon. */
  name?: string;
  /** The icon: the store's own icon, else its logo. */
  icon?: string;
  /** Open full screen from the home screen (the merchant's `home_screen_app`). */
  standalone: boolean;
  /** A `data:` manifest, only when standalone and the store has an address to start at. */
  manifest?: string;
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

/** An absolute http(s) address, with a trailing slash so it scopes the whole store. */
function storeStart(value: unknown): string | undefined {
  const raw = text(value);
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    url.search = '';
    url.hash = '';
    if (!url.pathname.endsWith('/')) url.pathname += '/';
    return url.href;
  } catch {
    return undefined;
  }
}

export function appShell(
  store: AppShellStore | undefined,
  settings: { home_screen_app?: unknown } | undefined,
  page: { lang?: string; dir?: string } = {}
): AppShell {
  const name = text(store?.name);
  const icon = text(store?.icon) ?? text(store?.logo);
  const standalone = settings?.home_screen_app === true;
  const start = storeStart(store?.url);
  if (!standalone || !start) return { name, icon, standalone };

  // A `data:` manifest resolves nothing relative, so every address in it is absolute.
  const manifest = {
    name: name ?? new URL(start).hostname,
    ...(name ? { short_name: name } : {}),
    start_url: start,
    scope: start,
    id: start,
    display: 'standalone',
    ...(page.lang ? { lang: page.lang } : {}),
    ...(page.dir === 'rtl' || page.dir === 'ltr' ? { dir: page.dir } : {}),
    ...(icon ? { icons: [{ src: icon, sizes: 'any', purpose: 'any' }] } : {}),
  };
  return {
    name,
    icon,
    standalone,
    manifest: `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}`,
  };
}
