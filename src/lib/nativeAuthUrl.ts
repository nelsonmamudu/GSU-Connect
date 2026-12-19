/** The only native URL allowed to install an authentication session. */
export function isNativeAuthCallback(url: URL, scheme: string): boolean {
  return url.protocol === `${scheme}:` && url.host === 'auth' && url.pathname === '/callback';
}
