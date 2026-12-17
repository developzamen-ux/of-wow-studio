import { Suspense, useEffect, useState } from 'react';
import { SallaAppsIcons } from '@salla.sa/twilight-components-react/apps-icons';
import { SallaContacts } from '@salla.sa/twilight-components-react/contacts';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaMenu } from '@salla.sa/twilight-components-react/menu';
import { SallaTrustBadges } from '@salla.sa/twilight-components-react/trust-badges';
import { SallaPayments } from '@salla.sa/twilight-components-react/payments';
import { useQuery } from '@tanstack/react-query';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { HookSlot, useIsClient } from '@salla.sa/twilight-theme-engine/hooks';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { StoreLogo } from '../common/StoreLogo';
import { ImageModal } from '@salla.sa/twilight-theme-engine/modal';
import { MadeWithSalla } from '@salla.sa/twilight-theme-engine/layout';
import { storeLook } from '../../lib/storeLook';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { useBrandName } from '../../hooks/useBrandName';

/**
 * The footer's row of links: the merchant's footer menu (pages, policies, blog…) laid out
 * inline. A store that has not built a footer menu gets the shopper's own pages instead,
 * which every Salla store has, so the row is never empty. Loyalty shows only when the
 * store runs it.
 */
function FooterInlineLinks({ variant = 'row' }: { variant?: 'row' | 'grid' } = {}) {
  const { store } = useTwilight();
  const { t, locale } = useTranslation();
  const { data: items, isSuccess } = useQuery({
    queryKey: ['menus', 'footer', locale],
    queryFn: () => menu.footer(),
    staleTime: 5 * 60 * 1000,
  });
  if (!isSuccess || items?.length) {
    return <SallaMenu source="footer" className={`store-footer__menu store-footer__menu--${variant}`} suppressHydrationWarning />;
  }
  const links = [
    { to: '/account/orders', label: t('games.footer_orders', 'طلباتي') },
    { to: '/account/wishlist', label: t('games.footer_wishlist', 'المفضلة') },
    ...(store.settings?.is_loyalty_enabled ? [{ to: '/loyalty', label: t('games.footer_loyalty', 'نقاط الولاء') }] : []),
    { to: '/account/profile', label: t('common.titles.my_account', 'حسابي') },
  ];
  return (
    <ul className={`store-footer__basic-links store-footer__basic-links--${variant}`} data-testid="footer-basic-links">
      {links.map((l) => (
        <li key={l.to}>
          <Link to={l.to}>{l.label}</Link>
        </li>
      ))}
    </ul>
  );
}

/** Salla's value-added-tax badge icon (70×70, CDN-resized) — a platform
 *  asset shared by every store, not specific to any one theme. */
const TAX_ICON_URL =
  'https://cdn.salla.network/cdn-cgi/image/fit=scale-down,width=70,height=70,onerror=redirect,format=auto/images/tax.png?v=2.0.5';

/**
 * The store's value-added-tax registration: the tax number, plus the certificate as
 * the tax icon that opens the certificate image full size in a modal. Nothing shows
 * when the store has no tax number.
 */
function FooterTax({ dark }: { dark: boolean }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const number = store.settings?.tax?.number;
  const certificate = store.settings?.tax?.certificate;
  if (!number) return null;

  return (
    <div
      data-testid="store-footer-tax"
      className="store-footer__tax flex items-end gap-2 rtl:space-x-reverse"
    >
      {certificate && (
        <>
          <button
            type="button"
            data-testid="store-footer-tax-certificate"
            className="store-footer__tax-cert shrink-0"
            aria-label={t('common.elements.tax_certificate', 'Tax Certificate')}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            <img
              src={TAX_ICON_URL}
              alt={t('common.elements.tax_certificate', 'Tax Certificate')}
              width={40}
              height={50}
              loading="lazy"
              decoding="async"
              className="w-10 rounded-sm transition-opacity hover:opacity-80"
            />
          </button>
          {/* Its own boundary: the modal's code loads lazily, and the footer must not wait for it
              to hydrate (see `ThemeLayout`). */}
          <Suspense fallback={null}>
            <ImageModal
              isOpen={open}
              onClose={() => setOpen(false)}
              src={certificate}
              alt={t('common.elements.tax_certificate', 'Tax Certificate')}
              title={t('common.elements.tax_certificate', 'Tax Certificate')}
            />
          </Suspense>
        </>
      )}
      <div>
        <p className={`mb-1 text-sm opacity-70 ${dark ? 'text-white' : ''}`}>
          {t('common.elements.tax_number', 'Tax Number')}
        </p>
        <b className="text-sm">{number}</b>
      </div>
    </div>
  );
}

