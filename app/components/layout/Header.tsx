import { AnnouncementBar } from '../games/AnnouncementBar';
import { whatsappUrl } from '../../lib/whatsapp';
import { useEffect, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { SallaSearch } from '@salla.sa/twilight-components-react/search';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { SallaCartSummary } from '@salla.sa/twilight-components-react/cart-summary';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useOpenSearch } from '../../hooks/useOpenSearch';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { localText } from '../../lib/localText';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useUser } from '@salla.sa/twilight-theme-engine/hooks/useUser';
import { ColorSchemeToggle } from './ColorSchemeToggle';
import { StoreLogo } from '../common/StoreLogo';
import { storeLook } from '../../lib/storeLook';
import { HeartIcon, MapPinIcon, SearchIcon, ShoppingBagIcon } from '../icons';
import { useAppSafeAreaTop } from '../../hooks/useAppSafeAreaTop';
import { useNavHasContent } from '../../hooks/useNavHasContent';
import { HOME_ROUTE_ID, PRODUCT_ROUTE_ID } from '../../lib/routeIds';
import { canSwitchScope } from '../../lib/storeSwitchers';
import { HeaderMainMenu } from './HeaderMainMenu';
import { HeaderNav } from './HeaderNav';
import { HeaderTopnav } from './HeaderTopnav';
import { formatCount, useCartCount } from '../../hooks/useCartCount';
import { PageAdvertisements } from './PageAdvertisements';


const openScopes = () => window.salla?.event?.dispatch('scopes::open');

// What the component will render: <salla-social> skips WhatsApp.
const hasSocialLinks = (social?: object) =>
  Object.entries(social ?? {}).some(([key, value]) => Boolean(value) && key !== 'whatsapp');

/** Search trigger — the search page, or the Salla search modal (merchant's `search_mode`). */
function SearchButton({ label }: { label: string }) {
  const openSearch = useOpenSearch();
  return (
    <button
      type="button"
      className="header-action site-header__search"
      aria-label={label}
      onClick={openSearch}
    >
      <SearchIcon aria-hidden="true" />
    </button>
  );
}

/**
 * Wishlist link, a heart beside the cart. The same link for everyone, so the
 * server and client markup match; a guest's click opens the Salla login modal
 * instead, as the wishlist page needs an account.
 */
function WishlistButton({ label }: { label: string }) {
  const { isLoggedIn } = useUser();
  return (
    <Link
      to="/account/wishlist"
      className="header-action site-header__wishlist"
      aria-label={label}
      title={label}
      onClick={(event) => {
        if (isLoggedIn) return;
        // Without the SDK there is no login modal: follow the link rather than
        // leave the guest with a click that does nothing.
        const events = window.salla?.event;
        if (!events?.dispatch) return;
        event.preventDefault();
        events.dispatch('login::open');
      }}
    >
      <HeartIcon aria-hidden="true" />
    </Link>
  );
}

/** Branch / scope trigger — opens `<SallaScopes>` (mounted in `ThemeLayout`) via the
 * `scopes::open` event. Icon-only; the current scope name is the accessible label. */
function ScopeButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      data-testid="store-header-scope-btn"
      className="header-action site-header__scope"
      aria-label={label}
      aria-haspopup="dialog"
      title={label}
      onClick={openScopes}
    >
      <MapPinIcon aria-hidden="true" />
    </button>
  );
}

/** Store name, description and social links, under the main bar. The store's
 *  phone and email are in the footer, under its description. */
function HeaderIntro({ isHomePage }: { isHomePage: boolean }) {
  const { store } = useTwilight();
  // The page's `<h1>` on home. `isHomePage` is the route match, which the server
  // and the client agree on (unlike `useIsHome()`, e.g. on a 404), so the `<h1>`
  // is in the SSR HTML without a hydration mismatch.
  const Title = isHomePage ? 'h1' : 'p';
  const hasSocial = hasSocialLinks(store?.social);

  return (
    <div className="site-header__intro">
      <div className="container site-header__intro-inner">
        <Title className="site-header__intro-title">{store?.name}</Title>
        {store?.description && (
          <div
            className="site-header__intro-text"
            // Merchant-authored HTML, mirrors the Twig theme's `store.description|raw`.
            dangerouslySetInnerHTML={{ __html: store.description }}
          />
        )}
        {/* The slot reserves the loaded row's space in the SSR HTML (header.scss). */}
        <div className={`site-header__social-slot${hasSocial ? ' has-links' : ''}`}>
          <SallaSocial className="site-header__social" />
        </div>
      </div>
    </div>
  );
}

