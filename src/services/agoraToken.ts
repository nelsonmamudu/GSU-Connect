import { supabase } from '../lib/supabase';

export const AGORA_TOKEN_TTL_SECONDS = 7200;

/** Public Agora App ID baked at build time (repo variable VITE_AGORA_APP_ID). */
export const AGORA_APP_ID = String(import.meta.env.VITE_AGORA_APP_ID || '').trim();

export type AgoraRole = 'publisher' | 'subscriber';

export interface AgoraTokenResponse {
  appId: string;
  channel: string;
  uid: number;
  role: AgoraRole;
  token: string;
  expiresIn: number;
}

const CHANNEL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `call_<uuid without dashes>`: the convention the token endpoint checks. */
export function agoraChannelFor(kind: 'call' | 'live', id: string): string {
  const compact = String(id || '').trim().toLowerCase().replace(/-/g, '');
  if (!CHANNEL_ID.test(String(id || '').trim())) {
    throw new Error('Invalid call or room id.');
  }
  return `${kind}_${compact}`;
}

export function isAgoraChannel(channel: string): boolean {
  return /^(call|live)_[0-9a-f]{32}$/i.test(String(channel || ''));
}

export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/** Asks the Pages Function for a short-lived token for this signed-in user. */
export async function fetchAgoraToken(channel: string, role: AgoraRole): Promise<AgoraTokenResponse> {
  if (!isAgoraChannel(channel)) throw new Error('Invalid call channel.');
  if (isOffline()) throw new Error('You appear to be offline. Check your connection and try again.');

  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error('Sign in to join calls.');

  let response: Response;
  try {
    response = await fetch('/api/agora/token', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ channel, role }),
    });
  } catch {
    throw new Error('Could not reach the call service. Check your connection and try again.');
  }

  const payload = (await response.json().catch(() => null)) as
    | (Partial<AgoraTokenResponse> & { error?: string })
    | null;
  if (!response.ok) {
    throw new Error(payload?.error || 'Could not get a call token. Try again.');
  }
  if (
    !payload ||
    typeof payload.token !== 'string' ||
    typeof payload.uid !== 'number' ||
    typeof payload.appId !== 'string'
  ) {
    throw new Error('The call service sent an unexpected reply.');
  }
  return payload as AgoraTokenResponse;
}

export type CallMedia = 'voice' | 'video';

export interface CallSignalMeta {
  v: 1;
  channel: string;
  video: boolean;
}

/** Metadata stored in `calls.offer` for signalling only (no SDP). */
export function encodeCallSignal(meta: CallSignalMeta): string {
  return JSON.stringify(meta);
}

export function decodeCallSignal(raw?: string | null): CallSignalMeta | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CallSignalMeta> & { media?: string };
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.v !== 1) return null;
    if (typeof parsed.channel !== 'string' || !isAgoraChannel(parsed.channel)) return null;
    return { v: 1, channel: parsed.channel, video: parsed.video === true };
  } catch {
    return null;
  }
}
