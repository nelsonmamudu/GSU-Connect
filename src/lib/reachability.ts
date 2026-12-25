/**
 * Can the GSU Connect server be reached right now?
 *
 * `navigator.onLine` only says a network is joined; it stays true on mobile
 * data with no balance or a router with no internet. Any answer at all, even an
 * error page, counts: the question is whether a reload would find the server.
 */
export async function serverReachable(timeoutMs = 5000): Promise<boolean> {
  if (navigator.onLine === false) return false;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    await fetch(`/version.json?probe=${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: abort.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
