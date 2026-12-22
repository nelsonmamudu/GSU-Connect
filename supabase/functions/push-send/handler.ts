// Sends the notifications push_dispatch() hands over, via FCM HTTP v1.
//
// Kept free of Deno globals so it can be tested with node: everything it touches
// arrives through `deps`. index.ts supplies the real database, fetch and secrets.
//
// The service account key never leaves the function's environment: the browser only
// ever holds a public Firebase web config and an FCM registration token.

export interface ServiceAccount {
  client_email: string;
  private_key: string;
  project_id: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
}

export interface DeviceRow {
  token: string;
  user_id: string;
}

/**
 * Which tokens may receive a push is decided in SQL, not here:
 * push_deliverable_devices() returns only enabled rows whose owner is approved,
 * not expired or deleted, and whose registering session still exists (legacy
 * rows with no session stay deliverable). Service role only.
 */
export function deliverableDevicesRequest(userIds: string[]): { path: string; init: RequestInit } {
  return {
    path: 'rpc/push_deliverable_devices',
    init: { method: 'POST', body: JSON.stringify({ p_user_ids: userIds }) },
  };
}

export interface PushDeps {
  now: () => number;
  fetch: typeof fetch;
  serviceAccount: () => ServiceAccount | null;
  functionToken: () => string | null;
  loadNotifications: (ids: string[]) => Promise<NotificationRow[]>;
  loadDevices: (userIds: string[]) => Promise<DeviceRow[]>;
  disableDevices: (tokens: string[]) => Promise<void>;
  prepareDevice: (notificationId: string, token: string) => Promise<void>;
  claimDevice: (notificationId: string, token: string) => Promise<string | null>;
  finishDevice: (notificationId: string, token: string, lease: string, state: 'delivered' | 'retryable_failure' | 'permanent_failure') => Promise<boolean>;
  markNoDevices: (notificationId: string) => Promise<void>;
}

const b64url = (input: string | Uint8Array): string => {
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const pemToBuffer = (pem: string): ArrayBuffer => {
  const body = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s+/g, '');
  const raw = atob(body);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
};

/** The OAuth assertion Google expects for the messaging scope. */
export async function signServiceAccountJwt(
  account: ServiceAccount,
  nowMs: number
): Promise<string> {
  const header = { alg: 'RS256', typ: 'JWT' };
  const issued = Math.floor(nowMs / 1000);
  const claims = {
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: issued,
    exp: issued + 3600,
  };

  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToBuffer(account.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned)
  );
  return `${unsigned}.${b64url(new Uint8Array(signature))}`;
}

/**
 * Notification bodies are always generic on the lock screen. Stored rows can
 * still hold old message or notice text; never forward `notification.body`.
 * Keep this map in step with the notification kinds in the app schema.
 */
export const GENERIC_PUSH_BODY: Record<string, string> = {
  chat: 'New message',
  notice: 'New notice',
  moderation: 'New moderation update',
  system: 'New notification',
  mention: 'New mention',
  class_reminder: 'Class reminder',
  study_streak: 'Study streak update',
};

export function genericPushBody(kind: string): string {
  return GENERIC_PUSH_BODY[kind] ?? 'New notification';
}

