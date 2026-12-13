import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StoreSearchForm } from '../../../app/components/games/StoreSearchForm';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({ useNavigate: () => navigate }));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

describe('StoreSearchForm', () => {
  beforeEach(() => navigate.mockClear());

  it('trims and URL-encodes the entered search for a same-page route transition', () => {
    render(<StoreSearchForm query="" />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: ' ببجي & 60 ' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(navigate).toHaveBeenCalledWith('/search?q=%D8%A8%D8%A8%D8%AC%D9%8A+%26+60');
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('ببجي & 60');
  });

  it('clears the submitted query and puts focus back in the input', () => {
    render(<StoreSearchForm query="ببجي" />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(navigate).toHaveBeenCalledWith('/search?q=');
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
    expect(document.activeElement).toBe(screen.getByRole('searchbox'));
  });

  it('updates the draft when browser history changes the query', () => {
    const { rerender } = render(<StoreSearchForm query="first" />);
    rerender(<StoreSearchForm query="second" />);
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('second');
  });

  it('does not navigate for an unchanged query', () => {
    render(<StoreSearchForm query="" />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '  ' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(navigate).not.toHaveBeenCalled();
  });
});
