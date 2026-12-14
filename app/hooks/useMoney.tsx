import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { useMoney as useEngineMoney } from '@salla.sa/twilight-theme-engine/hooks/useMoney';

/** «٢٩٫٩٩» → «29.99»: Arabic-Indic digits and decimal mark as English ones. */
export const toLatinDigits = (text: string) =>
  text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/٫/g, '.').replace(/٬/g, ',');

const latin = (node: ReactNode): ReactNode => {
  if (typeof node === 'string') return toLatinDigits(node);
  if (Array.isArray(node)) return node.map(latin);
  if (isValidElement(node)) {
    const el = node as ReactElement<{ children?: ReactNode }>;
    if (el.props.children == null) return el;
    return cloneElement(el, undefined, ...Children.toArray(el.props.children).map(latin));
  }
  return node;
};

/**
 * The engine's useMoney, always in English digits: prices read «29.99», never
 * «٢٩٫٩٩», whatever the store's "Arabic numerals" option says.
 */
export function useMoney() {
  const engine = useEngineMoney();
  const format: typeof engine.format = (...args) => latin(engine.format(...args)) as ReturnType<typeof engine.format>;
  return { ...engine, format };
}
