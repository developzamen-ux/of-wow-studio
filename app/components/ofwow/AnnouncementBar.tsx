import { useEffect, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';

const DISMISSED = 'ofwow-announcement-dismissed';

interface AnnouncementSettings {
  ofwow_announcement_text?: string;
  ofwow_announcement_url?: string;
}

/**
 * A slim line above the header (theme settings `ofwow_announcement_*`). Server-rendered
 * so it is in the first paint; closing it hides it for the rest of the visit, keyed
 * by its text so a new message shows again.
 */
export function AnnouncementBar() {
  const { theme } = useTwilight();
  const settings = theme?.settings as AnnouncementSettings | undefined;
  const text = settings?.ofwow_announcement_text?.trim();
  const url = settings?.ofwow_announcement_url?.trim();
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
        <button type="button" className="ow-announce__close" aria-label="إغلاق الإعلان" onClick={close}>
          ×
        </button>
      </div>
    </div>
  );
}
