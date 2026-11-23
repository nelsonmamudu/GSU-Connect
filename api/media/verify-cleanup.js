// TEMPORARY read-only verification for api/proof-cleanup.js. Deleted right after.
//
// The cron route has no dry-run mode and ignores query strings, and its only
// observable output on success is a real deletion. So this route deliberately
// does NOT import or invoke the handler: it contains no Supabase client, no
// fetch, and no delete call at all. It re-runs the route's exact env selection
// and the exact `invalidKeyDiag()` logic, then reports whether the 503 guard
// would fire. With the guard satisfied the handler simply proceeds; reaching
// that point is what "200" means, without any risk of removing an object.
//
// Response carries project refs (already public in the browser bundle) and
// booleans only. No key, secret or URL value is returned.
const ONCE = 'x7b1f4c2e-9d38-4a6b-8f51-c05e2d7a4b93';

// Verbatim from api/proof-cleanup.js.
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
  if (req.method !== 'POST' || req.headers?.['x-once'] !== ONCE) {
    res.statusCode = 404;
    return res.end('Not found');
  }

  // Lines 59-62 of api/proof-cleanup.js, copied exactly.
  const urlEnv = process.env.VITE_SUPABASE_URL ? 'VITE_SUPABASE_URL' : 'SUPABASE_URL';
  const url = process.env[urlEnv];
  const keyEnv = process.env.GSU_SUPABASE_SECRET_KEY ? 'GSU_SUPABASE_SECRET_KEY' : 'SUPABASE_SERVICE_ROLE_KEY';
  const key = process.env[keyEnv] || '';

  const diag = invalidKeyDiag(keyEnv, urlEnv, key, url);
  // The route's guard, verbatim (api/proof-cleanup.js:66).
  const guardBlocks = diag.keyType.startsWith('jwt_') && diag.refMatch !== true;

  res.setHeader('Content-Type', 'application/json');
  res.statusCode = 200;
  res.end(
    JSON.stringify(
      {
        resolvedFrom: { url: urlEnv, key: keyEnv },
        keyPresent: key.length > 0,
        keyType: diag.keyType,
        keyRef: diag.keyRef,
        urlRef: diag.urlRef,
        refMatch: diag.refMatch,
        configMismatchGuard: guardBlocks ? 'fires -> 503' : 'passes -> 200 path',
        verdict: guardBlocks ? 503 : 200,
        note: 'Handler not invoked: no fetch, no Supabase client, no delete.',
      },
      null,
      2
    )
  );
}
