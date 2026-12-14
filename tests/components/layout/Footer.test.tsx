import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Footer } from '../../../app/components/layout/Footer';

const state = {
  store: {} as Record<string, unknown>,
  theme: { settings: {} as Record<string, unknown> },
  footerMenu: [] as unknown[],
  /** Makes `ImageModal` suspend, as the engine's lazy one does until its code loads. */
  modalPending: false,
};

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ store: state.store, theme: state.theme }),
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ locale: 'en', t: (_k: string, fb?: string) => fb ?? _k }),
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks', () => ({
  HookSlot: ({ fallback }: { fallback?: unknown }) => <>{fallback as never}</>,
  useIsClient: () => true,
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ children }: { children?: unknown }) => <a>{children as never}</a>,
  Image: () => <img alt="" />,
}));
vi.mock('@salla.sa/twilight-theme-engine/modal', () => ({
  ImageModal: () => {
    if (state.modalPending) throw new Promise(() => {});
    return null;
  },
}));
vi.mock('@salla.sa/twilight-theme-engine/layout', () => ({ MadeWithSalla: () => null }));
vi.mock('@salla.sa/twilight-theme-engine/api/menu', () => ({
  menu: { footer: async () => state.footerMenu },
}));
vi.mock('@salla.sa/twilight-components-react/apps-icons', () => ({ SallaAppsIcons: () => null }));
vi.mock('@salla.sa/twilight-components-react/contacts', () => ({
  SallaContacts: ({ isHeader }: { isHeader?: boolean }) => (
    <div data-testid={isHeader ? 'contacts-row' : 'contacts-list'} />
  ),
}));
vi.mock('@salla.sa/twilight-components-react/social', () => ({ SallaSocial: () => null }));
vi.mock('@salla.sa/twilight-components-react/menu', () => ({
  SallaMenu: () => <ul data-testid="footer-menu" />,
}));
vi.mock('@salla.sa/twilight-components-react/trust-badges', () => ({
  SallaTrustBadges: () => null,
}));
vi.mock('@salla.sa/twilight-components-react/payments', () => ({ SallaPayments: () => null }));

function renderFooter(inSheet = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Footer inSheet={inSheet} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  state.store = { name: 'Acme', contacts: { whatsapp: '+966500000000', email: 'a@b.c' } };
  state.theme = { settings: {} };
  state.footerMenu = [{ id: 1, title: 'About', url: '/about' }];
  state.modalPending = false;
});

