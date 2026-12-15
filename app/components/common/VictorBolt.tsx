import { useId } from 'react';

/** The mark's own shapes (SignatureMark): its octagon, the silver arm and the gold bolt of the V. */
const OCTAGON = 'M21 3h22l18 18v22L43 61H21L3 43V21Z';
const ARM = 'M14 17h9l9 23-4 11Z';
const BOLT = 'M50 13H39l-8 20h7l-8 19 20-25h-8Z';

/**
 * The store mark blown up across a dark banner: its V, silver arm and gold bolt,
 * cuts the banner like a strike of lightning, with the mark's octagon as a faint
 * ring behind it and a glow along the bolt. Decorative; clicks pass through.
 *
 * `bar` is the full-bleed variant (the pack page's top bar): the V sits lower
 * and a gold hairline runs along the foot.
 */
export function VictorBolt({ bar = false, className = '' }: { bar?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <span className={`ow-bolt${bar ? ' ow-bolt--bar' : ''}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <svg className="ow-bolt__ring" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid meet">
        <path d={OCTAGON} fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d={OCTAGON} fill="none" stroke="currentColor" strokeWidth="0.5" transform="translate(32 32) scale(0.82) translate(-32 -32)" />
      </svg>
      <svg className="ow-bolt__v" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset=".55" stopColor="#D5D0E4" />
            <stop offset="1" stopColor="#8E86A8" />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--az-accent-hi, #FFE7A3)' }} />
            <stop offset=".55" style={{ stopColor: 'var(--az-accent, #EEB32B)' }} />
            <stop offset="1" style={{ stopColor: 'var(--az-accent-lo, #B9790F)' }} />
          </linearGradient>
          <filter id={`${id}f`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>
        <path className="ow-bolt__arm" d={ARM} fill={`url(#${id}s)`} />
        <path className="ow-bolt__halo" d={BOLT} fill="var(--az-accent, #FFC72C)" filter={`url(#${id}f)`} />
        <path className="ow-bolt__bolt" d={BOLT} fill={`url(#${id}g)`} />
      </svg>
    </span>
  );
}
