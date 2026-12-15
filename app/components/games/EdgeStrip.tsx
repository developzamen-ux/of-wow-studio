import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStripDrag, scrollStrip } from '../../hooks/useStripDrag';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

/**
 * A sideways strip of chips (a game's parts, quick buy's sections). When some parts sit past the edge, the far end
 * fades and an arrow there slides the strip on, so a shopper on a phone sees there is
 * more than the four in sight. Once slid, the near end does the same the other way,
 * back to the first parts. The picked part is brought into view on arrival.
 */
export function EdgeStrip({
  label,
  className,
  frame,
  role,
  children,
}: {
  label: string;
  /** The strip's own class, which lays out its chips. */
  className: string;
  /** The frame's extra class, for its spacing. */
  frame?: string;
  /** `toolbar` for a row of filter buttons; a row of links is a `nav`. */
  role?: 'toolbar';
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [back, setBack] = useState(false);
  useStripDrag(ref);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      setMore(el.scrollWidth - el.clientWidth - Math.abs(el.scrollLeft) > 4);
      setBack(Math.abs(el.scrollLeft) > 4);
    };
    const current = el.querySelector<HTMLElement>('[aria-current], [aria-pressed="true"]');
    if (current) {
      // Into view without moving the page: only the strip scrolls.
      const box = el.getBoundingClientRect();
      const item = current.getBoundingClientRect();
      if (item.left < box.left || item.right > box.right) {
        el.scrollLeft += item.left < box.left ? item.left - box.left - 16 : item.right - box.right + 16;
      }
    }
    check();
    el.addEventListener('scroll', check, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(check);
    observer?.observe(el);
    return () => {
      el.removeEventListener('scroll', check);
      observer?.disconnect();
    };
  }, [children]);

  return (
    <div className={`ow-strip${frame ? ` ${frame}` : ''}${more ? ' has-more' : ''}${back ? ' has-back' : ''}`}>
      {back && (
        <button
          type="button"
          className="ow-strip__arrow ow-strip__arrow--back"
          aria-label={t('games.strip_back', 'الرجوع للبداية')}
          onClick={() => scrollStrip(ref.current, -1)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
      {role ? (
        <div className={`${className} ow-strip__track`} role={role} aria-label={label} ref={ref}>
          {children}
        </div>
      ) : (
        <nav className={`${className} ow-strip__track`} aria-label={label} ref={ref}>
          {children}
        </nav>
      )}
      {more && (
        <button
          type="button"
          className="ow-strip__arrow"
          aria-label={t('games.strip_more', 'المزيد')}
          onClick={() => scrollStrip(ref.current, 1)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </div>
  );
}
