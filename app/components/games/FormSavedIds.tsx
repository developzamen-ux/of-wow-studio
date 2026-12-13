import { useEffect, useRef, useState, type RefObject } from 'react';
import type { SavedIds } from '../../hooks/useSavedIds';
import { SavedIdsBar } from './SavedIdsBar';

interface FormSavedIdsProps {
  /** Holds the product form (`AddToCartForm`). */
  formHost: RefObject<HTMLElement | null>;
  /** The option id of the player ID field. Nothing is drawn without one. */
  optionId: string | undefined;
  memory: SavedIds;
  /** Changes when the form is redrawn (another pack): the field is looked up again. */
  formKey?: unknown;
}

/**
 * The saved-IDs bar for a field drawn by Salla's <salla-product-options>. No React state
 * reaches that field, so its value is read from the form's events, and a saved ID is put
 * in the way typing would (the build's no-manual-dom check flags these on purpose).
 */
export function FormSavedIds({ formHost, optionId, memory, formKey }: FormSavedIdsProps) {
  const [value, setValue] = useState('');
  const remember = useRef(memory.remember);
  remember.current = memory.remember;
  const name = optionId ? `options[${optionId}]` : '';
  const field = () =>
    (name ? formHost.current?.querySelector<HTMLInputElement>(`form [name="${CSS.escape(name)}"]`) : null) ?? null;

  useEffect(() => {
    const form = formHost.current?.querySelector('form');
    if (!form || !name) {
      setValue('');
      return;
    }
    const sync = () => setValue(form.querySelector<HTMLInputElement>(`[name="${CSS.escape(name)}"]`)?.value ?? '');
    // Leaving the field keeps the ID, when the shopper turned saving on.
    const leave = (event: FocusEvent) => {
      const target = event.target as HTMLInputElement | null;
      if (target?.name === name) remember.current(target.value);
    };
    form.addEventListener('input', sync);
    form.addEventListener('change', sync);
    form.addEventListener('focusout', leave);
    const observer = new MutationObserver(sync);
    observer.observe(form, { childList: true, subtree: true });
    sync();
    return () => {
      observer.disconnect();
      form.removeEventListener('input', sync);
      form.removeEventListener('change', sync);
      form.removeEventListener('focusout', leave);
    };
  }, [formHost, name, formKey]);

  if (!optionId) return null;

  const fill = (id: string) => {
    const input = field();
    if (!input) return;
    // The native setter: React and Salla's component both see a typed value.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, id);
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    setValue(id);
  };

  return <SavedIdsBar memory={memory} value={value} onPick={fill} />;
}
