// POST /api/media/verify — real size/type validation, ownership and retry tests.
//
// Supabase Auth is stubbed and B2 is an in-memory fake that understands the
// signed HEAD/GET/copy/DELETE requests the verify route issues. The tests never
// touch real storage.
import test from 'node:test';
import assert from 'node:assert/strict';
import presignHandler from '../api/media/presign.js';
import verifyHandler from '../api/media/verify.js';
import { BUCKET_LIMITS } from '../api/_lib/mediaPolicy.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n');
const TEXT = Buffer.from('this is only text pretending to be a png');

function header(init, name) {
  const headers = init.headers || {};
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (String(key).toLowerCase() === wanted) return value;
  }
  return null;
}

class FakeB2 {
  constructor() {
    this.objects = new Map();
    this.ops = [];
    this.failNextDelete = false;
    // Set to a function returning a Response to misbehave on ranged GETs.
    this.rangeResponse = null;
    // Runs just before a copy reads its source, to model a concurrent PUT.
    this.beforeCopy = null;
    // B2 answers 403 here instead when the key lacks listBuckets.
    this.missingStatus = 404;
  }

  put(key, bytes, contentType = 'application/octet-stream', reportedSize = bytes.length) {
    this.objects.set(key, {
      bytes: Buffer.from(bytes),
      contentType,
      reportedSize,
    });
  }

  keyFromUrl(url) {
    const pathname = new URL(url).pathname;
    const prefix = '/gsu-connect-media/';
    if (!pathname.startsWith(prefix)) return null;
    return decodeURIComponent(pathname.slice(prefix.length));
  }

  keyFromCopySource(source) {
    const clean = String(source).replace(/^\/+/, '');
    const prefix = 'gsu-connect-media/';
    if (!clean.startsWith(prefix)) return null;
    return decodeURIComponent(clean.slice(prefix.length));
  }

  async handle(url, init = {}) {
    const method = String(init.method || 'GET').toUpperCase();
    const key = this.keyFromUrl(url);
    if (key === null) return null;

    if (method === 'HEAD') {
      const object = this.objects.get(key);
      if (!object) return new Response(null, { status: this.missingStatus });
      return new Response(null, {
        status: 200,
        headers: {
          'Content-Type': object.contentType,
          'Content-Length': String(object.reportedSize ?? object.bytes.length),
          ...(object.encoding ? { 'Content-Encoding': object.encoding } : {}),
        },
      });
    }

    if (method === 'GET') {
      const object = this.objects.get(key);
      if (!object) return new Response(null, { status: 404 });
      const range = header(init, 'range');
      if (range && this.rangeResponse) return this.rangeResponse(object, key);
      let bytes = object.bytes;
      if (range) {
        const match = /bytes=(\d+)-(\d+)/.exec(String(range));
        if (match) {
          const start = Number(match[1]);
          const end = Math.min(Number(match[2]), object.bytes.length - 1);
          bytes = object.bytes.subarray(start, end + 1);
        }
      }
      return new Response(bytes, {
        status: range ? 206 : 200,
        headers: { 'Content-Type': object.contentType },
      });
    }

    if (method === 'PUT') {
      const copySource = header(init, 'x-amz-copy-source');
      if (copySource) {
        const sourceKey = this.keyFromCopySource(copySource);
        this.beforeCopy?.(sourceKey);
        const source = sourceKey ? this.objects.get(sourceKey) : null;
        if (!source) return new Response('', { status: 404 });
        const contentType = header(init, 'content-type') || 'application/octet-stream';
        this.ops.push({ type: 'copy', source: sourceKey, destination: key, contentType });
        this.objects.set(key, {
          bytes: source.bytes,
          reportedSize: source.reportedSize,
          contentType,
        });
        return new Response('<CopyObjectResult/>', { status: 200 });
      }
      return new Response('', { status: 400 });
    }

    if (method === 'DELETE') {
      this.ops.push({ type: 'delete', key });
      if (this.failNextDelete) {
        this.failNextDelete = false;
        return new Response('', { status: 500 });
      }
      this.objects.delete(key);
      return new Response(null, { status: 204 });
    }

    return new Response('', { status: 405 });
  }
}

