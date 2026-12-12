import { memo } from 'react';
import { pickerValue } from '../../../lib/pickerValue';
import { sallaIcon } from '../../../lib/sallaIcon';

interface Feature {
  title?: string;
  text?: string;
  /** The merchant's pick from the editor; empty keeps the icon of the item's place. */
  icon?: unknown;
}

export interface TrustStripProps {
  data: { items?: Feature[]; [key: string]: unknown };
}

/* 24px line icons, by the names the editor offers. */
export const TRUST_ICONS: Record<string, string> = {
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  support:
    'M4 14v-2a8 8 0 0 1 16 0v2M4 14a2 2 0 0 0 2 2h1v-5H6a2 2 0 0 0-2 2zm16 0a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2zM17 16v1a3 3 0 0 1-3 3h-2',
  shield: 'M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6zM9 12l2 2 4-4',
  card: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-4-6-4-6-1.5S10 7 12 7c2 0 6 1 6-1.5S14 3 12 7',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  tag: 'M3 5v6l9 9 8-8-9-9H5a2 2 0 0 0-2 2Zm4 2h.01',
};
const BY_PLACE = ['bolt', 'support', 'shield', 'card'];

/** Short promises (delivery, support, payment) under one row of icons. */
export const TrustStrip = memo(function TrustStrip({ data }: TrustStripProps) {
  const items = (data.items ?? []).filter((f) => f.title);
  if (!items.length) return null;
  return (
    <div className="owt container">
      <ul className="owt__list">
        {items.map((f, i) => {
          const font = sallaIcon(f.icon);
          const picked = pickerValue(f.icon);
          const icon = picked && Object.hasOwn(TRUST_ICONS, picked) ? picked : BY_PLACE[i % BY_PLACE.length];
          return (
            <li key={i}>
              {font ? (
                <i className={`owt__icon ${font}`} aria-hidden="true" />
              ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={TRUST_ICONS[icon]} />
              </svg>
              )}
              <div>
                <strong>{f.title}</strong>
                {f.text && <span>{f.text}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
});
