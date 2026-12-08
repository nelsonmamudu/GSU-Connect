import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Push diagnostics: the three failure families that used to return silently.
//
// 1.0.8 shipped with every exit in the push path as a bare `return` or an
// empty `catch`, so a phone could spend eight minutes producing no
// push_devices row and no client_errors row. These tests pin the reporting
// contract: each reason reports once per launch, carries the diagnosis, and
// never carries a token.

const diagSource = readFileSync(
  new URL('../src/lib/pushDiagnostics.ts', import.meta.url),
  'utf8'
);
const nativeSource = readFileSync(new URL('../src/lib/nativePush.ts', import.meta.url), 'utf8');
const resyncSource = readFileSync(new URL('../src/lib/pushResync.ts', import.meta.url), 'utf8');

// The module under test imports ./crash, which reads `window` and `fetch`.
// Stubbing them here keeps the test in plain Node with no bundler.
const sent: Array<{ kind: string; message: string }> = [];
(globalThis as { window?: unknown }).window = globalThis;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (_url: string, init?: { body?: string }) => {
  sent.push(JSON.parse(String(init?.body ?? '{}')));
  return { ok: true } as Response;
}) as typeof fetch;

const { reportCrash, reportDiagnostic, resetCrashBudgetForTests } = await import('../src/lib/crash');
const {
  reportPermissionDowngrade,
  PUSH_DIAGNOSTIC_KIND,
  hasReported,
  reportGateFailure,
  reportRpcFailure,
  reportTokenFailure,
  resetPushDiagnosticsForTests,
} = await import('../src/lib/pushDiagnostics');
const { decideResync, RESYNC_INTERVAL_MS, createForegroundSync } = await import(
  '../src/lib/pushResync'
);

const T0 = Date.UTC(2026, 11, 7, 12, 0, 0);

function reset(): void {
  resetPushDiagnosticsForTests();
  sent.length = 0;
}

// --- gate -------------------------------------------------------------------

test('gate: reports the permission state and asks for the API level', () => {
  reset();
  // Not native here, so `apiLevel()` resolves to '?' rather than inventing one.
  return reportGateFailure('default').then(() => {
    assert.equal(sent.length, 1);
    assert.equal(sent[0].kind, PUSH_DIAGNOSTIC_KIND);
    assert.match(sent[0].message, /^push:gate permission=default api=\?$/);
  });
});

test('gate: never reports twice in one launch', async () => {
  reset();
  await reportGateFailure('default');
  await reportGateFailure('denied');
  assert.equal(sent.length, 1, 'second gate report must be suppressed');
  assert.equal(hasReported('gate'), true);
});

// --- token wait -------------------------------------------------------------

test('token: the three failure modes are distinguishable', () => {
  reset();
  reportTokenFailure('timeout', 15_000);
  reportTokenFailure('registrationError', 15_000);
  // Same reason twice: the second is the duplicate the guard exists for.
  reportTokenFailure('register', 15_000);
  assert.equal(sent.length, 1);
  assert.match(sent[0].message, /^push:token reason=timeout waited=15000ms$/);
});

test('token: a registrationError reads as itself, not as a timeout', () => {
  reset();
  reportTokenFailure('registrationError', 15_000);
  assert.match(sent[0].message, /reason=registrationError/);
  assert.doesNotMatch(sent[0].message, /reason=timeout/);
});

test('token: register() rejection reads as itself', () => {
  reset();
  reportTokenFailure('register', 15_000);
  assert.match(sent[0].message, /reason=register/);
});

// --- RPC --------------------------------------------------------------------

test('rpc: carries the message and the SQLSTATE', () => {
  reset();
  assert.equal(hasReported('rpc'), false);
  reportRpcFailure(Object.assign(new Error('Sign in to enable push'), { code: '42501' }));
  assert.equal(sent.length, 1);
  assert.match(sent[0].message, /^push:rpc code=42501 message=Sign in to enable push$/);
});

test('rpc: a missing code still reports, as ?', () => {
  reset();
  reportRpcFailure(new Error('Failed to fetch'));
  assert.match(sent[0].message, /code=\? message=Failed to fetch/);
});