describe('Footer', () => {
  // The tax certificate's modal is lazy. Its own boundary keeps the footer from waiting on it,
  // now that the footer hydrates with the page instead of in a boundary of its own.
  it('renders while the tax certificate modal is still loading', () => {
    state.store = {
      ...state.store,
      settings: { tax: { number: '300000000000003', certificate: 'https://cdn.test/c.png' } },
    };
    state.modalPending = true;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const html = renderToString(
      <QueryClientProvider client={client}>
        <Footer />
      </QueryClientProvider>
    );

    expect(html).toContain('store-footer');
    expect(html).toContain('300000000000003');
  });

  it('shows the old SBC badge, linked to the certificate page, for a KSA store without a seal token', () => {
    state.store = { ...state.store, store_country: 'SA', settings: { certificate: { id: '0000346368' } } };
    renderFooter();

    const sbc = screen.getAllByTestId('store-footer-sbc')[0];
    expect(sbc.getAttribute('href')).toBe('https://eauthenticate.saudibusiness.gov.sa/certificate-details/0000346368');
  });

  it('drops the old SBC badge when the store has the new SBC seal token', () => {
    state.store = {
      ...state.store,
      store_country: 'SA',
      settings: { certificate: { id: '0000346368', token: 'ZTE4ck9aMVhSY1pKellaTkU5QnlEQT09' } },
    };
    renderFooter();

    expect(screen.queryByTestId('store-footer-sbc')).toBeNull();
  });

  it.each(['AE', 'EG', undefined])('drops the SBC badge for a store registered outside KSA (store_country: %s)', (country) => {
    state.store = { ...state.store, store_country: country, settings: { certificate: { id: '0000346368' } } };
    renderFooter();

    expect(screen.queryByTestId('store-footer-sbc')).toBeNull();
  });

  it('shows the registration numbers the store holds with Salla, with no theme setting', () => {
    state.store = { ...state.store, settings: { commercial_number: '1010101010', freelance_number: 'FL-123' } };
    const { container } = renderFooter();
    expect(container.querySelector('.store-footer__cr--commercial')?.textContent).toContain('1010101010');
    expect(container.querySelector('.store-footer__cr--freelance')?.textContent).toContain('FL-123');
  });

  it('prefers the Salla record over the manual cr_number, which only fills a gap', () => {
    state.store = { ...state.store, settings: { commercial_number: '1010101010' } };
    state.theme = { settings: { cr_number: '999' } };
    const { container } = renderFooter();
    expect(container.querySelector('.store-footer__cr--commercial')?.textContent).toContain('1010101010');
    state.store = { ...state.store, settings: { commercial_number: null } };
    const again = renderFooter();
    expect(again.container.querySelectorAll('.store-footer__cr--commercial')[0]?.textContent).toContain('999');
  });

  it('shows the store name where the logo goes when the store has no logo', () => {
    const { container } = renderFooter();
    expect(container.querySelector('.store-footer__name')?.textContent).toBe('Acme');
    state.store = { ...state.store, logo: 'https://cdn.test/logo.png' };
    expect(renderFooter().container.querySelector('.store-footer__name')).toBeNull();
  });

  it('shows no registration row when the store has none', () => {
    state.store = { ...state.store, settings: { commercial_number: null, freelance_number: '' } };
    const { container } = renderFooter();
    expect(container.querySelector('.store-footer__cr')).toBeNull();
  });

  it('gives the store contacts their own «تواصل معنا» column, one row per channel', () => {
    renderFooter();
    expect(screen.getByText('تواصل معنا')).toBeTruthy();
    expect(screen.getByTestId('contacts-list')).toBeTruthy();
  });

  it('drops the contacts column when the store has no contact at all', () => {
    state.store = { name: 'Acme', contacts: {} };
    renderFooter();
    expect(screen.queryByTestId('contacts-list')).toBeNull();
    expect(screen.queryByText('تواصل معنا')).toBeNull();
  });

  it('shows only the store\'s own app links, not Salla\'s', async () => {
    const { storeOwnApps } = await import('../../../app/components/layout/Footer');
    expect(storeOwnApps({ appstore: 'https://apps.apple.com/sa/app/of-wow/id1', googleplay: 'https://play.google.com/store/apps/details?id=sa.salla.app' }))
      .toEqual({ appstore: 'https://apps.apple.com/sa/app/of-wow/id1' });
    expect(storeOwnApps({ googleplay: 'https://play.google.com/store/apps/details?id=com.salla.x' })).toBeNull();
    expect(storeOwnApps(undefined)).toBeNull();
  });

  it('lays the merchant footer menu inline when it has links', async () => {
    renderFooter();
    await waitFor(() => expect(screen.getByTestId('footer-menu')).toBeTruthy());
    expect(screen.queryByTestId('footer-basic-links')).toBeNull();
  });

  it("falls back to the shopper's pages when the store has no footer menu", async () => {
    state.footerMenu = [];
    renderFooter();
    await waitFor(() => expect(screen.getByTestId('footer-basic-links')).toBeTruthy());
    expect(screen.getByText('طلباتي')).toBeTruthy();
    expect(screen.queryByText('نقاط الولاء')).toBeNull();
  });

  it('adds loyalty to those pages only when the store runs it', async () => {
    state.footerMenu = [];
    state.store = { ...state.store, settings: { is_loyalty_enabled: true } };
    renderFooter();
    await waitFor(() => expect(screen.getByText('نقاط الولاء')).toBeTruthy());
  });

  it('keeps the compact contacts row in the centered layout', () => {
    state.theme = { settings: { footer_layout: 'centered' } };
    renderFooter();
    expect(screen.getByTestId('contacts-row')).toBeTruthy();
  });

  it('hides on mobile by default in the store-colours look, its widgets being in the account sheet', () => {
    state.theme = { settings: { store_look: 'store' } };
    const { container } = renderFooter();
    expect(container.querySelector('footer')?.className).not.toContain('store-footer--on-mobile');
  });

  it('shows on mobile in the signature look, as its design does', () => {
    state.theme = { settings: {} };
    const { container } = renderFooter();
    expect(container.querySelector('footer')?.className).toContain('store-footer--on-mobile');
  });

  it('marks itself to show on mobile with footer_show_on_mobile', () => {
    state.theme = { settings: { footer_show_on_mobile: true } };
    const { container } = renderFooter();
    expect(container.querySelector('footer')?.className).toContain('store-footer--on-mobile');
  });

  it('never marks the account sheet copy to show on mobile', () => {
    state.theme = { settings: { footer_show_on_mobile: true } };
    const { container } = renderFooter(true);
    expect(container.querySelector('.store-footer')?.className).not.toContain('store-footer--on-mobile');
  });
});
