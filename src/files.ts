/** Offline builds supply embedded resources. In the hosted version, all URLs
 * are ordinary cacheable same-origin resources. */
declare global {
  interface Window {
    noelAssets?: Record<string, string>
  }
}

export function asset(path: string) {
  return window.noelAssets?.[path] ?? path
}
