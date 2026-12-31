// Agora RTC token endpoint.
//
//   POST /api/agora/token
//   Authorization: Bearer <supabase access token>
//   body: { channel: string, role: 'publisher' | 'subscriber' }
//   200:  { appId, channel, uid, role, token, expiresIn }
//
// The App Certificate is read here, server-side only. It is never returned,
// logged or sent to the browser. Tokens use the official agora-token package
// (AccessToken2) and live for at most two hours.
//
// Channels are named by the server's convention and never chosen by the caller:
//   call_<uuid without dashes>  one-to-one call, participants only
//   live_<uuid without dashes>  Live room; publisher is host or allowed speaker
//
// The caller's Supabase session is verified against the auth server, then the
// row is read through PostgREST with the caller's own token so RLS decides what
// that account may see.
import crypto from 'node:crypto';
import agoraToken from 'agora-token';
import { applyCors } from '../_lib/cors.js';
import { readBody, sendJson, verifySession } from '../_lib/session.js';

const { RtcTokenBuilder, RtcRole } = agoraToken;

const TOKEN_TTL_SECONDS = 7200;
const CHANNEL_PATTERN = /^(call|live)_([0-9a-f]{32})$/i;
const ROLES = new Set(['publisher', 'subscriber']);

function uuidFromCompact(compact) {
  const m = /^([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/i.exec(compact);
  return m ? `${m[1]}-${m[2]}-${m[3]}-${m[4]}-${m[5]}`.toLowerCase() : null;
}

/** A stable, non-zero 31-bit numeric uid for Agora. */
export function numericUidForUser(userId) {
  const digest = crypto.createHash('sha256').update(String(userId)).digest();
  const value = digest.readUInt32BE(0) & 0x7fffffff;
  return value === 0 ? 1 : value;
}

/** Parses and normalises the request body; null when invalid. */
export function parseTokenRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const channel = typeof body.channel === 'string' ? body.channel.trim() : '';
  const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';
  if (!ROLES.has(role)) return null;
  const match = CHANNEL_PATTERN.exec(channel);
  if (!match) return null;
  const roomId = uuidFromCompact(match[2]);
  if (!roomId) return null;
  return {
    channel: `${match[1].toLowerCase()}_${match[2].toLowerCase()}`,
    kind: match[1].toLowerCase(),
    resourceId: roomId,
    role,
  };
}

async function restGet(auth, token, path) {
  try {
    const response = await fetch(`${auth.supabaseUrl}/rest/v1/${path}`, {
      headers: {
        apikey: auth.anonKey,
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
    if (!response.ok) return { ok: false, status: response.status };
    const data = await response.json().catch(() => null);
    return { ok: true, data: Array.isArray(data) ? data : [] };
  } catch {
    return { ok: false, status: 0 };
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const cors = applyCors(req, res, { methods: 'POST, OPTIONS' });
  if (cors.preflight) {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const session = await verifySession(req);
  if (!session.ok) {
    return sendJson(res, session.status, { error: 'Sign in to join calls' });
  }

  const parsed = parseTokenRequest(readBody(req));
  if (!parsed) {
    return sendJson(res, 400, { error: 'Invalid channel or role' });
  }

  const appId = (process.env.AGORA_APP_ID || process.env.VITE_AGORA_APP_ID || '').trim();
  const appCertificate = (process.env.AGORA_APP_CERTIFICATE || '').trim();
  if (!appId || !appCertificate) {
    console.error(JSON.stringify({ stage: 'agora-token', reason: 'not_configured' }));
    return sendJson(res, 503, { error: 'Calls are not configured yet' });
  }

  const userId = session.userId;
  const uid = numericUidForUser(userId);

  if (parsed.kind === 'live') {
    const result = await restGet(
      session.auth,
      session.token,
      `live_rooms?id=eq.${parsed.resourceId}&select=id,host_id,speakers,status,ends_at`
    );
    if (!result.ok) {
      return sendJson(res, result.status === 401 ? 401 : 503, { error: 'Could not check this room' });
    }
    const room = result.data[0];
    if (!room) {
      return sendJson(res, 404, { error: 'Room not found' });
    }
    const endsAt = Date.parse(String(room.ends_at || ''));
    if (room.status !== 'live' || !Number.isFinite(endsAt) || endsAt <= Date.now()) {
      return sendJson(res, 409, { error: 'This room has ended' });
    }
    if (parsed.role === 'publisher') {
      const speakers = Array.isArray(room.speakers) ? room.speakers : [];
      const allowed = room.host_id === userId || speakers.includes(userId);
      if (!allowed) {
        return sendJson(res, 403, { error: 'Only the host and allowed speakers can speak' });
      }
    }
  } else {
    const result = await restGet(
      session.auth,
      session.token,
      `calls?id=eq.${parsed.resourceId}&select=id,caller_id,receiver_id,status`
    );
    if (!result.ok) {
      return sendJson(res, result.status === 401 ? 401 : 503, { error: 'Could not check this call' });
    }
    const call = result.data[0];
    if (!call || (call.caller_id !== userId && call.receiver_id !== userId)) {
      return sendJson(res, 403, { error: 'You are not part of this call' });
    }
    if (call.status !== 'ringing' && call.status !== 'accepted') {
      return sendJson(res, 409, { error: 'This call has ended' });
    }
  }

  try {
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      parsed.channel,
      uid,
      parsed.role === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER,
      TOKEN_TTL_SECONDS,
      TOKEN_TTL_SECONDS
    );
    return sendJson(res, 200, {
      appId,
      channel: parsed.channel,
      uid,
      role: parsed.role,
      token,
      expiresIn: TOKEN_TTL_SECONDS,
    });
  } catch (error) {
    // Report the failure stage only: never a certificate or token value.
    console.error(
      JSON.stringify({
        stage: 'agora-token',
        code: typeof error?.name === 'string' ? error.name : 'unknown',
      })
    );
    return sendJson(res, 500, { error: 'Could not create a call token' });
  }
}
