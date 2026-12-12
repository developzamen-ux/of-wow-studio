import { useEffect, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { localText } from '../../lib/localText';

const DISMISSED = 'announcement-dismissed';

interface AnnouncementSettings {
  announcement_text?: unknown;
  announcement_url?: string;
}

/**
 * A slim line above the header (theme settings `announcement_*`). Server-rendered
 * so it is in the first paint; closing it hides it for the rest of the visit, keyed
 * by its text so a new message shows again.
 */
export function AnnouncementBar() {
  const { theme } = useTwilight();
  const { t, locale } = useTranslation();
  const settings = theme?.settings as AnnouncementSettings | undefined;
  const text = localText(settings?.announcement_text, locale);
  const url = settings?.announcement_url?.trim();
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    try {
      if (text && sessionStorage.getItem(DISMISSED) === text) setClosed(true);
    } catch {
      /* storage blocked: keep it shown */
    }
  }, [text]);

  if (!text || closed) return null;

  const close = () => {
    setClosed(true);
    try {
      sessionStorage.setItem(DISMISSED, text);
    } catch {
      /* storage blocked */
    }
  };

  const external = url && /^https?:\/\//.test(url);
  return (
    <div className="ow-announce">
      <div className="container ow-announce__inner">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
          <path d="m12 2 2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z" />
        </svg>
        {url ? (
          external ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              {text}
            </a>
          ) : (
            <Link to={url}>{text}</Link>
          )
        ) : (
          <p>{text}</p>
        )}
        <button type="button" className="ow-announce__close" aria-label={t('games.close_announcement', 'إغلاق الإعلان')} onClick={close}>
          ×
        </button>
      </div>
    </div>
  );
}
