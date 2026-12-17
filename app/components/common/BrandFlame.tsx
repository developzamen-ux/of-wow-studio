import { useId } from 'react';
import { FLAME_GOLD, FLAME_LEFT, FLAME_RIGHT } from './flame';

/**
 * The store mark blown up across a dark banner: OF WOW's flame, its violet tongues
 * and the gold one between them, rising from the banner's corner with a faint
 * outline of the flame as a ring behind it and a glow along the gold. Decorative; clicks pass through.
 *
 * `bar` is the full-bleed variant (the pack page's top bar): the flame sits lower
 * and a gold hairline runs along the foot.
 */
export function BrandFlame({ bar = false, className = '' }: { bar?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <span className={`ow-bolt${bar ? ' ow-bolt--bar' : ''}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <svg className="ow-bolt__ring" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid meet">
        <g fill="none" stroke="currentColor" strokeWidth="0.6">
          <path d={FLAME_LEFT} />
          <path d={FLAME_GOLD} />
          <path d={FLAME_RIGHT} />
        </g>
      </svg>
      <svg className="ow-bolt__v" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E9E2FF" />
            <stop offset=".6" stopColor="#A893F2" />
            <stop offset="1" style={{ stopColor: 'var(--az-accent, #6E4FD8)' }} />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF0A0" />
            <stop offset=".55" stopColor="#FFD400" />
            <stop offset="1" stopColor="#E0A800" />
          </linearGradient>
          <filter id={`${id}f`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>
        <path className="ow-bolt__arm" d={FLAME_LEFT} fill={`url(#${id}s)`} />
        <path className="ow-bolt__arm" d={FLAME_RIGHT} fill={`url(#${id}s)`} />
        <path className="ow-bolt__halo" d={FLAME_GOLD} fill="#FFD400" filter={`url(#${id}f)`} />
        <path className="ow-bolt__bolt" d={FLAME_GOLD} fill={`url(#${id}g)`} />
      </svg>
    </span>
  );
}
