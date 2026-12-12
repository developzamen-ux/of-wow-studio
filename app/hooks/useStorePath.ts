import { useCallback } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { toStorePath } from '../lib/storePath';

/** `toStorePath` bound to the current store's URL. */
export function useStorePath() {
  const { store } = useTwilight();
  const url = store?.url;
  return useCallback((href: string | undefined) => toStorePath(href, url), [url]);
}
