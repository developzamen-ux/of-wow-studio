import { useCallback } from 'react';
import { useCanGoBack, useRouter } from '@tanstack/react-router';
import { useNavigate } from '@salla.sa/twilight-theme-engine/providers';

/**
 * A back button as an app has it: the previous page in this store when there is one,
 * else the store's home page, inside the app. `history.length` can't tell: it counts
 * the page the shopper came from (WhatsApp, a search), and going back there leaves
 * the store; reloading `/` dropped the store's path and the language.
 */
export function useGoBack(): () => void {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const navigate = useNavigate();
  return useCallback(() => {
    if (canGoBack) router.history.back();
    else navigate('/');
  }, [canGoBack, router, navigate]);
}