/**
 * Rebuilt storefront header — swapped in via `<TwilightProvider layout={ThemeLayout}>`.
 *
 * Two layouts, chosen by the `header_layout` theme setting:
 *  - **default** (used unless the setting is `lite`): a `lg+` top bar
 *    ({@link HeaderTopnav}) with the footer menu + language / branch / currency
 *    switchers, then a row of logo · horizontal mega-menu (`HeaderMainMenu`) ·
 *    action icons. Below `lg` it collapses to the same mobile bar as lite
 *    (burger + drawer + icons).
 *  - **lite**: centered logo, a menu button that opens the slide-in drawer,
 *    action icons, then a store-name / description / social row.
 *
 * The menu opens a slide-in drawer at every breakpoint ({@link HeaderNav}); the
 * search icon opens the Salla search modal through the `search::open` event
 * (the `<SallaSearch />` instance mounted at the end of this header). Styling
 * lives in `styles/04-components/header.scss`. The `header:start` / `header:end`
 * hook slots are kept for installed apps.
 *
 * The drawer's open state can be lifted: pass `navOpen` + `onNavOpenChange` and
 * the header renders controlled (ThemeLayout does this so the mobile bottom bar
 * shares the same drawer). Left unset, the header owns the state itself.
 */
interface HeaderProps {
  navOpen?: boolean;
  onNavOpenChange?: (open: boolean) => void;
}

