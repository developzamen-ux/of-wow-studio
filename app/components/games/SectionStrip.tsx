import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStripDrag, scrollStrip } from '../../hooks/useStripDrag';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

/**
 * A game's parts in one sideways strip. When some parts sit past the edge, the far end
 * fades and an arrow there slides the strip on, so a shopper on a phone sees there is
 * more than the four in sight. Once slid, the near end does the same the other way,
 * back to the first parts. The picked part is brought into view on arrival.
 */
export function SectionStrip({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLElement>(null);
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
    const current = el.querySelector<HTMLElement>('[aria-current]');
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
    <div className={`owq-sections-wrap${more ? ' has-more' : ''}${back ? ' has-back' : ''}`}>
      {back && (
        <button
          type="button"
          className="owq-sections__more owq-sections__more--back"
          aria-label={t('games.qb_sections_back', 'الأجزاء الأولى')}
          onClick={() => scrollStrip(ref.current, -1)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
      <nav className="owq-sections" aria-label={label} ref={ref}>
        {children}
      </nav>
      {more && (
        <button
          type="button"
          className="owq-sections__more"
          aria-label={t('games.qb_sections_more', 'أجزاء أكثر')}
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
