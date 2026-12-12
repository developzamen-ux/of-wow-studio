import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { whatsappUrl } from '../../../app/lib/whatsapp';

const settings: Record<string, unknown> = {};
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ theme: { settings } }),
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children }: { to: string; children?: unknown }) => <a href={to}>{children as never}</a>,
}));

const { AnnouncementBar } = await import('../../../app/components/ofwow/AnnouncementBar');

describe('whatsappUrl', () => {
  it('turns a number in any format into a wa.me link', () => {
    expect(whatsappUrl('+966 50 123 4567')).toBe('https://wa.me/966501234567');
    expect(whatsappUrl('00966501234567')).toBe('https://wa.me/966501234567');
  });
  it('keeps a full URL and drops empty values', () => {
    expect(whatsappUrl('https://wa.me/1')).toBe('https://wa.me/1');
    expect(whatsappUrl('  ')).toBeUndefined();
    expect(whatsappUrl(undefined)).toBeUndefined();
  });
});

describe('AnnouncementBar', () => {
  beforeEach(() => {
    for (const k of Object.keys(settings)) delete settings[k];
    sessionStorage.clear();
  });

  it('renders nothing without text', () => {
    expect(renderToString(<AnnouncementBar />)).toBe('');
  });

  it('is in the server HTML, linked when the merchant set a link', () => {
    settings.ofwow_announcement_text = 'كاش باك 10%';
    settings.ofwow_announcement_url = '/offers';
    const html = renderToString(<AnnouncementBar />);
    expect(html).toContain('كاش باك 10%');
    expect(html).toContain('href="/offers"');
  });

  it('opens an external link in a new tab', () => {
    settings.ofwow_announcement_text = 'تابعنا';
    settings.ofwow_announcement_url = 'https://example.com';
    render(<AnnouncementBar />);
    expect(screen.getByText('تابعنا').closest('a')?.getAttribute('target')).toBe('_blank');
  });

  it('stays closed for the visit once closed, until the text changes', () => {
    settings.ofwow_announcement_text = 'أهلًا';
    const { unmount } = render(<AnnouncementBar />);
    fireEvent.click(screen.getByRole('button', { name: 'إغلاق الإعلان' }));
    expect(screen.queryByText('أهلًا')).toBeNull();
    unmount();
    render(<AnnouncementBar />);
    expect(screen.queryByText('أهلًا')).toBeNull();
    settings.ofwow_announcement_text = 'عرض جديد';
    render(<AnnouncementBar />);
    expect(screen.getByText('عرض جديد')).toBeTruthy();
  });
});
