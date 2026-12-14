import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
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
  /**
   * The pack being bought, for a direct top-up: once an ID is typed, a line says what
   * goes to which ID, so a wrong one is caught before paying, not after.
   */
  confirmWhat?: string;
}

/**
 * The saved-IDs bar for a field drawn by Salla's <salla-product-options>. No React state
 * reaches that field, so its value is read from the form's events, and a saved ID is put
 * in the way typing would (the build's no-manual-dom check flags these on purpose).
 */
export function FormSavedIds({ formHost, optionId, memory, formKey, confirmWhat }: FormSavedIdsProps) {
  const { t } = useTranslation();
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

  // The ID check goes right under the form's fields, above its buy buttons: a spot of
  // ours placed after Salla's options element, kept there while the form redraws.
  const [checkHost, setCheckHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const form = formHost.current?.querySelector('form');
    if (!form || !name || !confirmWhat) {
      setCheckHost(null);
      return;
    }
    const host = document.createElement('div');
    host.className = 'owq-idcheck-host';
    const place = () => {
      const options = form.querySelector('salla-product-options');
      if (options && host.previousElementSibling !== options) options.after(host);
    };
    place();
    setCheckHost(host);
    const observer = new MutationObserver(place);
    observer.observe(form, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      host.remove();
    };
  }, [formHost, name, formKey, !!confirmWhat]);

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

  const typed = value.trim();
  const check = confirmWhat && typed.length >= 4 && (
        <p className="owq-idcheck" aria-live="polite">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 12 5 5 9-10" />
          </svg>
          <span>
            {t('games.qb_id_check_to', 'بنشحن')} <strong>{confirmWhat}</strong> {t('games.qb_id_check_for', 'للآيدي')}{' '}
            <bdi dir="ltr" className="owq-idcheck__id">{typed}</bdi>.{' '}
            {t('games.qb_id_check_note', 'تأكد منه قبل الدفع، الشحن ما يرجع.')}
          </span>
        </p>
  );
  return (
    <>
      <SavedIdsBar memory={memory} value={value} onPick={fill} />
      {check && (checkHost ? createPortal(check, checkHost) : check)}
    </>
  );
}
