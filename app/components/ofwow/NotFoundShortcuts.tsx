import { Link } from '@salla.sa/twilight-theme-engine/common';
import { categoryUrl } from './catalog';

/** Where most customers were heading: the store's busiest sections. */
const SHORTCUTS = [
  { label: 'شدات ببجي نشحنها لك', to: categoryUrl('direct') },
  { label: 'أكواد ببجي', to: categoryUrl('codes') },
  { label: 'تقسيط الشدات', to: categoryUrl('installment') },
  { label: 'بطاقات الألعاب', to: '/بطاقات-الألعاب/c1758869226' },
  { label: 'بطاقات رقمية', to: '/بطاقات-رقمية/c910845124' },
];

/**
 * A 404 should not be a dead end: the busiest sections one tap away, and the
 * search the customer probably wanted. Rendered at the `notfound:content` slot.
 */
export function NotFoundShortcuts() {
  const openSearch = () => window.salla?.event?.dispatch('search::open');

  return (
    <div className="ow-404">
      <p className="ow-404__lead">يمكن تبحث عن واحد من هذول؟</p>
      <ul className="ow-404__list">
        {SHORTCUTS.map((s) => (
          <li key={s.to}>
            <Link to={s.to} className="ow-404__chip">
              {s.label}
            </Link>
          </li>
        ))}
      </ul>
      <button type="button" className="ow-404__search" onClick={openSearch}>
        <i className="sicon-search" aria-hidden="true" /> ابحث في المتجر
      </button>
    </div>
  );
}
