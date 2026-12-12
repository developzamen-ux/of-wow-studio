import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

/** The empty cart's way back into the store. */
export function ContinueBrowsing() {
  const { t } = useTranslation();
  return (
    <div className="owr-cart-links">
      <Link className="owr-action" to="/">
        {t('games.continue_browsing', 'متابعة التصفح')}
      </Link>
    </div>
  );
}