export function buildFcmPayload(notification: NotificationRow, token: string, origin: string) {
  const link = notification.link ? `${origin}/${notification.link.replace(/^\/+/, '')}` : undefined;
  return {
    message: {
      token,
      notification: {
        title: notification.title,
        body: genericPushBody(notification.kind),
      },
      // Keep data content-free too. Only routing metadata belongs here.
      data: {
        link: notification.link ?? '',
        kind: notification.kind,
        notification_id: notification.id,
      },
      ...(link ? { webpush: { fcm_options: { link } } } : {}),
      // The installed Android app has no service worker: Android draws the tray
      // notification from this block itself, and the tap carries `data.link` on
      // to the plugin. Without it an Android device gets data only, and shows
      // nothing at all.
      android: {
        priority: 'high',
        notification: {
          sound: 'default',
        },
      },
    },
  };
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/**
 * One request: { notification_ids: [...] }.
 * Returns counts so a failure is visible instead of silent.
 */
export async function handlePushSend(req: Request, deps: PushDeps): Promise<Response> {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  const expected = deps.functionToken();
  if (!expected) return json(503, { error: 'push_not_configured' });

  const auth = req.headers.get('authorization') ?? '';
  if (auth !== `Bearer ${expected}`) return json(401, { error: 'unauthorized' });

  const account = deps.serviceAccount();
  if (!account) return json(503, { error: 'missing_service_account' });

  let ids: string[] = [];
  try {
    const payload = (await req.json()) as { notification_ids?: unknown };
    if (Array.isArray(payload.notification_ids)) {
      ids = payload.notification_ids.filter((id): id is string => typeof id === 'string').slice(0, 500);
    }
  } catch {
    return json(400, { error: 'invalid_body' });
  }
  if (ids.length === 0) return json(200, { sent: 0, failed: 0, skipped: 0 });

  const notifications = await deps.loadNotifications(ids);
  if (notifications.length === 0) return json(200, { sent: 0, failed: 0, skipped: 0 });

  const userIds = [...new Set(notifications.map((n) => n.user_id))];
  const devices = await deps.loadDevices(userIds);
  const tokensByUser = new Map<string, string[]>();
  for (const device of devices) {
    const list = tokensByUser.get(device.user_id) ?? [];
    list.push(device.token);
    tokensByUser.set(device.user_id, list);
  }

  // Persist every known recipient before any external send; otherwise a crash
  // after the first success could make the remaining devices disappear.
  for (const notification of notifications) {
    const tokens = tokensByUser.get(notification.user_id) ?? [];
    if (tokens.length === 0) await deps.markNoDevices(notification.id);
    for (const token of tokens) await deps.prepareDevice(notification.id, token);
  }

  // One OAuth token for the whole batch.
  const assertion = await signServiceAccountJwt(account, deps.now());
  const tokenResponse = await deps.fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!tokenResponse.ok) return json(502, { error: 'oauth_failed', status: tokenResponse.status });
  const { access_token: accessToken } = (await tokenResponse.json()) as { access_token?: string };
  if (!accessToken) return json(502, { error: 'oauth_failed' });

  const endpoint = `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`;
  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const deadTokens: string[] = [];

  for (const notification of notifications) {
    const tokens = tokensByUser.get(notification.user_id) ?? [];
    if (tokens.length === 0) {
      skipped += 1;
      continue;
    }
    for (const token of tokens) {
      const lease = await deps.claimDevice(notification.id, token);
      if (!lease) continue;
      let state: 'delivered' | 'retryable_failure' | 'permanent_failure' = 'retryable_failure';
      try {
        const response = await deps.fetch(endpoint, {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(buildFcmPayload(notification, token, 'https://gsuconnect.com')),
          signal: AbortSignal.timeout(10_000),
        });
        if (response.ok) {
          const result = await response.json().catch(() => null) as { name?: unknown } | null;
          if (typeof result?.name === 'string' && result.name.length > 0) {
            state = 'delivered';
            sent += 1;
          } else {
            // A 200 without a message name is ambiguous, not proof of success.
            failed += 1;
          }
        } else {
          failed += 1;
          const text = await response.text().catch(() => '');
          if (response.status === 404 && /UNREGISTERED/i.test(text)) {
            state = 'permanent_failure';
            deadTokens.push(token);
          }
          // Every other failure is retryable. A duplicate is safer than a lost
          // notification; the SQL retry schedule gives up after five attempts.
        }
      } catch {
        // Network errors, timeouts and unreadable replies are ambiguous. Leave
        // the device retryable so the dispatcher sends it again.
        failed += 1;
      }
      await deps.finishDevice(notification.id, token, lease, state);
    }
  }

  if (deadTokens.length > 0) await deps.disableDevices([...new Set(deadTokens)]);

  return json(200, { sent, failed, skipped });
}
