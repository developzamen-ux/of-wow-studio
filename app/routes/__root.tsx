import { lazy, Suspense } from 'react';
import { Scripts, Outlet } from '@tanstack/react-router';
import { TwilightProvider } from '@salla.sa/twilight-theme-engine';
import {
  createTwilightRootRoute,
  getTwilightContext,
  ThemeHeadContent,
  ThemeStylesheet,
} from '@salla.sa/twilight-theme-engine/tanstack';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import themeTranslations from 'virtual:twilight/theme-translations';
import devSchema from 'virtual:twilight/schema';
import { ThemeLayout } from '../components/layout/ThemeLayout';
import {
  colorSchemeMeta,
  settingsColorScheme,
  shopperSchemeScript,
  shopperToggleEnabled,
} from '../lib/colorScheme';
import { appShell, type AppShellStore } from '../lib/appShell';
import {
  CATEGORY_ROUTE_ID,
  HOME_ROUTE_ID,
  PRODUCT_ROUTE_ID,
  QUICK_BUY_ROUTE_ID,
} from '../lib/routeIds';
import { withStoreOrganizationName, type AdaptedHeadResult } from '../lib/seoHead';
import appCssUrl from '../styles/app.css?url';
import homeCriticalCss from '../styles/critical.scss?inline';
import productCriticalCss from '../styles/critical-product.scss?inline';
import catalogCriticalCss from '../styles/critical-catalog.scss?inline';
import { brandName } from '../lib/brandName';

// Dev-only: reads the theme's local twilight.json (settings + components),
// fills defaults, and lets you edit them live. Imported from the engine's `/dev`
// subpath under an import.meta.env.DEV gate so it is tree-shaken from prod builds.
const DevSettingsWidget = import.meta.env.DEV && import.meta.env.VITE_SHOW_DEV_WIDGET === '1'
  ? lazy(() =>
      import('@salla.sa/twilight-theme-engine/dev').then((m) => ({ default: m.DevSettingsWidget }))
    )
  : null;

type RootHeadFn = (ctx: never) => AdaptedHeadResult;

/**
 * Engine `rootHead` is not a public export; capture it from a throwaway root
 * (`createTwilightRootRoute` injects `head: rootHead` on `options.head`) and
 * wrap it so Organization JSON-LD uses `store.name`, not `store.meta.title`.
 */
const createRoot = createTwilightRootRoute();
const engineHead = (createRoot({}) as unknown as { options: { head?: RootHeadFn } }).options
  .head;

function storeNameForOrganization(): string | undefined {
  try {
    const ctx = getTwilightContext();
    const name = brandName(ctx.settings?.store, ctx.settings?.theme?.settings, ctx.locale);
    return name || undefined;
  } catch {
    return undefined;
  }
}

export const Route = createRoot({
  shellComponent: RootComponent,
  ...(typeof engineHead === 'function'
    ? {
        head: (ctx: never) =>
          withStoreOrganizationName(engineHead(ctx), storeNameForOrganization()),
      }
    : {}),
});

// Server-only strings: the client bundle skips them; hydration adopts the inlined <style> by its href.
const CRITICAL_CSS = {
  [HOME_ROUTE_ID]: import.meta.env.SSR ? homeCriticalCss : '',
  [PRODUCT_ROUTE_ID]: import.meta.env.SSR ? productCriticalCss : '',
  // The game page (a category) and quick buy: where shoppers buy, so they paint first.
  [CATEGORY_ROUTE_ID]: import.meta.env.SSR ? catalogCriticalCss : '',
  [QUICK_BUY_ROUTE_ID]: import.meta.env.SSR ? catalogCriticalCss : '',
};

/**
 * Dev only: a value set in the dev settings widget. The engine merges those into
 * the theme settings inside its provider, below this route, so `ctx.settings`
 * lacks them and the server would paint the store's value, then the client the
 * widget's. They sit on the global `virtual:twilight/schema` (imported above)
 * fills on both sides. Not a public engine API: if it moves, dev falls back to the
 * store's value (one flash), and production never reads it.
 */
function devSettingOverrides(): Record<string, unknown> | undefined {
  if (!import.meta.env.DEV) return undefined;
  const state = (
    globalThis as {
      __twilightDevPreview__?: { enabled?: boolean; settings?: Record<string, unknown> };
    }
  ).__twilightDevPreview__;
  return state?.enabled ? state.settings : undefined;
}

/**
 * The theme settings this route reads (`dark_mode`, `dark_mode_toggle`), here so
 * the server renders them on <html> and the first paint is already in the right
 * colours. `settings` throws while the store context is empty; that page renders
 * light, as before.
 */
function readThemeSettings(ctx: ReturnType<typeof getTwilightContext>): object | undefined {
  let settings: object | undefined;
  try {
    settings = ctx.settings.theme?.settings;
  } catch {
    settings = undefined;
  }
  const dev = devSettingOverrides();
  return dev ? { ...settings, ...dev } : settings;
}

/** The store record, or nothing while the store context is empty (as `readThemeSettings`). */
function readStore(ctx: ReturnType<typeof getTwilightContext>): AppShellStore | undefined {
  try {
    return ctx.settings.store as AppShellStore | undefined;
  } catch {
    return undefined;
  }
}

function RootComponent() {
  const ctx = getTwilightContext();
  const settings = readThemeSettings(ctx);
  const scheme = settingsColorScheme(settings);
  const store = readStore(ctx);
  const named = brandName(store, settings, ctx.locale);
  const shell = appShell(store && named ? { ...store, name: named } : store, settings, { lang: ctx.locale, dir: ctx.dir });
  return (
    <html lang={ctx.locale} dir={ctx.dir} data-color-scheme={scheme} suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta name="color-scheme" content={colorSchemeMeta(scheme)} />
        {/* The shopper's own choice from the header toggle, before the first paint. */}
        {shopperToggleEnabled(settings) && (
          <script
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: shopperSchemeScript() }}
          />
        )}
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* The store on the phone's home screen: its name and icon, and full screen when
            the merchant turns on `home_screen_app` (see lib/appShell.ts). */}
        {shell.name && <meta name="apple-mobile-web-app-title" content={shell.name} />}
        {shell.icon && <link rel="apple-touch-icon" href={shell.icon} />}
        {shell.standalone && (
          <>
            <meta name="mobile-web-app-capable" content="yes" />
            <meta name="apple-mobile-web-app-capable" content="yes" />
            <meta name="apple-mobile-web-app-status-bar-style" content="default" />
          </>
        )}
        {shell.manifest && <link rel="manifest" href={shell.manifest} />}
        {/* Home, product, category and quick buy paint from inline critical CSS; `bootClient` adds the full sheet once
            their first screen has painted. Other routes: the full sheet blocks, as before. */}
        <ThemeStylesheet href={appCssUrl} critical={CRITICAL_CSS} />
        <ThemeHeadContent />
      </head>
      <body suppressHydrationWarning>
        <noscript>
          To get full functionality of this site you need to enable JavaScript.
          <a href="https://www.enable-javascript.com/" rel="noreferrer" target="_blank">
            To enable JavaScript on webpage
          </a>
          .
        </noscript>
        <TwilightProvider
          translations={themeTranslations}
          layout={ThemeLayout}
          toastMobilePosition="top-center"
        >
          <Outlet />
        </TwilightProvider>
        {false && <TanStackRouterDevtools position="bottom-right" />}
        {DevSettingsWidget && (
          <Suspense fallback={null}>
            <DevSettingsWidget schema={devSchema} />
          </Suspense>
        )}
        <Scripts />
      </body>
    </html>
  );
}
