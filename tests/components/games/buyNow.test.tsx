import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { useRef } from 'react';
import { BuyNowButton } from '../../../app/components/games/BuyNowButton';

function Panel({
  product,
  sticky,
}: {
  product: { id: number; options: { id: number; required: boolean }[] };
  sticky?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  return (
    <div ref={host}>
      <form>
        <input type="hidden" name="id" value={product.id} />
        <textarea name="notes" aria-label="ملاحظة" />
        <input type="checkbox" name="options[9][]" value="91" defaultChecked />
        <input type="checkbox" name="options[9][]" value="92" defaultChecked />
        <input name="options[1]" defaultValue="" />
        <select name="options[7]" aria-label="الفئة" defaultValue="">
          <option value="">اختر الفئة</option>
          <option value="72">325 شدة</option>
          <option value="73" disabled>660 شدة</option>
        </select>
        <input name="quantity" defaultValue="1" />
      </form>
      <BuyNowButton product={product} formHost={host} sticky={sticky} summary={sticky ? 'ببجي · 10' : undefined} />
    </div>
  );
}

describe('BuyNowButton', () => {
  it('stays disabled until the required field is filled, then adds with it and checks out', async () => {
    const addItem = vi.fn((_action: string, _data: FormData) => Promise.resolve());
    const submit = vi.fn(() => Promise.resolve());
    (window as unknown as { salla: unknown }).salla = { form: { submit: addItem }, cart: { submit } };
    const view = render(<Panel product={{ id: 5, options: [{ id: 1, required: true }] }} />);
    const button = view.getByRole('button', { name: 'اشترِ الآن' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(view.getByText('عبّ الحقول المطلوبة عشان تكمل.')).toBeTruthy();

    const field = view.container.querySelector('[name="options[1]"]') as HTMLInputElement;
    fireEvent.input(field, { target: { value: 'TEST5150' } });
    expect(button.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(button);
    });
    expect(addItem).toHaveBeenCalledWith('cart.addItem', expect.any(FormData));
    expect(addItem.mock.calls[0][1].get('options[1]')).toBe('TEST5150');
    expect(submit).toHaveBeenCalled();
  });

  it('requires both the native option choice and the player ID and keeps both IDs in the cart payload', async () => {
    const addItem = vi.fn((_action: string, _data: FormData) => Promise.resolve());
    const submit = vi.fn();
    (window as unknown as { salla: unknown }).salla = { form: { submit: addItem }, cart: { submit } };
    const view = render(<Panel product={{ id: 5, options: [{ id: 1, required: true }, { id: 7, required: true }] }} sticky />);
    const cartButton = view.getByRole<HTMLButtonElement>('button', { name: 'أضف للسلة' });
    const player = view.container.querySelector<HTMLInputElement>('[name="options[1]"]')!;
    const choice = view.getByRole<HTMLSelectElement>('combobox', { name: 'الفئة' });
    fireEvent.input(player, { target: { value: '5150' } });
    expect(cartButton.disabled).toBe(true);
    choice.value = '72';
    fireEvent(choice, new Event('changed', { bubbles: true }));
    expect(cartButton.disabled).toBe(false);
    fireEvent.input(view.getByRole('textbox', { name: 'ملاحظة' }), { target: { value: 'Order note' } });
    await act(async () => { fireEvent.click(cartButton); });
    expect(addItem).toHaveBeenCalledWith('cart.addItem', expect.any(FormData));
    const form = addItem.mock.calls[0][1];
    expect(Object.fromEntries(form)).toMatchObject({ id: '5', quantity: '1', 'options[1]': '5150', 'options[7]': '72', notes: 'Order note' });
    expect(form.getAll('options[9][]')).toEqual(['91', '92']);
    expect(submit).not.toHaveBeenCalled();
  });

  it('says so when Salla refuses, and does not check out', async () => {
    const addItem = vi.fn((_action: string, _data: FormData) => Promise.reject(new Error('out')));
    const submit = vi.fn();
    (window as unknown as { salla: unknown }).salla = { form: { submit: addItem }, cart: { submit } };
    const view = render(<Panel product={{ id: 5, options: [] }} />);
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'اشترِ الآن' }));
    });
    expect(submit).not.toHaveBeenCalled();
    expect(view.getByRole('alert').textContent).toBe('ما قدرنا نكمل الطلب، جرّب مرة ثانية.');
  });

  it('as the pinned summary bar: shows the pick, adds to the cart alone, or adds and pays', async () => {
    const addItem = vi.fn((_action: string, _data: FormData) => Promise.resolve());
    const submit = vi.fn(() => Promise.resolve());
    (window as unknown as { salla: unknown }).salla = { form: { submit: addItem }, cart: { submit } };
    const view = render(<Panel product={{ id: 5, options: [] }} sticky />);
    expect(view.getByText('ببجي · 10')).toBeTruthy();
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'أضف للسلة' }));
    });
    expect(addItem).toHaveBeenCalledTimes(1);
    expect(submit).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'أضف وادفع' }));
    });
    expect(addItem).toHaveBeenCalledTimes(2);
    expect(submit).toHaveBeenCalled();
  });
});
