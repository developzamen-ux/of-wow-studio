import { useEffect } from 'react';

export const BOTTOM_ALERT_VAR = '--ow-bottom-alert';

/**
 * Salla can pin its own bar to the bottom of the screen (`<salla-bottom-alert>`:
 * "المتاجر الجاهزة" on a store for sale, a trial notice…) at z-index 50, over the
 * dock and the buy bar, which are fixed to the same edge: the buy buttons ended up
 * under it, untappable. This writes its height to `--ow-bottom-alert` on <html>
 * (0px when there is none, or once it is closed) so those bars can sit on top of it.
 */
export function useBottomAlertInset(): void {
  useEffect(() => {
    const root = document.documentElement;
    let resize: ResizeObserver | undefined;
    let watched: Element | null = null;

    const write = () => {
      const el = watched?.isConnected ? watched : null;
      // The space the alert claims from the viewport's bottom edge, not just its
      // height: it can float above the edge (safe area, margins), and bars that
      // sit on it must clear its top, wherever that top actually is.
      const height = el ? Math.max(0, Math.round(window.innerHeight - el.getBoundingClientRect().top)) : 0;
      const visible = !!el && getComputedStyle(el).display !== 'none';
      const next = `${visible ? height : 0}px`;
      if (root.style.getPropertyValue(BOTTOM_ALERT_VAR) === next) return;
      root.style.setProperty(BOTTOM_ALERT_VAR, next);
      // The dock moved: the engine re-measures `--twilight-bottom-inset` (which the
      // buy bars sit on) on resize only.
      window.dispatchEvent(new Event('resize'));
    };

    const attach = () => {
      const el = document.querySelector('salla-bottom-alert');
      if (el === watched) return;
      resize?.disconnect();
      watched = el;
      if (el && typeof ResizeObserver !== 'undefined') {
        resize = new ResizeObserver(write);
        resize.observe(el);
      }
      write();
    };

    attach();
    // The alert is added (and removed when closed) by Salla's script, after hydration.
    const added = new MutationObserver(attach);
    added.observe(document.body, { childList: true, subtree: true });

    return () => {
      added.disconnect();
      resize?.disconnect();
      root.style.removeProperty(BOTTOM_ALERT_VAR);
    };
  }, []);
}
