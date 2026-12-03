// CORS policy for the Vercel API routes: exact origins only, and the installed
// app's own WebView origin must be allowed or uploads cannot leave the phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { allowedOrigins, applyCors, resolveOrigin } from '../api/_lib/cors.js';

const req = (origin, method = 'POST') => ({ method, headers: origin ? { origin } : {} });

function mockRes() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    end() { return this; },
  };
}

test('the website and the app WebView origins are allowed', () => {
  for (const origin of ['https://gsuconnect.com', 'https://www.gsuconnect.com', 'https://localhost', 'capacitor://localhost']) {
    assert.equal(resolveOrigin(req(origin), {}), origin);
  }
});

test('an unknown website is not allowed, and no wildcard is ever issued', () => {
  const res = mockRes();
  const { origin } = applyCors(req('https://evil.example'), res);
  assert.equal(origin, null);
  assert.equal(res.headers['Access-Control-Allow-Origin'], undefined);
  assert.equal(allowedOrigins({}).has('*'), false);
});

test('extra https origins come from ALLOWED_APP_ORIGINS and http entries are ignored', () => {
  const env = { ALLOWED_APP_ORIGINS: 'https://staging.example, http://plain.example, https://staging.example/path' };
  assert.equal(resolveOrigin(req('https://staging.example'), env), 'https://staging.example');
  assert.equal(resolveOrigin(req('http://plain.example'), env), null);
});

test('loopback browser origins are allowed in development only', () => {
  assert.equal(resolveOrigin(req('http://localhost:3000'), {}), 'http://localhost:3000');
  assert.equal(resolveOrigin(req('http://localhost:3000'), { VERCEL_ENV: 'production' }), null);
  assert.equal(resolveOrigin(req('https://localhost'), { VERCEL_ENV: 'production' }), 'https://localhost');
});

test('a preflight is answered with the allowed origin and the offered method', () => {
  const res = mockRes();
  const { preflight } = applyCors(req('https://localhost', 'OPTIONS'), res, { methods: 'POST, OPTIONS' });
  assert.equal(preflight, true);
  assert.equal(res.headers['Access-Control-Allow-Origin'], 'https://localhost');
  assert.equal(res.headers['Access-Control-Allow-Methods'], 'POST, OPTIONS');
  assert.equal(res.headers.Vary, 'Origin');
});