/** Saudi Business Center (SBC) logo, CDN-versioned like the tax icon -- also a
 *  platform asset, not theme-specific. */
const SBC_ICON_URL = 'https://cdn.salla.network/images/sbc.png?v=2.0.5';

/**
 * The store's Saudi Business Center certificate: a "Trusted by Business Platform" badge that
 * opens the certificate's page on the SBC site so visitors can verify the merchant. Nothing
 * shows when the store has no certificate, when it is registered outside KSA (the SBC is a
 * Saudi verification), or when it has the new SBC seal token: `<salla-trust-badges>` then
 * shows the SBC seal in place of this badge.
 */
function FooterSbc({ dark }: { dark: boolean }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const id = store.settings?.certificate?.id;
  // The engine's store type doesn't list the seal token yet.
  const sealToken = (store.settings?.certificate as { token?: string } | undefined)?.token;
  if (!id || store.store_country !== 'SA' || sealToken) return null;

  return (
    <a
      href={`https://eauthenticate.saudibusiness.gov.sa/certificate-details/${encodeURIComponent(id)}`}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="store-footer-sbc"
      className="store-footer__sbc flex items-center gap-2.5 transition-opacity hover:opacity-75"
    >
      <img
        src={SBC_ICON_URL}
        alt={`SBC ${id}`}
        width={56}
        height={40}
        loading="lazy"
        decoding="async"
        className="h-10 w-14 rounded-sm"
      />
      <div>
        <p className={`text-xs opacity-70 ${dark ? 'text-white' : ''}`}>
          {t('blocks.footer.sbc_trusted_by', 'Trusted by')}
        </p>
        <b className="text-sm">{t('blocks.footer.sbc_platform', 'Business Platform')}</b>
      </div>
    </a>
  );
}

/** A registration number: the icon, its label and the number. */
function FooterRegistration({ dark, label, number, kind }: { dark: boolean; label: string; number: string; kind: string }) {
  return (
    <div className={`store-footer__cr store-footer__cr--${kind} flex items-end gap-2`}>
      <span className="store-footer__cr-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />
        </svg>
      </span>
      <div>
        <p className={`mb-1 text-sm opacity-70 ${dark ? 'text-white' : ''}`}>{label}</p>
        <b className="text-sm" dir="ltr">
          {number}
        </b>
      </div>
    </div>
  );
}

/** The first non-empty text among the values. */
function firstText(...values: unknown[]): string | undefined {
  for (const v of values) {
    const text = typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
    if (text) return text;
  }
  return undefined;
}

/**
 * The commercial registration and the freelance licence the merchant registered with
 * Salla (`store.settings.commercial_number` / `freelance_number`), so they show the
 * moment the theme is on. The `cr_number` theme setting only fills in for a store that
 * has no registration on record with Salla. Each hides when there is no number.
 */
function FooterCr({ dark }: { dark: boolean }) {
  const { store, theme } = useTwilight();
  const { t } = useTranslation();
  // In KSA `<salla-trust-badges>` already shows the numbers registered with Salla: showing
  // them here too printed «السجل التجاري» twice. There only the theme's fallback is ours.
  const sallaShowsThem = store.store_country === 'SA';
  const cr = firstText(
    sallaShowsThem ? undefined : store.settings?.commercial_number,
    sallaShowsThem && store.settings?.commercial_number
      ? undefined
      : (theme.settings as { cr_number?: unknown } | undefined)?.cr_number,
  );
  const freelance = sallaShowsThem ? undefined : firstText(store.settings?.freelance_number);
  return (
    <>
      {cr && <FooterRegistration dark={dark} kind="commercial" label={t('games.cr_number', 'السجل التجاري')} number={cr} />}
      {freelance && (
        <FooterRegistration dark={dark} kind="freelance" label={t('games.freelance_number', 'وثيقة العمل الحر')} number={freelance} />
      )}
    </>
  );
}

/** Trust badges, the tax registration and the SBC badge, side by side (wrapping on narrow columns). */
function FooterTrust({ dark, centered }: { dark: boolean; centered: boolean }) {
  return (
    <div
      data-testid="store-footer-trust"
      className={`store-footer__trust flex flex-wrap items-end gap-x-6 gap-y-3${centered ? ' justify-center' : ''}`}
    >
      <FooterCr dark={dark} />
      <FooterTax dark={dark} />
      <FooterSbc dark={dark} />
      <SallaTrustBadges {...(dark ? { dark: true } : {})} />
    </div>
  );
}