function mockRes() {
  return {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    end(text) { this.body = text ? JSON.parse(text) : null; return this; },
  };
}

function configure() {
  process.env.VITE_SUPABASE_URL = 'https://browser.supabase.test';
  process.env.VITE_SUPABASE_ANON_KEY = 'browser-anon';
  process.env.B2_WRITE_ACCESS_KEY_ID = 'fixture-key-id';
  process.env.B2_WRITE_SECRET_ACCESS_KEY = 'fixture-application-key';
  process.env.B2_ENDPOINT = 'https://s3.us-west-004.backblazeb2.com';
  process.env.B2_REGION = 'us-west-004';
  process.env.B2_BUCKET_NAME = 'gsu-connect-media';
  process.env.MEDIA_PUBLIC_BASE_URL = 'https://media.gsuconnect.com/';
  delete process.env.VERCEL_ENV;
}

function stubFetch(b2, state = {}) {
  const userByToken = state.userByToken || {
    'owner-token': 'user-1',
    'other-token': 'user-2',
  };
  const prior = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.includes('/auth/v1/user')) {
      const authorization = header(init, 'authorization') || '';
      const token = authorization.replace(/^Bearer\s+/i, '').trim();
      const id = userByToken[token];
      if (!id) return Response.json({ message: 'invalid token' }, { status: 401 });
      return Response.json({ id, aud: 'authenticated' });
    }
    if (url.includes('/rest/v1/rpc/is_approved')) {
      return Response.json(state.approved !== false);
    }
    if (url.includes('backblazeb2.com')) {
      const response = await b2.handle(url, init);
      if (response) return response;
    }
    throw new Error(`Unexpected request: ${url}`);
  };
  return { restore: () => { globalThis.fetch = prior; } };
}

function tokenPayload(token) {
  return JSON.parse(Buffer.from(String(token).split('.')[0], 'base64url').toString('utf8'));
}

async function presign(body, token = 'owner-token') {
  const res = mockRes();
  await presignHandler(
    { method: 'POST', headers: { authorization: `Bearer ${token}` }, body },
    res
  );
  return res;
}

async function verify(body, token = 'owner-token') {
  const res = mockRes();
  await verifyHandler(
    { method: 'POST', headers: { authorization: `Bearer ${token}` }, body },
    res
  );
  return res;
}

test('accepts a valid signature, promotes the object and cleans up quarantine', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const signed = await presign({
      filename: 'me.png',
      contentType: 'image/png',
      bucket: 'avatars',
      size: PNG.length,
    });
    assert.equal(signed.statusCode, 200);
    const { quarantineKey, uploadToken } = signed.body;
    const payload = tokenPayload(uploadToken);
    b2.put(quarantineKey, PNG, 'image/png');

    const res = await verify({ uploadToken });
    assert.equal(res.statusCode, 200);
    const expectedKey = `${payload.fkey}.png`;
    assert.equal(res.body.key, expectedKey);
    assert.equal(res.body.publicUrl, `https://media.gsuconnect.com/${expectedKey}`);
    assert.equal(res.body.contentType, 'image/png');
    assert.equal(res.body.size, PNG.length);

    const final = b2.objects.get(expectedKey);
    assert.ok(final, 'final object exists');
    assert.equal(final.contentType, 'image/png', 'copy sets Content-Type from the detected type');
    assert.equal(b2.objects.has(quarantineKey), false, 'quarantine object deleted');
    assert.ok(b2.ops.some((op) => op.type === 'copy' && op.source === quarantineKey && op.destination === expectedKey));
    assert.ok(b2.ops.some((op) => op.type === 'delete' && op.key === quarantineKey));
  } finally {
    stub.restore();
  }
});

test('rejects a token whose signature does not match', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const signed = await presign({
      filename: 'me.png',
      contentType: 'image/png',
      bucket: 'avatars',
      size: PNG.length,
    });
    b2.put(signed.body.quarantineKey, PNG, 'image/png');
    // Change the first signature character: the last one carries padding bits,
    // so swapping it can decode to the same bytes.
    const [claims, signature] = signed.body.uploadToken.split('.');
    const tampered = `${claims}.${signature.startsWith('A') ? 'B' : 'A'}${signature.slice(1)}`;
    const res = await verify({ uploadToken: tampered });
    assert.equal(res.statusCode, 400);
    assert.equal(b2.ops.length, 0, 'no storage operation runs for a bad signature');
    assert.ok(b2.objects.has(signed.body.quarantineKey));
  } finally {
    stub.restore();
  }
});

