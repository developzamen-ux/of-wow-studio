import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { PackLadder, amountText } from '../../../app/components/games/PackLadder';
import { buildLadder } from '../../../app/lib/packLadder';

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fallback: string) => fallback, locale: 'ar' }),
}));
let arabic = false;
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ store: { settings: { arabic_numbers_enabled: arabic } } }),
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useMoney', () => ({
  useMoney: () => ({ format: (n: number) => `${n.toFixed(2)} ر.س` }),
}));

afterEach(() => {
  cleanup();
  arabic = false;
  vi.useRealTimers();
});

const ladder = buildLadder([
  { id: 'a', name: '60 شدة', price: 4.99, out: false },
  { id: 'b', name: '325 شدة', price: 24.99, out: false },
  { id: 'c', name: '660 شدة', price: 37.99, out: false },
  { id: 'd', name: '1800 شدة', price: 89.99, out: false },
  { id: 'e', name: '3850 شدة', price: 174.99, out: false },
])!;

describe('PackLadder', () => {
  it('shows the best deals, the chosen pack big and the cheaper upgrade', () => {
    const view = render(<PackLadder ladder={ladder} selectedId="c" onPick={() => {}} onPrefetch={() => {}} />);
    expect(view.container.querySelectorAll('.owl-deal')).toHaveLength(3);
    expect(view.container.querySelector('.owl-screen__amount')!.textContent).toContain('660');
    expect(view.container.querySelector('.owl-upgrade')!.textContent).toContain('1,800');
    expect(view.container.querySelector('.owl-upgrade')!.textContent).toContain('52.00');
  });

  it('picks the pack once the ruler rests, and steps with the arrows', () => {
    vi.useFakeTimers();
    const onPick = vi.fn();
    const view = render(<PackLadder ladder={ladder} selectedId="a" onPick={onPick} onPrefetch={() => {}} />);
    const ruler = view.container.querySelector<HTMLInputElement>('.owl-ruler__input')!;
    fireEvent.change(ruler, { target: { value: '1' } });
    fireEvent.change(ruler, { target: { value: '3' } });
    expect(onPick).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(300));
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith('d');
    expect(view.getAllByText('أصغر')[0].closest('button')!.disabled).toBe(false);
    fireEvent.click(view.getAllByText('أكبر')[0].closest('button')!);
    act(() => vi.advanceTimersByTime(300));
    expect(onPick).toHaveBeenLastCalledWith('e');
  });

  it('writes the sizes in English digits even when the store turns Arabic numerals on', () => {
    expect(amountText(1800, false)).toBe('1,800');
    expect(amountText(1800, true)).toBe('١٬٨٠٠');
    arabic = true;
    const view = render(<PackLadder ladder={ladder} selectedId="c" onPick={() => {}} onPrefetch={() => {}} />);
    expect(view.container.querySelector('.owl-screen__amount')!.textContent).toContain('660');
  });
});