export function Header({ navOpen: navOpenProp, onNavOpenChange }: HeaderProps = {}) {
  const { store, theme } = useTwilight();
  const { t, locale } = useTranslation();
  const openSearch = useOpenSearch();
  const isDefaultLayout = theme?.settings?.header_layout !== 'lite';
  const signature = storeLook(theme?.settings) === 'signature';
  const showTopnav =
    isDefaultLayout &&
    (theme?.settings as { header_show_topnav?: boolean } | undefined)?.header_show_topnav === true;
  const stickyEnabled = theme?.settings?.header_is_sticky !== false;
  // On unless the merchant turns it off (a store saved before the setting has no value).
  const showWishlist =
    (theme?.settings as { header_show_wishlist?: boolean } | undefined)?.header_show_wishlist !==
    false;
  const navHasContent = useNavHasContent();
  const [navOpenState, setNavOpenState] = useState(false);
  const navOpen = navOpenProp ?? navOpenState;
  const setNavOpen = (open: boolean) => {
    if (navOpenProp === undefined) setNavOpenState(open);
    onNavOpenChange?.(open);
  };
  const [scrolled, setScrolled] = useState(false);
  // Route match, not the `body` route class (`ROUTE_CLASS_MAP`, set from a
  // client effect) — during a pending client-side navigation *into* the
  // product page the body class can still read the *previous* route for a
  // moment (e.g. `.index`), leaving the mobile header visible until the
  // navigation settles. This is correct from the first tick of the
  // transition, matching `MobilePageTitleBar`'s product-page check.
  const isProductPage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === PRODUCT_ROUTE_ID),
  });
  // Same for home: `body.index` only exists after hydration, so the SSR home
  // page painted with the mobile header collapsed and then grew (CLS 0.38).
  const isHomePage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === HOME_ROUTE_ID),
  });
  // Store name, description, social and contacts under the logo: lite layout only,
  // when `header_show_store_info` is explicitly on (missing counts as off), and
  // on the home page alone unless `header_store_info_home_only` is turned off.
  const introSettings = theme?.settings as
    | { header_show_store_info?: boolean; header_store_info_home_only?: boolean }
    | undefined;
  const showIntro =
    !isDefaultLayout &&
    introSettings?.header_show_store_info === true &&
    (introSettings?.header_store_info_home_only === false || isHomePage);
  const BrandName = isHomePage && !showIntro ? 'h1' : 'span';
  // Marker in the flow, right where the main bar sits. The bar pins once this
  // scrolls out the top of the viewport (see below).
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  // Inside the Salla app the pinned bar sits below the status bar, so it must
  // pin when the sentinel reaches that line, not the screen's top edge.
  const safeTop = useAppSafeAreaTop();

  // Pin the main bar on scroll.
  //  - lite: near-immediately, once the page moves off the top;
  //  - default: only once the whole stack above the bar (ad + top bar) has
  //    scrolled away and the bar itself reaches the viewport edge. An
  //    IntersectionObserver on a zero-height sentinel does this without the
  //    boundary flicker a scrollY threshold would have (the sentinel keeps its
  //    place when the bar goes `position: fixed`, since `__bar-outer` reserves
  //    the height).
  useEffect(() => {
    if (!stickyEnabled) {
      setScrolled(false);
      return;
    }

    if (!isDefaultLayout) {
      const onScroll = () => setScrolled(window.scrollY > 4);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
    }

    const sentinel = stickySentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting), {
      threshold: 0,
      rootMargin: `-${safeTop}px 0px 0px 0px`,
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isDefaultLayout, stickyEnabled, safeTop]);

  const searchLabel = t('blocks.header.search', 'Search');
  const headerSettings = theme?.settings as
    | { search_placeholder?: unknown; header_whatsapp?: boolean }
    | undefined;
  const searchPlaceholder =
    localText(headerSettings?.search_placeholder, locale) ||
    t('games.search_placeholder', 'ابحث عن أي لعبة أو بطاقة تبيها هنا!');
  const cartCount = useCartCount();
  const whatsapp = headerSettings?.header_whatsapp !== false ? whatsappUrl(store?.contacts?.whatsapp) : undefined;

  return (
    <header
      className={`site-header site-header--${isDefaultLayout ? 'default' : 'lite'}${
        isProductPage ? ' site-header--product' : ''
      }${isHomePage ? ' site-header--home' : ''}`}
      suppressHydrationWarning
    >
      {/* The status bar's height inside the Salla app; nothing in a browser (header.scss). */}
      <div className="site-header__safe-area" aria-hidden="true" />
      <HookSlot name="header:start" />

      <AnnouncementBar />

      <div className="site-header__ad">
        <PageAdvertisements />
      </div>

      {/* "Delivering to …" tag (bullet delivery). Phones get it above the bars; on
          desktop it sits in the top nav (default layout) or its own slim row (lite).
          The element renders nothing when the store / market has no bullet delivery. */}
      <div className="site-header__bullet lg:hidden">
        <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-mobile" />
      </div>
      {/* The bar itself carries search, WhatsApp and the cart; the slim top strip
          (contacts, language, currency) is the merchant's choice, off by default. */}
      {showTopnav ? (
        <HeaderTopnav />
      ) : (
        <div className="site-header__bullet site-header__bullet--desktop hidden lg:block">
          <div className="container">
            <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-desktop" />
          </div>
        </div>
      )}

      {isDefaultLayout && (
        <div ref={stickySentinelRef} className="site-header__sticky-sentinel" aria-hidden="true" />
      )}

      <div className="site-header__bar-outer">
        <div className={`site-header__bar${scrolled ? ' is-scrolled' : ''}`}>
          <div className="container site-header__bar-inner">
            {/* The cell stays when the button goes, so the logo keeps its place. */}
            <div className="site-header__nav-toggle">
              {navHasContent && (
                <button
                  type="button"
                  className="header-action"
                  aria-label={t('blocks.header.main_menu', 'Menu')}
                  aria-expanded={navOpen}
                  onClick={() => setNavOpen(true)}
                >
                  {/* CSS burger — staggered bars that even out on hover/focus
                      (styles: header.scss `.site-header__burger`). */}
                  <span className="site-header__burger" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </button>
              )}
            </div>

            <Link className="site-header__brand" to="/">
              <StoreLogo
                alt=""
                priority
                // ~3x the largest box the CSS draws it in (160x48), so the CDN copy
                // stays sharp on 2x/3x screens. A square logo at 140x48 came back 48x48.
                width={480}
                height={144}
              />
              {/* With no intro row, the home page's only `<h1>` is the store name here,
                  as in the engine Header. */}
              <BrandName className="sr-only">{store?.name || 'Store'}</BrandName>
              {store?.name && (
                <span className="owr-brand-text" aria-hidden="true">
                  {store.name}
                  {/* The merchant's slogan from the store settings, under the name. */}
                  {(store.slogan?.trim() || (signature ? t('games.sig_slogan', 'شحن ألعاب وبطاقات رقمية') : '')) && (
                    <small className="owr-brand-slogan">{store.slogan?.trim() || t('games.sig_slogan', 'شحن ألعاب وبطاقات رقمية')}</small>
                  )}
                </span>
              )}
            </Link>

            {isDefaultLayout && (
              <nav
                className="site-header__mainmenu"
                aria-label={t('blocks.header.main_menu', 'Menu')}
              >
                <HeaderMainMenu />
              </nav>
            )}

            <div className="site-header__actions">
              <Link to="/account/notifications" className="owr-bell header-action" aria-label={t('games.notifications', 'الإشعارات')}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 9h16c0-2-2-3-2-9M10 21h4"/></svg></Link>
              <SallaUserMenu avatarOnly showHeader relativeDropdown className="header-action" />
              {store?.scope && canSwitchScope(store.scope) && (
                <ScopeButton label={store.scope.name || t('blocks.header.branches', 'Branches')} />
              )}
              {showWishlist && (
                <WishlistButton label={t('blocks.header.wishlist', 'Wishlist')} />
              )}
              <SallaCartSummary className="header-action">
                <ShoppingBagIcon slot="icon" aria-hidden="true" />
              </SallaCartSummary>
              {/* The signature look's cart on a phone, with its live count (games-signature.scss). */}
              <Link to="/cart" className="header-action owr-cart" aria-label={t('blocks.header.cart', 'Cart')}>
                <ShoppingBagIcon aria-hidden="true" />
                {cartCount > 0 && <span className="owr-cart__count">{formatCount(cartCount)}</span>}
              </Link>
              <button type="button" className="owr-search-trigger" aria-label={searchLabel} onClick={openSearch}><SearchIcon aria-hidden="true"/><span>{searchPlaceholder}</span></button>
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="header-action owr-whatsapp" aria-label={t('games.whatsapp', 'تواصل معنا على واتساب')}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s1 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>
                </a>
              )}
              <ColorSchemeToggle />
            </div>
          </div>
        </div>
      </div>

      {showIntro && <HeaderIntro isHomePage={isHomePage} />}

      <HeaderNav open={navOpen} onClose={() => setNavOpen(false)} />

      <SallaSearch suppressHydrationWarning />

      <HookSlot name="header:end" />
    </header>
  );
}
