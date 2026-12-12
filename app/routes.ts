import { route } from '@tanstack/virtual-file-routes';
import type { VirtualRouteNode } from '@tanstack/virtual-file-routes';

// Custom pages of this theme. Each one also has its file in `app/routes/`.
export const routes: VirtualRouteNode[] = [route('/quick-buy', 'quick-buy.tsx')];
