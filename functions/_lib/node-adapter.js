// Cloudflare Pages adapter for the Node-style API handlers in api/.
//
// The handlers under api/ were written for Vercel's Node functions: they take
// (req, res), read req.method, req.headers (plain object) and req.body (Buffer),
// and answer with res.setHeader / res.statusCode / res.end / .json. This file
// turns a Pages Function context into that shape and back into a Response, so
// the same handler code (and its tests) run on Cloudflare without a rewrite.
import { Buffer } from 'node:buffer';

/** Copy string bindings/secrets onto process.env for the Node-style handlers. */
export function exposeEnv(env) {
  if (!env) return;
  for (const key of Object.keys(env)) {
    const value = env[key];
    if (typeof value !== 'string') continue;
    try {
      if (process.env[key] === undefined) process.env[key] = value;
    } catch {
      // process.env can be read-only on some runtimes; bindings were already
      // populated there by the nodejs_compat_populate_process_env flag.
    }
  }
}

function headersToObject(headers) {
  const out = {};
  for (const [key, value] of headers) out[key.toLowerCase()] = value;
  return out;
}

export async function runNodeHandler(handler, context) {
  exposeEnv(context.env);

  const { request } = context;
  const headers = headersToObject(request.headers);
  let body;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const buf = await request.arrayBuffer();
    if (buf.byteLength > 0) body = Buffer.from(buf);
  }
  const req = { method: request.method, url: request.url, headers, body };

  const outHeaders = new Map();
  let ended = false;
  let payload = null;

  const res = {
    statusCode: 200,
    setHeader(name, value) {
      outHeaders.set(String(name).toLowerCase(), value);
      return res;
    },
    getHeader(name) {
      return outHeaders.get(String(name).toLowerCase());
    },
    removeHeader(name) {
      outHeaders.delete(String(name).toLowerCase());
      return res;
    },
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(value) {
      if (!outHeaders.has('content-type')) {
        outHeaders.set('content-type', 'application/json; charset=utf-8');
      }
      return finish(JSON.stringify(value));
    },
    send(value) {
      return finish(value == null ? '' : String(value));
    },
    end(value) {
      return finish(value == null ? '' : value);
    },
  };

  function finish(value) {
    if (ended) return res;
    ended = true;
    payload = value;
    return res;
  }

  try {
    await handler(req, res);
  } catch (error) {
    console.error(
      JSON.stringify({
        stage: 'adapter',
        code: typeof error?.name === 'string' ? error.name : 'unknown',
      })
    );
    if (!ended) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      finish(JSON.stringify({ error: 'Server error' }));
    }
  }

  const responseHeaders = new Headers();
  for (const [key, value] of outHeaders) responseHeaders.set(key, String(value));
  const status = ended ? res.statusCode || 200 : 204;
  return new Response(ended ? payload : null, { status, headers: responseHeaders });
}
