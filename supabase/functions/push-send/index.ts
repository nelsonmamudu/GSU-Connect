// Entry point for the push-send edge function.
//
// Secrets (Dashboard → Edge Functions → Secrets):
//   FIREBASE_SERVICE_ACCOUNT  the service-account JSON, as one string
//   PUSH_FUNCTION_TOKEN       a long random value; the same value goes in Vault as
//                             push_function_token, so only the database can call us
//   PUSH_FUNCTION_URL         optional; push_dispatch() reads its copy from Vault
import { handlePushSend, type DeviceRow, type NotificationRow, type ServiceAccount } from './handler.ts';

const url = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

const rest = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`rest_${response.status}`);
  return (await response.json()) as T;
};

Deno.serve(async (req) => {
  const raw = Deno.env.get('FIREBASE_SERVICE_ACCOUNT') ?? '';
  let account: ServiceAccount | null = null;
  try {
    account = raw ? (JSON.parse(raw) as ServiceAccount) : null;
  } catch {
    account = null;
  }

  return handlePushSend(req, {
    now: () => Date.now(),
    fetch,
    serviceAccount: () => account,
    functionToken: () => Deno.env.get('PUSH_FUNCTION_TOKEN') ?? null,
    loadNotifications: (ids) =>
      rest<NotificationRow[]>(
        `notifications?id=in.(${ids.join(',')})&select=id,user_id,kind,title,body,link`
      ),
    loadDevices: (userIds) =>
      rest<DeviceRow[]>(
        `push_devices?user_id=in.(${userIds.join(',')})&enabled=is.true&select=token,user_id`
      ),
    disableDevices: async (tokens) => {
      await rest(`push_devices?token=in.(${tokens.join(',')})`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ enabled: false }),
      });
    },
    markPushed: async (ids) => {
      if (ids.length === 0) return;
      await rest(`notifications?id=in.(${ids.join(',')})`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ pushed_at: new Date().toISOString() }),
      });
    },
  });
});