test('rejects a detected type that is not allowed for the bucket and cleans up quarantine', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const signed = await presign({
      filename: 'me.png',
      contentType: 'image/png',
      bucket: 'avatars',
      size: TEXT.length,
    });
    const { quarantineKey, uploadToken } = signed.body;
    b2.put(quarantineKey, TEXT, 'image/png');

    const res = await verify({ uploadToken });
    assert.equal(res.statusCode, 415);
    assert.equal(b2.objects.has(quarantineKey), false, 'quarantine object deleted');
    assert.equal(b2.ops.filter((op) => op.type === 'copy').length, 0);
    assert.ok(b2.ops.some((op) => op.type === 'delete' && op.key === quarantineKey));
  } finally {
    stub.restore();
  }
});

test('rejects an object whose real size exceeds the bucket limit', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const signed = await presign({
      filename: 'me.png',
      contentType: 'image/png',
      bucket: 'avatars',
      size: 100,
    });
    const { quarantineKey, uploadToken } = signed.body;
    b2.put(quarantineKey, PNG, 'image/png', BUCKET_LIMITS.avatars + 1);

    const res = await verify({ uploadToken });
    assert.equal(res.statusCode, 413);
    assert.equal(b2.objects.has(quarantineKey), false, 'quarantine object deleted');
    assert.equal(b2.ops.filter((op) => op.type === 'copy').length, 0);
  } finally {
    stub.restore();
  }
});

test('rejects verification by another user', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const signed = await presign({
      filename: 'me.png',
      contentType: 'image/png',
      bucket: 'avatars',
      size: PNG.length,
    });
    const { quarantineKey, uploadToken } = signed.body;
    b2.put(quarantineKey, PNG, 'image/png');

    const res = await verify({ uploadToken }, 'other-token');
    assert.equal(res.statusCode, 403);
    assert.equal(b2.ops.length, 0, 'another user cannot touch the owner key');
    assert.ok(b2.objects.has(quarantineKey));
  } finally {
    stub.restore();
  }
});

test('rejects verify in every bucket once the account is no longer approved', async () => {
  for (const [bucket, contentType, bytes] of [
    ['avatars', 'image/png', PNG],
    ['resources', 'application/pdf', PDF],
  ]) {
    configure();
    const b2 = new FakeB2();
    const state = { approved: true };
    const stub = stubFetch(b2, state);
    try {
      const signed = await presign({ filename: 'file', contentType, bucket, size: bytes.length });
      const { quarantineKey, uploadToken } = signed.body;
      b2.put(quarantineKey, bytes, contentType);
      state.approved = false;

      const res = await verify({ uploadToken });
      assert.equal(res.statusCode, 403, bucket);
      assert.equal(b2.ops.length, 0, bucket);
    } finally {
      stub.restore();
    }
  }
});

test('a retry after a completed verify succeeds without a quarantine object', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const signed = await presign({
      filename: 'me.png',
      contentType: 'image/png',
      bucket: 'avatars',
      size: PNG.length,
    });
    const { quarantineKey, uploadToken } = signed.body;
    b2.put(quarantineKey, PNG, 'image/png');

    const first = await verify({ uploadToken });
    assert.equal(first.statusCode, 200);
    assert.equal(b2.objects.has(quarantineKey), false);

    const second = await verify({ uploadToken });
    assert.equal(second.statusCode, 200, 'quarantine is gone, final object exists');
    assert.equal(second.body.key, first.body.key);
    assert.equal(second.body.publicUrl, first.body.publicUrl);
    assert.equal(second.body.contentType, 'image/png');
  } finally {
    stub.restore();
  }
});