test('rpc: a long token-shaped string is redacted before it leaves the phone', () => {
  reset();
  const leak = 'a'.repeat(60);
  reportRpcFailure(new Error(`invalid JWT ${leak}`));
  assert.doesNotMatch(sent[0].message, new RegExp(leak));
  assert.match(sent[0].message, /\[redacted\]/);
  assert.match(sent[0].message, /invalid JWT/);
});

test('rpc: a PostgREST-shaped plain object is read, not ignored', () => {
  reset();
  assert.doesNotThrow(() => reportRpcFailure({ code: 'PGRST301', message: 'expired' }));
  assert.equal(sent.length, 1);
  assert.match(sent[0].message, /code=PGRST301 message=expired/);
});

// --- the wiring itself ------------------------------------------------------

test('syncNativePushToken reports the gate instead of returning silently', () => {
  // The 1.0.8 bug in one line: this used to be `if (...) return;`. The reporter
  // is now fetched on the failure path only, so the call is behind
  // `diagnostics()` — what matters is that it still happens.
  assert.match(
    nativeSource,
    /if \(permission !== 'granted'\) \{\s*void diagnostics\(\)\s*\.then\(\(d\) => d\.reportGateFailure\(permission\)\)/
  );
});

test('syncNativePushToken reports token failures and rpc failures separately', () => {
  assert.match(
    nativeSource,
    /if \(failure\) void diagnostics\(\)\.then\(\(d\) => d\.reportTokenFailure\(failure, TOKEN_WAIT_MS\)\)/
  );
  assert.match(nativeSource, /d\.reportRpcFailure\(error\)/);
});

test('the reporter is imported dynamically, never statically, from nativePush', () => {
  // A static import would drag pushDiagnostics into the chunk's parse cost on
  // every cold start, including the normal, successful one.
  assert.doesNotMatch(
    nativeSource,
    /^import \{[^}]*report[A-Za-z]*Failure/m
  );
  assert.match(nativeSource, /async function diagnostics\(\) \{\s*return import\('\.\/pushDiagnostics'\);\s*\}/);
});

test('the token waiter distinguishes timeout, registrationError and register', () => {
  assert.match(nativeSource, /setTimeout\(\(\) => finish\(null, 'timeout'\), TOKEN_WAIT_MS\)/);
  assert.match(nativeSource, /finish\(null, 'registrationError'\)/);
  assert.match(nativeSource, /push\.register\(\)\.catch\(\(\) => finish\(null, 'register'\)\)/);
});

test('no diagnostic ever interpolates a token into its message', () => {
  // `reportRpcFailure` is the only one that touches error text, and it slices
  // and redacts. The others interpolate only fixed enums and integers.
  assert.doesNotMatch(diagSource, /TokenFailure.*token\b[^s]/);
  assert.match(diagSource, /reportTokenFailure\(failure: TokenFailure, waitedMs: number\)/);
});

// --- resume throttling ------------------------------------------------------

test('resume: signed-out devices never sync', () => {
  const decision = decideResync({
    signedIn: false,
    lastSyncAt: null,
    now: T0,
    inFlight: false,
  });
  assert.equal(decision.run, false);
  assert.equal(decision.run === false && decision.reason, 'signed-out');
});

test('resume: the first foreground after a cold start runs immediately', () => {
  const decision = decideResync({
    signedIn: true,
    lastSyncAt: null,
    now: T0,
    inFlight: false,
  });
  assert.equal(decision.run, true);
});

test('resume: a second foreground within 60 s is throttled', () => {
  const decision = decideResync({
    signedIn: true,
    lastSyncAt: T0,
    now: T0 + RESYNC_INTERVAL_MS - 1,
    inFlight: false,
  });
  assert.equal(decision.run, false);
  assert.equal(decision.run === false && decision.reason, 'throttled');
});

test('resume: exactly 60 s later is allowed again', () => {
  const decision = decideResync({
    signedIn: true,
    lastSyncAt: T0,
    now: T0 + RESYNC_INTERVAL_MS,
    inFlight: false,
  });
  assert.equal(decision.run, true);
});

test('resume: an in-flight sync blocks a second one', () => {
  const decision = decideResync({
    signedIn: true,
    lastSyncAt: T0,
    now: T0 + RESYNC_INTERVAL_MS * 2,
    inFlight: true,
  });
  assert.equal(decision.run, false);
  assert.equal(decision.run === false && decision.reason, 'in-flight');
});

test('resume: the handler runs once, then throttles, then runs again after 60 s', async () => {
  let clock = T0;
  let runs = 0;
  const sync = createForegroundSync({
    signedIn: () => true,
    run: async () => {
      runs += 1;
    },
    now: () => clock,
  });

  await sync.onForeground();
  assert.equal(runs, 1);

  clock += 1_000;
  await sync.onForeground();
  assert.equal(runs, 1, 'one second later must not sync again');

  clock += RESYNC_INTERVAL_MS;
  await sync.onForeground();
  assert.equal(runs, 2);
});

test('resume: a thrown sync does not wedge the handler', async () => {
  let clock = T0;
  let runs = 0;
  const sync = createForegroundSync({
    signedIn: () => true,
    run: async () => {
      runs += 1;
      throw new Error('boom');
    },
    now: () => clock,
  });
  await assert.doesNotReject(() => sync.onForeground());
  assert.equal(sync.isInFlight(), false);
  clock += RESYNC_INTERVAL_MS;
  await sync.onForeground();
  assert.equal(runs, 2);
});

test('resume: the timestamp is stamped before the work, so a slow sync cannot double-start', async () => {
  let clock = T0;
  let runs = 0;
  let release: () => void = () => {};
  const sync = createForegroundSync({
    signedIn: () => true,
    run: () =>
      new Promise<void>((resolve) => {
        runs += 1;
        release = resolve;
      }),
    now: () => clock,
  });

  const first = sync.onForeground();
  // A foreground arriving while the first is still waiting on the token.
  clock += 5_000;
  await sync.onForeground();
  assert.equal(runs, 1, 'in-flight guard must hold');
  release();
  await first;
  assert.equal(sync.lastSyncAt(), T0);
});

test('resume: the handler is wired to the existing foreground signal', () => {
  const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
  // recoverAfterResume already fires for both Capacitor 'resume' and
  // visibilitychange; the sync rides that one signal rather than a new one.
  assert.match(main, /foregroundSync\?\.onForeground\(\)/);
  assert.match(main, /window\.dispatchEvent\(new Event\('gsu:app-resumed'\)\)/);
});

test('resume: a resume listener exists for Capacitor and for visibilitychange', () => {
  const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
  assert.match(main, /addListener\('resume', \(\) => \{\s*recoverAfterResume\(\)/);
  assert.match(main, /visibilitychange', \(\) => \{\s*if \(!document\.hidden\) recoverAfterResume\(\)/);
});

test('the mount-time sync is kept', () => {
  const centre = readFileSync(
    new URL('../src/components/NotificationCentre.tsx', import.meta.url),
    'utf8'
  );
  assert.match(centre, /useEffect\(\(\) => \{\s*void syncExistingPushToken\(\);\s*\}, \[\]\)/);
});

test('diagnostics are not silenced by the crash reporter\'s 8-per-session budget', () => {
  // A session that already logged eight real crashes must still report a push
  // failure. Sharing the crash budget would have reproduced the original bug:
  // a silent failure with nothing in client_errors.
  reset();
  resetCrashBudgetForTests();
  for (let i = 0; i < 8; i += 1) reportCrash('error', new Error(`crash ${i}`));
  sent.length = 0;

  reportRpcFailure(Object.assign(new Error('row rejected'), { code: '23514' }));
  assert.equal(sent.length, 1, 'push diagnostic must still be sent');
  assert.match(sent[0].message, /push:rpc code=23514/);
});

test('reportDiagnostic returns false when there is no transport', () => {
  reset();
  resetCrashBudgetForTests();
  const realWindow = (globalThis as { window?: unknown }).window;
  delete (globalThis as { window?: unknown }).window;
  try {
    assert.equal(reportDiagnostic('push', 'push:gate permission=denied api=33'), false);
  } finally {
    (globalThis as { window?: unknown }).window = realWindow;
  }
});

test.after(() => {
  globalThis.fetch = realFetch;
  void resyncSource;
});