/**
 * The footer's own menu of ("important") links -- skipped entirely when
 * `inSheet`, for a theme that opens it from somewhere else of its own (a
 * mobile account sheet, a dedicated links screen, …) instead; showing it
 * again down here would just be a redundant second copy. `heading` wraps it
 * in the grid layout's own `.store-footer__links` column; the centered
 * layout's inline row has none. Nothing shows once the footer menu comes back
 * empty.
 */
function FooterLinksMenu({
  inSheet,
  className,
  heading,
  dark,
}: {
  inSheet: boolean;
  className: string;
  heading?: string;
  dark: boolean;
}) {
  const { locale } = useTranslation();
  // Loaded and empty: no column, so no heading over nothing. Shown while loading.
  const { data: items, isSuccess } = useQuery({
    queryKey: ['menus', 'footer', locale],
    queryFn: () => menu.footer(),
    staleTime: 5 * 60 * 1000,
    enabled: !inSheet,
  });
  if (inSheet || (isSuccess && !items?.length)) return null;

  const links = <SallaMenu source="footer" className={className} suppressHydrationWarning />;
  if (!heading) return links;

  return (
    <div className="store-footer__links store-footer__col">
      <h3 className={`store-footer__col-title mb-4 text-base font-extrabold ${dark ? 'text-white' : 'text-gray-900'}`}>
        {heading}
      </h3>
      {links}
    </div>
  );
}

/** The store's app links, without the ones that are Salla's own app (which Salla fills in
 *  for a store with no app of its own). Null when none is left. */
export function storeOwnApps<T extends object>(apps: T | undefined | null): Partial<T> | null {
  if (!apps) return null;
  const own = Object.fromEntries(
    Object.entries(apps).filter(([, url]) => typeof url === 'string' && url.trim() && !/salla/i.test(url))
  ) as Partial<T>;
  return Object.keys(own).length ? own : null;
}

/** App-store / Google-Play buttons. Hidden unless the merchant turns on
 *  `footer_show_apps`: Salla fills `store.apps` with its own app links for stores that
 *  have no app of their own. Nothing shows -- not even the wrapping div -- when the
 *  store has neither link set. */
type SdkConfig = { onReady?: () => Promise<unknown>; config?: { get?: (key: string) => unknown } };

/** The store's app links as Salla's SDK has them (`salla.config` store.apps), once the SDK
 *  is ready; null on the server and until then. */
function useSdkStoreApps(): Record<string, string> | null {
  const [apps, setApps] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    let live = true;
    const sdk = (window as { salla?: SdkConfig }).salla;
    const read = () => {
      const value = (sdk?.config?.get?.('store') as { apps?: unknown } | undefined)?.apps;
      if (live && value && typeof value === 'object') setApps(value as Record<string, string>);
    };
    void Promise.resolve(sdk?.onReady?.()).then(read, read);
    return () => {
      live = false;
    };
  }, []);
  return apps;
}

function FooterApps({ className }: { className: string }) {
  const { store, theme } = useTwilight();
  const { t } = useTranslation();
  // The web component fills its light DOM before React hydrates the footer, a hydration error.
  const isClient = useIsClient();
  // The signature look shows the store's own app as its design does; Salla's own app
  // links never show (storeOwnApps), which is what the switch was there to hide.
  if (
    storeLook(theme.settings) !== 'signature' &&
    (theme.settings as { footer_show_apps?: unknown } | undefined)?.footer_show_apps === false
  )
    return null;
  // The engine's store data can lack the app links Salla's SDK carries (a store whose
  // only app is on the App Store showed no download buttons): read both, the SDK once
  // the page runs in the browser.
  const sdkApps = useSdkStoreApps();
  const apps = storeOwnApps(store.apps) ?? storeOwnApps(sdkApps);
  if (!apps) return null;

  return (
    <div data-testid="store-footer-apps" className={`store-footer__apps ${className}`}>
      {isClient && (
        <SallaAppsIcons
          apps={apps}
          appsTitle={t('games.footer_download_app', 'حمّل التطبيق')}
        />
      )}
    </div>
  );
}

/** The logo link, same shape in both layouts -- only its own spacing differs. A store
 *  with no logo uploaded shows its name instead, so the footer still says whose it is. */
