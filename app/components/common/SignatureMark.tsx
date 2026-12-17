import { useId } from 'react';
import { FLAME_GOLD, FLAME_LEFT, FLAME_RIGHT } from './flame';

export interface SignatureMarkProps {
  size?: number;
  className?: string;
  /** Text for screen readers; empty marks it decorative. */
  label?: string;
}

/**
 * The signature look's logo mark: OF WOW's flame. The two outer tongues run from
 * soft lilac to the identity's violet, so they read on the ink header and on a
 * light page alike; the middle tongue is gold. Drawn as SVG so it stays sharp at every size.
 */
export function SignatureMark({ size = 44, className, label = '' }: SignatureMarkProps) {
  const id = useId().replace(/:/g, '');
  const violet = `${id}-violet`;
  const gold = `${id}-gold`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient id={violet} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--sg-glow-soft, #CFC2F7)' }} />
          <stop offset="1" style={{ stopColor: 'var(--az-accent, #6E4FD8)' }} />
        </linearGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE66B" />
          <stop offset="1" stopColor="#FFC400" />
        </linearGradient>
      </defs>
      <path d={FLAME_LEFT} fill={`url(#${violet})`} />
      <path d={FLAME_RIGHT} fill={`url(#${violet})`} />
      <path d={FLAME_GOLD} fill={`url(#${gold})`} />
    </svg>
  );
}
