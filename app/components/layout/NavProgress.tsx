import { useEffect, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

/** How long a navigation may take before the bar shows: a quick one shows nothing. */
const SHOW_AFTER_MS = 120;

/**
 * A thin bar along the top while the next page loads. The page itself stays on
 * screen (router.tsx keeps the skeleton back), so this is the only sign a tap was
 * heard: no blank page, no placeholders.
 */
export function NavProgress() {
  const { t } = useTranslation();
  const loading = useRouterState({ select: (s) => s.isLoading });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!loading) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);

  return (
    <div
      className={`ow-nav-progress${visible ? ' is-active' : ''}`}
      role="progressbar"
      aria-hidden={!visible}
      aria-label={t('games.loading', 'جاري التحميل')}
    />
  );
}
