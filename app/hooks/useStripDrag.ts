import { useEffect, type RefObject } from 'react';

/**
 * Lets a mouse drag a sideways-scrolling strip, as a finger already can. A drag
 * of more than a few pixels swallows the click that ends it, so dragging never
 * picks the card it started on. Touch and pen keep the browser's own scrolling.
 */
export function useStripDrag(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let startX = 0;
    let startLeft = 0;
    let down = false;
    let moved = false;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (el.scrollWidth <= el.clientWidth) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = el.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) {
        moved = true;
        el.classList.add('is-dragging');
      }
      el.scrollLeft = startLeft - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      el.classList.remove('is-dragging');
    };
    const onClick = (e: MouseEvent) => {
      if (!moved) return;
      moved = false;
      e.preventDefault();
      e.stopPropagation();
    };

    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('click', onClick, true);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('click', onClick, true);
    };
  }, [ref]);
}

/** One screen of the strip forward (+1) or back (-1), whatever the page direction. */
export function scrollStrip(el: HTMLElement | null, step: 1 | -1) {
  if (!el) return;
  const rtl = getComputedStyle(el).direction === 'rtl';
  el.scrollBy({ left: step * (rtl ? -1 : 1) * el.clientWidth * 0.9, behavior: 'smooth' });
}
