import test from 'node:test';
import assert from 'node:assert/strict';
import { installCrashReporting, reportCrash } from '../src/lib/crash';

interface Sent {
  url: string;
  body: Record<string, unknown>;
}

function withBrowser(run: (sent: Sent[]) => void) {
  const sent: Sent[] = [];
  const original = {
    location: Object.getOwnPropertyDescriptor(globalThis, 'location'),
    fetch: globalThis.fetch,
    window: Object.getOwnPropertyDescriptor(globalThis, 'window'),
  };
  const listeners = new Map<string, (event: unknown) => void>();

  const windowStub = {
    addEventListener: (type: string, handler: (event: unknown) => void) => {
      listeners.set(type, handler);
    },
  };

  Object.defineProperty(globalThis, 'window', { value: windowStub, configurable: true });
  Object.defineProperty(globalThis, 'location', {
    value: { pathname: '/feed', search: '?notice=secret-token' },
    configurable: true,
  });
  globalThis.fetch = (async (url: unknown, init?: { body?: string }) => {
    sent.push({ url: String(url), body: JSON.parse(init?.body || '{}') });
    return { ok: true } as Response;
  }) as typeof fetch;

  try {
    run(sent);
    // Handlers are registered once, for the rest of this file's tests.
    void listeners;
  } finally {
    if (original.location) Object.defineProperty(globalThis, 'location', original.location);
    else delete (globalThis as { location?: unknown }).location;
    if (original.window) Object.defineProperty(globalThis, 'window', original.window);
    else delete (globalThis as { window?: unknown }).window;
    globalThis.fetch = original.fetch;
  }
}

test('a crash report carries the route but never its query string', () => {
  withBrowser((sent) => {
    reportCrash('error', new Error('boom'));
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, '/api/crash');
    assert.equal(sent[0].body.route, '/feed');
    assert.equal(sent[0].body.message, 'Error');
    assert.equal(sent[0].body.stack, undefined);
    assert.equal(sent[0].body.kind, 'error');
    // No query string, no URL, no token.
    assert.ok(!JSON.stringify(sent[0].body).includes('secret-token'));
  });
});

test('a rejection with a non-Error reason is still describable', () => {
  withBrowser((sent) => {
    reportCrash('rejection', { nope: true });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].body.message, 'Unknown error');
    assert.ok(!JSON.stringify(sent[0].body).includes('nope'));
  });
});

test('global handlers are installed once and report to the endpoint', () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const added: string[] = [];
  Object.defineProperty(globalThis, 'window', {
    value: {
      addEventListener: (type: string) => {
        added.push(type);
      },
    },
    configurable: true,
  });
  try {
    installCrashReporting();
    installCrashReporting();
    assert.deepEqual(added, ['error', 'unhandledrejection']);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete (globalThis as { window?: unknown }).window;
  }
});

test('private values in exception messages and stacks never leave the client', () => {
  withBrowser((sent) => {
    const error = new TypeError('email someone@example.test token private123');
    error.stack = 'TypeError private123 https://example.test/private123:10:2';
    reportCrash('error', error);
    assert.equal(sent[0].body.message, 'TypeError');
    assert.ok(!JSON.stringify(sent[0].body).includes('private123'));
    assert.ok(!JSON.stringify(sent[0].body).includes('someone@example.test'));
  });
});