test('a retry after a failed cleanup succeeds and leaves no quarantine object', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const signed = await presign({
      filename: 'me.pdf',
      contentType: 'application/pdf',
      bucket: 'resources',
      size: PDF.length,
    });
    const { quarantineKey, uploadToken } = signed.body;
    b2.put(quarantineKey, PDF, 'application/pdf');
    b2.failNextDelete = true;

    const first = await verify({ uploadToken });
    assert.equal(first.statusCode, 502, 'delete failure surfaces as a retryable server error');
    assert.ok(b2.objects.has(quarantineKey), 'quarantine remains after failed delete');

    const second = await verify({ uploadToken });
    assert.equal(second.statusCode, 200);
    assert.match(second.body.key, /^resources\/user-1\/[0-9a-f-]{36}\.pdf$/);
    assert.equal(b2.objects.has(quarantineKey), false);
    assert.ok(b2.objects.has(second.body.key));
  } finally {
    stub.restore();
  }
});

async function uploadPdf(b2) {
  const signed = await presign({
    filename: 'notes.pdf',
    contentType: 'application/pdf',
    bucket: 'resources',
    size: PDF.length,
  });
  b2.put(signed.body.quarantineKey, PDF, 'application/pdf');
  return signed.body;
}

test('refuses to read a whole object when the range is ignored', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const { uploadToken } = await uploadPdf(b2);
    b2.rangeResponse = (object) => new Response(object.bytes, { status: 200 });
    const res = await verify({ uploadToken });
    assert.equal(res.statusCode, 502);
    assert.equal(b2.ops.filter((op) => op.type === 'copy').length, 0);
  } finally {
    stub.restore();
  }
});

test('stops reading the ranged response at the prefix size', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const { uploadToken } = await uploadPdf(b2);
    let pulled = 0;
    let cancelled = 0;
    b2.rangeResponse = () => {
      let first = true;
      const endless = new ReadableStream({
        pull(controller) {
          const chunk = new Uint8Array(1024).fill(0x20);
          if (first) chunk.set(PDF);
          first = false;
          pulled += chunk.length;
          controller.enqueue(chunk);
          // Far past the cap: end here so a regression fails instead of hanging.
          if (pulled >= 1024 * 1024) controller.close();
        },
        cancel() { cancelled += 1; },
      });
      return new Response(endless, { status: 206 });
    };
    const res = await verify({ uploadToken });
    assert.equal(res.statusCode, 200);
    assert.ok(cancelled >= 1, 'the rest of the body is cancelled');
    assert.ok(pulled <= 16 * 1024, `read ${pulled} bytes`);
  } finally {
    stub.restore();
  }
});

const HTML = Buffer.from('<!doctype html><script>alert(1)</script>');

async function uploadPng(b2, bucket = 'avatars') {
  const signed = await presign({
    filename: 'me.png',
    contentType: 'image/png',
    bucket,
    size: PNG.length,
  });
  b2.put(signed.body.quarantineKey, PNG, 'image/png');
  return { ...signed.body, fkey: tokenPayload(signed.body.uploadToken).fkey };
}

test('checks the promoted object, so a swap between check and copy is not published', async () => {
  for (const [label, swap, status] of [
    ['wrong type', (b2, key) => b2.put(key, HTML, 'image/png'), 415],
    ['oversize', (b2, key) => b2.put(key, PNG, 'image/png', BUCKET_LIMITS.avatars + 1), 413],
  ]) {
    configure();
    const b2 = new FakeB2();
    const stub = stubFetch(b2);
    try {
      const { uploadToken } = await uploadPng(b2);
      b2.beforeCopy = (source) => swap(b2, source);
      const res = await verify({ uploadToken });
      assert.equal(res.statusCode, status, label);
      assert.equal(res.body.publicUrl, undefined, label);
      assert.deepEqual([...b2.objects.keys()], [], `${label}: nothing left behind`);
    } finally {
      stub.restore();
    }
  }
});

test('rejects a stored Content-Encoding, which fetch would decode before the check', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const { uploadToken, quarantineKey } = await uploadPng(b2);
    // The fake returns what fetch hands the server after decoding: a clean PNG.
    b2.objects.get(quarantineKey).encoding = 'gzip';
    const res = await verify({ uploadToken });
    assert.equal(res.statusCode, 415);
    assert.equal(b2.ops.filter((op) => op.type === 'copy').length, 0);
    assert.equal(b2.objects.has(quarantineKey), false);
  } finally {
    stub.restore();
  }
});

