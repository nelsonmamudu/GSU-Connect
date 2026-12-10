/**
 * In-app deep links.
 *
 * A notification carries a relative link (`?notice=<uuid>`, `?chat=<uuid>`) so the
 * same string works from a push payload, a URL the person can share, and the in-app
 * centre. Nothing here trusts the input: anything that is not a well-formed id is
 * ignored rather than navigating to a dead screen.
 */
export type AppDeepLink =
  | { kind: 'chat'; chatId: string }
  | { kind: 'notice'; noticeId: string }
  | { kind: 'post'; postId: string }
  | { kind: 'notifications' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readParams(search: string, hash: string): URLSearchParams {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  // Support both ?chat=… and #chat=…; the app already uses the hash for auth links.
  const hashQuery = hash.replace(/^#/, '');
  if (hashQuery.includes('=')) {
    const fromHash = new URLSearchParams(hashQuery);
    fromHash.forEach((value, key) => {
      if (!params.has(key)) params.set(key, value);
    });
  }
  return params;
}

export function parseDeepLink(search: string, hash = ''): AppDeepLink | null {
  const params = readParams(search, hash);

  const chat = params.get('chat');
  if (chat && UUID.test(chat)) return { kind: 'chat', chatId: chat };

  const notice = params.get('notice');
  if (notice && UUID.test(notice)) return { kind: 'notice', noticeId: notice };

  const post = params.get('post');
  if (post && UUID.test(post)) return { kind: 'post', postId: post };

  if (params.get('notifications') === '1') return { kind: 'notifications' };

  return null;
}

/** The path the app should show for a link, so a refresh keeps the same screen. */
export function deepLinkToQuery(link: AppDeepLink): string {
  switch (link.kind) {
    case 'chat':
      return `?chat=${link.chatId}`;
    case 'notice':
      return `?notice=${link.noticeId}`;
    case 'post':
      return `?post=${link.postId}`;
    default:
      return '?notifications=1';
  }
}

/** Resolve a notification's stored link into a typed target. */
export function parseNotificationLink(link: string | null | undefined): AppDeepLink | null {
  if (!link) return null;
  const [path, hash = ''] = link.split('#');
  const queryStart = path.indexOf('?');
  const search = queryStart >= 0 ? path.slice(queryStart) : path;
  return parseDeepLink(search, hash);
}

/** Remove consumed shell routes without stripping auth, policy or unrelated URL state. */
export function withoutConsumedDeepLink(pathname: string, search: string, hash: string): string {
  const keys = ['post', 'notice', 'chat', 'notifications'];
  const params = new URLSearchParams(search);
  for (const key of keys) params.delete(key);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  const hasRoute = keys.some(key => fragment.has(key));
  if (hasRoute) for (const key of keys) fragment.delete(key);
  const qs = params.toString();
  const nextHash = hasRoute ? (fragment.toString() ? `#${fragment}` : '') : hash;
  return `${pathname}${qs ? `?${qs}` : ''}${nextHash}`;
}