function FooterLogo({ className }: { className: string }) {
  const { store } = useTwilight();
  const name = useBrandName();
  return (
    <Link
      to="/"
      className={`store-footer__logo inline-flex items-center m-0 transition-opacity hover:opacity-75 ${className}`}
    >
      {!store.logo?.trim() && name && (
        <span className="store-footer__name text-xl font-extrabold">{name}</span>
      )}
      <StoreLogo
        alt={name || 'Store'}
        // ~3x the box below (180x44), so the CDN copy stays sharp on 2x/3x screens.
        width={540}
        height={132}
        objectFit="contain"
        className="h-11 w-auto max-w-[180px]"
      />
    </Link>
  );
}

/** Merchant-authored description HTML -- mirrors the Twig theme's
 *  `store.description|raw`. Renders nothing when the store has none set. */
function FooterDescription({ className }: { className: string }) {
  const { store } = useTwilight();
  if (!store.description) return null;
  return (
    <div
      className={`store-footer__desc opacity-80 ${className}`}
      dangerouslySetInnerHTML={{ __html: store.description }}
    />
  );
}

/** The store's phone and email as one "Contact us: …" row under the description
 *  (`<salla-contacts>`'s compact `isHeader` layout, which shows only those two).
 *  Renders nothing when the store has neither. */
function FooterContacts({ className }: { className: string }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  // The web component fills its light DOM before React hydrates the footer, a hydration error.
  const isClient = useIsClient();
  if (!store.contacts?.phone && !store.contacts?.email) return null;
  return (
    <div className={`store-footer__contacts ${className}`}>
      {isClient && (
        <SallaContacts
          contacts={store.contacts}
          contactsTitle={t('blocks.footer.social', 'Contact us')}
          isHeader
        />
      )}
    </div>
  );
}

/** «تواصل معنا» as its own column: each channel the store set (WhatsApp, mobile, phone,
 *  email, Telegram…) on its own row with its icon. Nothing when the store has none. */
function FooterContactsColumn({ dark }: { dark: boolean }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const isClient = useIsClient();
  const contacts = store.contacts as Record<string, unknown> | undefined;
  if (!contacts || !Object.values(contacts).some((v) => typeof v === 'string' && v.trim())) return null;
  return (
    <div className="store-footer__col store-footer__contacts-col">
      <h3 className={`store-footer__col-title ${dark ? 'text-white' : 'text-gray-900'}`}>
        {t('games.footer_contact_us', 'تواصل معنا')}
      </h3>
      {isClient && <SallaContacts contacts={store.contacts} hideTitle />}
    </div>
  );
}

/** «روابط مهمة»: the footer menu (or the shopper's pages) as a two-column list. */
function FooterLinksColumn({ dark }: { dark: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="store-footer__col store-footer__links-col">
      <h3 className={`store-footer__col-title ${dark ? 'text-white' : 'text-gray-900'}`}>
        {t('blocks.footer.important_links', 'روابط مهمة')}
      </h3>
      <FooterInlineLinks variant="grid" />
    </div>
  );
}

/** Centered layout: logo, description, contacts, social, footer menu, trust
 *  badges and app buttons stacked as one centered column. */
function FooterCenteredBody({ inSheet, isDark }: { inSheet: boolean; isDark: boolean }) {
  return (
    <div className="container mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
      <FooterLogo className="" />
      <FooterDescription className="" />
      <FooterContacts className="" />
      <SallaSocial />

      <FooterLinksMenu
        inSheet={inSheet}
        className="store-footer__menu store-footer__menu--inline"
        dark={isDark}
      />

      <FooterTrust dark={isDark} centered />

      <FooterApps className="flex flex-col items-center gap-3" />
    </div>
  );
}

/** Columns layout, one compact row as on the leading games stores: the store's mark,
 *  social links and official registrations on one side, its footer links inline on the
 *  other, then the app badges. Payments and the copyright share the bottom line. Every
 *  piece is the store's own data and hides when it has none. */
function FooterColumnsBody({ inSheet, isDark }: { inSheet: boolean; isDark: boolean }) {
  return (
    <div className="container">
      <div className="store-footer__grid">
        <div className="store-footer__id store-footer__col">
          <FooterLogo className="" />
          <SallaSocial className="store-footer__social" />
          <FooterTrust dark={isDark} centered={false} />
        </div>
        <FooterContactsColumn dark={isDark} />
        {!inSheet && <FooterLinksColumn dark={isDark} />}
        <FooterApps className="store-footer__col store-footer__apps-col" />
      </div>
    </div>
  );
}