test('a second verify cannot replace an object that was already published', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const { uploadToken, quarantineKey } = await uploadPng(b2);
    const first = await verify({ uploadToken });
    assert.equal(first.statusCode, 200);

    // The presigned URL is still valid: put a different, well-formed PNG.
    const replacement = Buffer.concat([PNG, Buffer.from([1, 2, 3])]);
    b2.put(quarantineKey, replacement, 'image/png');
    const second = await verify({ uploadToken });
    assert.equal(second.statusCode, 200);
    assert.equal(second.body.key, first.body.key);
    assert.deepEqual(b2.objects.get(first.body.key).bytes, PNG, 'published bytes are unchanged');
    assert.equal(b2.objects.has(quarantineKey), false);
  } finally {
    stub.restore();
  }
});

test('a failed check of the promoted object does not leave it public', async () => {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const { uploadToken, quarantineKey, fkey } = await uploadPng(b2);
    b2.rangeResponse = (object, key) => (key.startsWith('quarantine/')
      ? new Response(object.bytes, { status: 206 })
      : new Response('', { status: 500 }));
    const first = await verify({ uploadToken });
    assert.equal(first.statusCode, 502);
    assert.equal(b2.objects.has(`${fkey}.png`), false, 'unchecked object removed');
    assert.ok(b2.objects.has(quarantineKey), 'kept for the retry');

    b2.rangeResponse = null;
    const second = await verify({ uploadToken });
    assert.equal(second.statusCode, 200);
  } finally {
    stub.restore();
  }
});

test('works with a key that gets 403 for missing objects (no listBuckets)', async () => {
  configure();
  const b2 = new FakeB2();
  b2.missingStatus = 403;
  const stub = stubFetch(b2);
  const log = console.error;
  console.error = () => {};
  try {
    const { uploadToken } = await uploadPng(b2);
    const first = await verify({ uploadToken });
    assert.equal(first.statusCode, 200);
    const retry = await verify({ uploadToken });
    assert.equal(retry.statusCode, 200);
    assert.equal(retry.body.key, first.body.key);
  } finally {
    console.error = log;
    stub.restore();
  }
});

const ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04, 20, 0, 6, 0, 8, 0]);
const OLE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

async function promote(bytes, contentType) {
  configure();
  const b2 = new FakeB2();
  const stub = stubFetch(b2);
  try {
    const signed = await presign({ filename: 'file', contentType, bucket: 'resources', size: bytes.length });
    b2.put(signed.body.quarantineKey, bytes, contentType);
    return await verify({ uploadToken: signed.body.uploadToken });
  } finally {
    stub.restore();
  }
}

test('keeps Office documents as Office documents', async () => {
  for (const [bytes, type, extension] of [
    [ZIP, DOCX, 'docx'],
    [ZIP, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx'],
    [ZIP, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'pptx'],
    [ZIP, 'application/zip', 'zip'],
    [ZIP, 'application/x-zip-compressed', 'zip'],
    [OLE, 'application/vnd.ms-excel', 'xls'],
    [OLE, 'application/vnd.ms-powerpoint', 'ppt'],
    [OLE, 'application/msword', 'doc'],
    // The declared type never overrides what the bytes are.
    [PDF, DOCX, 'pdf'],
  ]) {
    const res = await promote(bytes, type);
    assert.equal(res.statusCode, 200, type);
    assert.match(res.body.key, new RegExp(`\\.${extension}$`), type);
  }
});

test('accepts UTF-8 text whose character straddles the 4 KB read, not a truncated file', async () => {
  // 'é' is two bytes; the first 4096 end between them.
  const split = Buffer.from(`${'a'.repeat(4095)}é and more`);
  const ok = await promote(split, 'text/plain');
  assert.equal(ok.statusCode, 200);
  assert.equal(ok.body.contentType, 'text/plain');

  const truncated = Buffer.from('notes: \u00e9').subarray(0, -1);
  const bad = await promote(truncated, 'text/plain');
  assert.equal(bad.statusCode, 415);
});
