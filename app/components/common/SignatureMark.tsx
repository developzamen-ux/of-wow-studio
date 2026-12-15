import { useId } from 'react';

export interface SignatureMarkProps {
  size?: number;
  className?: string;
  /** Text for screen readers; empty marks it decorative. */
  label?: string;
}

/**
 * The signature look's logo mark: an ink octagon in a silver rim, a silver arm and a
 * gold bolt making the V. Drawn as SVG so it stays sharp at every size.
 */
export function SignatureMark({ size = 44, className, label = '' }: SignatureMarkProps) {
  const id = useId().replace(/:/g, '');
  const body = `${id}-body`;
  const silver = `${id}-silver`;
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
        <linearGradient id={body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--sg-glow, #3A1D8F)' }} />
          <stop offset="1" style={{ stopColor: 'var(--sg-night, #120828)' }} />
        </linearGradient>
        <linearGradient id={silver} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".55" stopColor="#D5D0E4" />
          <stop offset="1" stopColor="#8E86A8" />
        </linearGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--az-accent-hi, #FFE7A3)' }} />
          <stop offset=".55" style={{ stopColor: 'var(--az-accent, #EEB32B)' }} />
          <stop offset="1" style={{ stopColor: 'var(--az-accent-lo, #B9790F)' }} />
        </linearGradient>
      </defs>
      <path d="M21 3h22l18 18v22L43 61H21L3 43V21Z" fill={`url(#${body})`} stroke={`url(#${silver})`} strokeWidth="2.5" />
      <path d="M14 17h9l9 23-4 11Z" fill={`url(#${silver})`} />
      <path d="M50 13H39l-8 20h7l-8 19 20-25h-8Z" fill={`url(#${gold})`} />
    </svg>
  );
}