/**
 * Whether the merchant's `footer_show_on_mobile` switch asks for the whole page
 * footer on mobile, as in the old layout, instead of its widgets in the bottom
 * bar's account sheet. Off keeps the sheet. The signature look always shows it.
 */
export function footerShownOnMobile(settings: object | undefined): boolean {
  // The signature look's design has the full footer on a phone.
  if (storeLook(settings) === 'signature') return true;
  return !!(settings as { footer_show_on_mobile?: unknown } | undefined)?.footer_show_on_mobile;
}

export interface FooterProps {
  /**
   * Renders as a plain `<div>` (no second `<footer>` landmark) with the
   * `footer:start` / `footer:end` hook slots skipped -- for a theme that
   * repeats these widgets somewhere other than the page's own footer (a
   * mobile sheet, for example) rather than rendering the real page footer a
   * second time.
   */
  inSheet?: boolean;
}

/**
 * Storefront footer.
 *
 * Fork of the engine `Footer` -- same markup and data, except the columns layout:
 * the store's contacts get their own "Contact us" column (one row per channel)
 * instead of a lone phone / email row under the description, and the "Important
 * links" column hides when the footer menu is empty. Upgrade notes: `FORKS.md`.
 *
 * Two layouts, chosen by the `footer_layout` theme setting:
 *  - **columns** (default): logo / description / social / trust badges, the
 *    footer menu ("important links"), and app-store buttons, side by side.
 *  - **centered**: the same pieces stacked as one centered column, with the
 *    footer menu laid out as an inline, pipe-separated row.
 *
 * Styling for the handful of pieces rendered by web components this owns no
 * markup for (`<salla-social>`'s `.social-link` icons, `<salla-menu>`'s
 * `.s-menu-footer-item` rows, `<salla-payments>`'s `.s-payments-list-item`
 * icons) is the consuming theme's own responsibility, the same way
 * `inSheet`'s own presentation is -- this component owns structure and data,
 * not every pixel.
 */
export function Footer({ inSheet = false }: FooterProps = {}) {
  const { store, theme } = useTwilight();
  const name = useBrandName();
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  const isCentered = theme.settings?.footer_layout === 'centered';
  // OF WOW's purple footer (theme setting `footer_branded`, on unless switched off) is a dark footer.
  const isPurple =
    (theme.settings as { footer_branded?: boolean } | undefined)?.footer_branded !== false;
  const isDark = isPurple || !!theme.settings?.footer_is_dark;
  const onMobile = footerShownOnMobile(theme.settings);

  const Root = inSheet ? 'div' : 'footer';

  return (
    <Root
      className={`store-footer store-footer--${isCentered ? 'centered' : 'columns'}${
        inSheet ? ' store-footer--sheet' : ''
      }${!inSheet && onMobile ? ' store-footer--on-mobile' : ''} relative mt-8 sm:mt-16 ${isPurple ? 'store-footer--ofwow text-white' : isDark ? 'bg-[#0E0F0F] text-white' : 'bg-[#F4F7F2] dark:bg-surface text-gray-600'}`}
      suppressHydrationWarning
    >
      {!inSheet && <HookSlot name="footer:start" />}

      <div
        aria-label="footer"
        className={`store-footer__inner border-b py-8 lg:py-16 ${
          isPurple
            ? 'bg-transparent border-white/10'
            : isDark
              ? 'bg-[#1D1F1F] border-dashed border-white/10'
              : 'bg-transparent border-gray-200'
        }`}
      >
        {isCentered ? (
          <FooterCenteredBody inSheet={inSheet} isDark={isDark} />
        ) : (
          <FooterColumnsBody inSheet={inSheet} isDark={isDark} />
        )}
      </div>

      <div className="store-footer__bottom container md:flex items-center justify-between gap-4 py-4 lg:py-7 text-center">
        <span className={`text-sm copyright-text ${isDark ? 'text-gray-400' : 'text-gray-700'}`}>
          <HookSlot
            name="copyright"
            context={{ storeName: name }}
            fallback={
              <>
                {t('blocks.footer.copyright', 'All rights reserved')}{' '}
                <Link to="/" className="transition-opacity hover:opacity-75 hover:text-primary">
                  {name}
                </Link>{' '}
                © {year}
                <MadeWithSalla className="ms-2" />
              </>
            }
          />
        </span>

        <SallaPayments />
      </div>

      {!inSheet && <HookSlot name="footer:end" />}
    </Root>
  );
}
