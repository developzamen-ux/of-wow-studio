import { memo } from 'react';

interface Feature {
  title?: string;
  text?: string;
}

export interface TrustStripProps {
  data: { items?: Feature[]; [key: string]: unknown };
}

const ICONS = [
  // bolt: instant delivery
  'M13 2 4 14h7l-1 8 9-12h-7z',
  // headset: support
  'M4 14v-2a8 8 0 0 1 16 0v2M4 14a2 2 0 0 0 2 2h1v-5H6a2 2 0 0 0-2 2zm16 0a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2zM17 16v1a3 3 0 0 1-3 3h-2',
  // shield: secure payment
  'M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6zM9 12l2 2 4-4',
  // card: installments
  'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
];

/** Short promises (delivery, support, payment) under one row of icons. */
export const TrustStrip = memo(function TrustStrip({ data }: TrustStripProps) {
  const items = (data.items ?? []).filter((f) => f.title);
  if (!items.length) return null;
  return (
    <div className="owt container">
      <ul className="owt__list">
        {items.map((f, i) => (
          <li key={i}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONS[i % ICONS.length]} />
            </svg>
            <div>
              <strong>{f.title}</strong>
              {f.text && <span>{f.text}</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
});
