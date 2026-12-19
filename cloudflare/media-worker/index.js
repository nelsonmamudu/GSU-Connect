// Cloudflare Worker — media.gsuconnect.com
//
// Serves objects from the PRIVATE Backblaze B2 bucket `gsu-connect-media` by
// signing each upstream request with a B2 application key that only has read
// access. Browsers never see B2 credentials and never talk to
// *.backblazeb2.com, so egress is billed (and cached) by Cloudflare rather than
// by B2, while the bucket itself stays Private.
//
// Adapted from Backblaze's Apache-2.0/MIT sample
// https://github.com/backblaze-b2-samples/cloudflare-b2 (index.js), with three
// project-specific changes:
//   1. A prefix guard that refuses `private/` and `id-cards/` keys. Those
//      objects are NOT in this bucket (verification evidence stays in private
//      Supabase Storage); the guard is a cheap backstop so a mistaken upload
//      here could never be served publicly.
//   2. Optional edge caching via the Cache API, so repeat views cost one B2
//      read instead of one per visitor.
//   3. An explicit allowlist header so a misconfigured deployment cannot leak
//      bucket internals (e.g. ETag-based version probing).
//
// Only GET and HEAD reach B2. Uploads never pass through this Worker: the
// browser PUTs directly to B2 with a short-lived presigned URL issued by
// POST /api/media/presign.
import { AwsClient } from 'aws4fetch';

const UNSIGNABLE_HEADERS = [
  // Set by Cloudflare, never by the client.
  'x-forwarded-proto',
  'x-real-ip',
  // Cloudflare rewrites accept-encoding in flight, which breaks the signature.
  'accept-encoding',
  // Conditional headers are not consistently forwarded upstream.
  'if-match',
  'if-modified-since',
  'if-none-match',
  'if-range',
  'if-unmodified-since',
];

const HTTPS_PROTOCOL = 'https:';
const HTTPS_PORT = '443';
const RANGE_RETRY_ATTEMPTS = 3;

/**
 * Key prefixes that must never be reachable through this host.
 *
 * Backstop only: private evidence lives in Supabase Storage, not in this bucket,
 * so these prefixes cannot appear in normal operation. If an object with one of
 * them were ever uploaded here by mistake, the public CDN must not serve it.
 */
const DENIED_PREFIXES = ['private/', 'id-cards/'];

function filterHeaders(headers, env) {
  return new Headers(
    Array.from(headers.entries()).filter(
      ([name]) =>
        !(
          UNSIGNABLE_HEADERS.includes(name)
          || name.startsWith('cf-')
          || (Array.isArray(env.ALLOWED_HEADERS) && !env.ALLOWED_HEADERS.includes(name))
        )
    )
  );
}

