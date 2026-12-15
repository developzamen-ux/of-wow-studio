/** The bolt on «أضف وادفع» and the bag on «أضف للسلة» in the quick-buy bar. */
const svg = {
  className: 'owq-buyicon',
  viewBox: '0 0 24 24',
  width: 18,
  height: 18,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export const BoltIcon = () => (
  <svg {...svg}>
    <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z" />
  </svg>
);

export const BagIcon = () => (
  <svg {...svg}>
    <path d="M5 8h14l1 13H4L5 8Z" />
    <path d="M9 10V7a3 3 0 0 1 6 0v3" />
  </svg>
);
