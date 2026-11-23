// TEMPORARY verification for api/proof-cleanup.js on production. Deleted right
// after it reports once.
//
// Why it exists: the cron route has no dry-run mode and ignores query strings,
// so the only way to observe its config resolution without letting it delete
// anything is to run its own logic in-process:
//
//   1. It repeats the route's exact env selection and `invalidKeyDiag()` call,
//      and reports keyType / refMatch / whether the 503 guard fires. These are
//      project refs, which are already public in the browser bundle.
//   2. It then calls the REAL handler with `globalThis.fetch` replaced by a stub
//      that answers every Supabase RPC with `[]`. Both delete loops exit on their
//      first batch because no paths come back, so the handler reaches its own
//      `200 { deleted: 0 }` without ever constructing a storage request.
//
// No key, token or url value is returned: only names, types and project refs.
import handler from '../proof-cleanup.js';

// Verbatim from api/proof-cleanup.js — kept identical so the reading is the
// route's own, not a paraphrase.
function invalidKeyDiag(keyEnv, urlEnv, key, url) {
  let keyType = 'unknown';
  let keyRef = null;
  let urlRef = null;
  try {
    urlRef = /^([a-z0-9-]+)\.supabase\.co$/.exec(new URL(url).hostname)?.[1] ?? null;
  } catch { /* Not a project URL. */ }
  if (key.startsWith('sb_secret_')) keyType = 'sb_secret';
  else if (key.startsWith('sb_publishable_')) keyType = 'sb_publishable';
  else {
    const payload = /^[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+$/.exec(key)?.[1];
    if (payload) {
      try {
        const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
        if (claims && typeof claims === 'object' && !Array.isArray(claims)) {
          keyType = claims.role === 'service_role' ? 'jwt_service_role' : claims.role === 'anon' ? 'jwt_anon' : 'jwt_other';
          if (typeof claims.ref === 'string' && /^[a-z0-9-]{1,63}$/.test(claims.ref)) keyRef = claims.ref;
        }
      } catch { /* Malformed payload: leave the type unknown. */ }
    }
  }
  return { keyEnv, urlEnv, keyType, keyRef, urlRef, refMatch: keyRef === null ? null : keyRef === urlRef };
}

export default async function verifyCleanup(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end('POST only');
  }

  // Lines 59-62 of api/proof-cleanup.js, copied exactly.
  const urlEnv = process.env.VITE_SUPABASE_URL ? 'VITE_SUPABASE_URL' : 'SUPABASE_URL';
  const url = process.env[urlEnv];
  const keyEnv = process.env.GSU_SUPABASE_SECRET_KEY ? 'GSU_SUPABASE_SECRET_KEY' : 'SUPABASE_SERVICE_ROLE_KEY';
  const key = process.env[keyEnv] || '';

  const diag = invalidKeyDiag(keyEnv, urlEnv, key, url);
  const guardBlocks = diag.keyType.startsWith('jwt_') && diag.refMatch !== true;

  // Exercise the real handler with the network neutered: every RPC answers with
  // an empty set, so no path is ever queued for deletion.
  const seen = [];
  const priorFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    let path = String(input);
    try {
      path = new URL(path).pathname;
    } catch { /* keep as-is */ }
    seen.push(`${init.method || 'GET'} ${path}`);
    return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  let status = 0;
  let body = null;
  try {
    await handler(
      { method: 'GET', headers: { authorization: `Bearer ${process.env.CRON_SECRET || ''}` } },
      {
        headers: {},
        setHeader() {},
        status(code) {
          status = code;
          return this;
        },
        json(payload) {
          body = payload;
          return this;
        },
      }
    );
  } catch (error) {
    status = -1;
    body = { threw: String(error?.name || 'error') };
  } finally {
    globalThis.fetch = priorFetch;
  }

  const storageCalls = [...new Set(seen)].filter((call) => call.includes('/storage/v1/'));

  res.setHeader('Content-Type', 'application/json');
  res.statusCode = 200;
  res.end(
    JSON.stringify(
      {
        config: { ...diag, keyPresent: key.length > 0, guardBlocks },
        wouldReturn: guardBlocks ? 503 : 'passes guard',
        handler: { status, body },
        networkCalls: [...new Set(seen)],
        storageCalls,
        deletesAttempted: storageCalls.length,
      },
      null,
      2
    )
  );
}
