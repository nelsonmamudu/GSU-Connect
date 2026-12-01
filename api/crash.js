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
const MAX_STACK = 4000;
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

  // Vercel hands this route the body in more than one shape depending on the
  // runtime and content type: an object, a string, or a Buffer. Parse it here
  // rather than assume, which is the difference between recording a crash and
  // silently dropping every one of them.
  const raw = Buffer.isBuffer(req.body)
    ? req.body.toString('utf8')
    : typeof req.body === 'string'
      ? req.body
      : req.body
        ? JSON.stringify(req.body)
        : '';
  if (raw.length > MAX_BODY_BYTES) return res.status(204).end();

  let body = {};
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    body = req.body;
  } else if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') body = parsed;
    } catch {
      return res.status(204).end();
    }
  }
  const message = text(body.message, MAX_MESSAGE);
  if (!message) {
    if (req.headers['x-crash-diag'] === '1') {
      return res.status(200).json({ stage: 'body', keys: Object.keys(body) });
    }
    return res.status(204).end();
  }

  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  // TEMPORARY: lets the release check say which stage a report died at, without
  // exposing any secret. Removed once the live write is confirmed.
  const diag = req.headers['x-crash-diag'] === '1';
  if (!supabaseUrl || !serviceKey) {
    console.error(JSON.stringify({ stage: 'crash', reason: 'not_configured' }));
    if (diag) return res.status(200).json({ stage: 'env', url: Boolean(supabaseUrl), key: Boolean(serviceKey) });
    return res.status(204).end();
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/client_errors`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        message,
        stack: text(body.stack, MAX_STACK),
        route: cleanRoute(body.route),
        release: text(body.release, 64),
        kind: text(body.kind, 32),
        user_agent: text(body.userAgent || req.headers['user-agent'], 300),
      }),
    });
    if (!response.ok) {
      console.error(JSON.stringify({ stage: 'crash', status: response.status }));
      if (diag) return res.status(200).json({ stage: 'insert', status: response.status });
    }
    if (diag) return res.status(200).json({ stage: 'ok', status: response.status });
  } catch (error) {
    console.error(
      JSON.stringify({ stage: 'crash', code: typeof error?.name === 'string' ? error.name : 'unknown' })
    );
    if (diag) return res.status(200).json({ stage: 'fetch', code: String(error?.name || 'unknown') });
  }

  return res.status(204).end();
}
