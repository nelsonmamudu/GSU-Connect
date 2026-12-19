// Client crash reports.
//
//   POST /api/crash
//   body: { message, stack?, route?, release?, kind?, userAgent? }
//   204: always, whatever happened upstream
//
// Why in-house instead of an error service: the app promises students that their
// data is not passed to third parties, and the release must not spend 30 KB of
// its 200 KB first-load budget on an SDK. A crash report is a short, fixed shape
// with no free text from the user, no identifiers and no message contents, so it
// can live in our own database and be read by the founders only.
//
// Everything is best-effort: this route answers 204 even when the write fails,
// because a crash reporter must never become a second crash.
import { applyCors } from './_lib/cors.js';

const MAX_BODY_BYTES = 8 * 1024;
const MAX_MESSAGE = 300;
const MAX_ROUTE = 120;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;

// Per-instance throttle. Serverless instances are short-lived, so this is a
// speed bump against a looping client, not a security control.
const hits = new Map();

function throttled(key) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    hits.set(key, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX;
}

function text(value, limit) {
  return typeof value === 'string' ? value.slice(0, limit) : null;
}

/** Query strings can carry notice ids and invitation tokens: drop them. */
function cleanRoute(value) {
  const route = text(value, MAX_ROUTE);
  if (!route) return null;
  return route.split('?')[0].split('#')[0];
}

/** Reads the body whatever shape the runtime hands it in (object, string, Buffer). */
function readBody(req) {
  const raw = Buffer.isBuffer(req.body)
    ? req.body.toString('utf8')
    : typeof req.body === 'string'
      ? req.body
      : req.body
        ? JSON.stringify(req.body)
        : '';
  if (raw.length > MAX_BODY_BYTES) return null;
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return null;
  }
}

function postReport(url, key, payload) {
  return fetch(`${url}/rest/v1/client_errors`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(payload),
  });
}

export default async function handler(req, res) {
  const cors = applyCors(req, res, { methods: 'POST, OPTIONS' });
  if (cors.preflight) {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip =
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  if (throttled(ip)) return res.status(204).end();

  const body = readBody(req);
  if (!body) return res.status(204).end();
  const rawMessage = text(body.message, MAX_MESSAGE);
  if (!rawMessage) return res.status(204).end();
  const kind = ['error','rejection','render','push'].includes(body.kind) ? body.kind : 'error';
  const names = new Set(['Error','TypeError','RangeError','ReferenceError','SyntaxError','URIError','EvalError','Unknown error']);
  const gate = /^push:gate permission=(default|denied|granted) api=(\?|\d{1,2})$/.exec(rawMessage);
  const token = /^push:token reason=(timeout|registrationError|register) waited=15000ms$/.exec(rawMessage);
  const rpc = /^push:rpc code=(42501|23514|PGRST301|\?)(?:\s|$)/.exec(rawMessage);
  const family = /^push:(gate|token|rpc|downgrade|plugin|fcm)(?:\s|$)/.exec(rawMessage);
  const diagnostic = gate ? `push:gate permission=${gate[1]} api=${gate[2]}` : token ? `push:token reason=${token[1]} waited=15000ms` : rpc ? `push:rpc code=${rpc[1]}` : family ? `push:${family[1]}` : 'push:unknown';
  const message = kind === 'push' ? diagnostic : (names.has(rawMessage) ? rawMessage : 'Unknown error');

  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  // Two Supabase projects are configured on this deployment: the one the browser
  // app signs users into (`VITE_*`) and one the Vercel integration provisioned
  // server-side. A key from the wrong project answers 401, so the GSU-scoped key
  // is tried first and the generic names are fallbacks.
  const serviceKeys = [
    process.env.GSU_SUPABASE_SECRET_KEY,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
  ]
    .map((value) => (value || '').trim())
    .filter(Boolean);

  if (!supabaseUrl || serviceKeys.length === 0) {
    console.error(JSON.stringify({ stage: 'crash', reason: 'not_configured' }));
    return res.status(204).end();
  }

  const payload = {
    message,
    stack: null,
    route: ['/', '/feed', '/chats', '/settings', '/profile'].includes(cleanRoute(body.route)) ? cleanRoute(body.route) : '/',
    release: /^(?:dev|[a-f0-9]{7,40})$/i.test(body.release || '') ? body.release : 'unknown',
    kind,
    user_agent: null,
  };

  try {
    for (const key of serviceKeys) {
      const response = await postReport(supabaseUrl, key, payload);
      if (response.ok) return res.status(204).end();
      // 401/403 means this key belongs to another project: try the next one.
      if (response.status !== 401 && response.status !== 403) {
        console.error(JSON.stringify({ stage: 'crash', status: response.status }));
        return res.status(204).end();
      }
    }
    console.error(JSON.stringify({ stage: 'crash', reason: 'no_key_matched' }));
  } catch (error) {
    console.error(
      JSON.stringify({ stage: 'crash', code: typeof error?.name === 'string' ? error.name : 'unknown' })
    );
  }

  return res.status(204).end();
}
