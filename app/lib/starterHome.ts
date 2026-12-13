/**
 * The engine's no-blocks home fallback: on a store with no home blocks yet (a theme
 * just installed) it draws `latest-products` alone, with `{ path: 'latest-products' }`
 * and nothing a merchant set. A block the merchant placed carries its own fields.
 */
export function isStarterHome(data: Record<string, unknown>): boolean {
  return Object.keys(data).every((key) => key === 'path' || key === 'priority');
}
