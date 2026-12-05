/** True for http(s), mailto, protocol-relative, or same-origin file paths (e.g. .pdf). */
export function isBrowserHandledUrl(url: string): boolean {
  if (!url || url === '#') return false
  if (/^(https?:|mailto:|\/\/)/i.test(url)) return true
  const path = url.split(/[?#]/)[0] ?? url
  return /\.[a-z0-9]+$/i.test(path)
}

/** SPA click handler: placeholders no-op; assets/external leave the browser alone. */
export function handleAppLinkClick(
  e: Event,
  url: string,
  onNavigate: (path: string) => void,
): void {
  if (!url || url === '#') {
    e.preventDefault()
    return
  }
  if (isBrowserHandledUrl(url)) return
  e.preventDefault()
  onNavigate(url)
}