function createHeadResponse(response) {
  // Same header policy as the body path: no ETag (it fingerprints versions).
  const headers = new Headers(response.headers);
  headers.delete('ETag');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(null, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}

function isListBucketRequest(env, path) {
  const segments = path.split('/');
  return (env.BUCKET_NAME === '$path' && segments.length < 2) || (env.BUCKET_NAME !== '$path' && path.length === 0);
}

function isDenied(path) {
  const lower = path.toLowerCase();
  return DENIED_PREFIXES.some((prefix) => lower === prefix.slice(0, -1) || lower.startsWith(prefix));
}

function cacheTtlSeconds(env) {
  const ttl = Number.parseInt(env.CACHE_TTL_SECONDS ?? '', 10);
  return Number.isFinite(ttl) && ttl > 0 ? ttl : 0;
}

/** Cache only whole-file GETs of public keys; range and HEAD bypass the cache. */
function isCacheable(request, env, response) {
  return (
    request.method === 'GET'
    && !request.headers.has('range')
    && cacheTtlSeconds(env) > 0
    && [200, 301, 304].includes(response.status)
    && !response.headers.has('set-cookie')
  );
}

export default {
  async fetch(request, env, ctx) {
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, statusText: 'Method Not Allowed', headers: { Allow: 'GET, HEAD' } });
    }

    const url = new URL(request.url);
    url.protocol = HTTPS_PROTOCOL;
    url.port = HTTPS_PORT;

    const path = url.pathname.replace(/^\/+/, '').replace(/\/+$/, '');

    // The cache and the upstream must enforce the same guard, including keys
    // whose slash or prefix characters were percent-encoded in the request.
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(path);
    } catch {
      return new Response('Not found', { status: 404 });
    }
    if (isDenied(path) || isDenied(decodedPath)) {
      return new Response('Not found', { status: 404 });
    }

    if (isListBucketRequest(env, path) && String(env.ALLOW_LIST_BUCKET) !== 'true') {
      return new Response('Not found', { status: 404 });
    }

    // Edge cache lookup (public keys only, GET only).
    const cache = cacheTtlSeconds(env) > 0 && request.method === 'GET' && !request.headers.has('range')
      ? caches.default
      : null;
    const cacheKey = cache ? new Request(url.toString(), { method: 'GET' }) : null;
    if (cache && cacheKey) {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const cached = new Response(hit.body, hit);
        cached.headers.set('X-Content-Type-Options', 'nosniff');
        return cached;
      }
    }

    const rcloneDownload = String(env.RCLONE_DOWNLOAD) === 'true';

    switch (env.BUCKET_NAME) {
      case '$path':
        url.hostname = env.B2_ENDPOINT;
        break;
      case '$host':
        url.hostname = `${url.hostname.split('.')[0]}.${env.B2_ENDPOINT}`;
        break;
      default:
        // Virtual-hosted style: <bucket>.<endpoint>/<key>
        url.hostname = `${env.BUCKET_NAME}.${env.B2_ENDPOINT}`;
        break;
    }

    if (rcloneDownload) {
      url.pathname = env.BUCKET_NAME === '$path'
        ? path.replace(/^file\//, '')
        : path.replace(/^file\/[^/]+\//, '');
    }

    const headers = filterHeaders(request.headers, env);

    const client = new AwsClient({
      accessKeyId: env.B2_APPLICATION_KEY_ID,
      secretAccessKey: env.B2_APPLICATION_KEY,
      service: 's3',
      region: env.B2_REGION,
    });

    const requestMethod = request.method;

    // HEAD is signed as GET (Cloudflare rewrites HEAD to GET in flight and B2
    // then rejects the signature); the body is dropped before returning.
    const signedRequest = await client.sign(url.toString(), { method: 'GET', headers });

    let response;
    if (signedRequest.headers.has('range')) {
      let attempts = RANGE_RETRY_ATTEMPTS;
      do {
        const controller = new AbortController();
        response = await fetch(signedRequest.url, {
          method: signedRequest.method,
          headers: signedRequest.headers,
          signal: controller.signal,
        });
        if (response.headers.has('content-range')) {
          break;
        }
        if (response.ok) {
          attempts -= 1;
          console.error(`Range request for ${signedRequest.url} returned no content-range; retrying (${attempts} left)`);
          if (attempts > 0) controller.abort();
        } else {
          break;
        }
      } while (attempts > 0);
    } else {
      response = await fetch(signedRequest.url, {
        method: signedRequest.method,
        headers: signedRequest.headers,
      });
    }

    if (requestMethod === 'HEAD') return createHeadResponse(response);

    if (cache && cacheKey && isCacheable(request, env, response)) {
      const ttl = cacheTtlSeconds(env);
      // Build the stored copy first: B2's ETag leaks the object version, so it
      // is stripped before caching rather than only on the way out.
      const cacheable = new Response(response.body, response);
      cacheable.headers.delete('ETag');
      cacheable.headers.set('X-Content-Type-Options', 'nosniff');
      cacheable.headers.set('Cache-Control', `public, max-age=${ttl}`);
      ctx.waitUntil(cache.put(cacheKey, cacheable.clone()));
      cacheable.headers.set('X-GSU-Cache', 'MISS');
      return cacheable;
    }

    const passthrough = new Response(response.body, response);
    passthrough.headers.delete('ETag');
    passthrough.headers.set('X-Content-Type-Options', 'nosniff');
    return passthrough;
  },
};
