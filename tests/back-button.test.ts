// Android back-button priority: overlays before the chat, the chat before the
// tab, and the app only when nothing claimed the press.
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  authBackDestination,
  BACK_PRIORITY,
  closeOpenChat,
  goToHomeTab,
  pushBackHandler,
  runBackHandlers,
  statusGateBackAction,
} from '../src/lib/backButton';

const realDocument = globalThis.document;
const realLgfx = (globalThis as typeof globalThis & { LGFX?: unknown }).LGFX;

afterEach(() => {
  // The handlers read the DOM; leave the globals as they were for the next test.
  if (realDocument === undefined) {
    delete (globalThis as { document?: unknown }).document;
  } else {
    globalThis.document = realDocument;
  }
  if (realLgfx === undefined) {
    delete (globalThis as typeof globalThis & { LGFX?: unknown }).LGFX;
  } else {
    (globalThis as typeof globalThis & { LGFX?: unknown }).LGFX = realLgfx;
  }
});

/** A minimal stand-in for the two lookups the back steps make. */
function stubDocument(options: {
  chatBackButton?: boolean;
  destinations?: { label: string; active?: boolean }[];
}) {
  const pressed: string[] = [];
  const destinations = (options.destinations ?? []).map((destination) => ({
    getAttribute: (name: string) => (name === 'aria-label' ? destination.label : null),
    textContent: destination.label,
    click: () => pressed.push(destination.label),
  }));
  const active = destinations[(options.destinations ?? []).findIndex((d) => d.active)];

  (globalThis as { document?: unknown }).document = {
    querySelector: (selector: string) => {
      if (selector.includes('Back to chats')) {
        return options.chatBackButton
          ? { click: () => pressed.push('Back to chats') }
          : null;
      }
      if (selector.includes('aria-current="page"')) return active ?? null;
      return null;
    },
    querySelectorAll: () => destinations,
  };

  return pressed;
}

test('an open policy sheet closes before every registered Back layer', () => {
  // The terms/privacy sheets are plain static markup in index.html now, so the
  // back press has to reach their own Close control rather than an LGFX routine.
  const calls: string[] = [];
  const sheet = {
    id: 'sheet-terms',
    querySelector: (selector: string) =>
      selector === '[data-close]'
        ? {
            click: () => {
              calls.push('sheet');
            },
          }
        : null,
  };
  (globalThis as { document?: unknown }).document = {
    querySelector: (selector: string) =>
      selector === '.policy-scrim:not([hidden])' ? sheet : null,
  };
  const offOverlay = pushBackHandler(() => {
    calls.push('overlay');
    return true;
  }, BACK_PRIORITY.overlay);
  try {
    assert.equal(runBackHandlers(), true);
    assert.deepEqual(calls, ['sheet']);
  } finally {
    offOverlay();
  }
});

test('an overlay wins even when the chat layer registered after it', () => {
  const calls: string[] = [];
  const offOverlay = pushBackHandler(() => {
    calls.push('overlay');
    return true;
  }, BACK_PRIORITY.overlay);
  const offChat = pushBackHandler(() => {
    calls.push('chat');
    return true;
  }, BACK_PRIORITY.chat);
  try {
    assert.equal(runBackHandlers(), true);
    assert.deepEqual(calls, ['overlay']);
  } finally {
    offOverlay();
    offChat();
  }
});

test('a declining layer falls through to the next one', () => {
  const calls: string[] = [];
  const offOverlay = pushBackHandler(() => {
    calls.push('overlay');
    return false;
  }, BACK_PRIORITY.overlay);
  const offChat = pushBackHandler(() => {
    calls.push('chat');
    return true;
  }, BACK_PRIORITY.chat);
  try {
    assert.equal(runBackHandlers(), true);
    assert.deepEqual(calls, ['overlay', 'chat']);
  } finally {
    offOverlay();
    offChat();
  }
});

test('nothing claiming the press lets the app close', () => {
  const offHome = pushBackHandler(() => false, BACK_PRIORITY.home);
  try {
    assert.equal(runBackHandlers(), false);
  } finally {
    offHome();
  }
});

test('a throwing handler does not trap the user', () => {
  const offBroken = pushBackHandler(() => {
    throw new Error('boom');
  }, BACK_PRIORITY.overlay);
  try {
    assert.equal(runBackHandlers(), false);
  } finally {
    offBroken();
  }
});

test('step 2 presses the chat back control when a conversation is open', () => {
  const pressed = stubDocument({ chatBackButton: true });
  assert.equal(closeOpenChat(), true);
  assert.deepEqual(pressed, ['Back to chats']);
});

test('step 2 stands aside when no conversation is open', () => {
  const pressed = stubDocument({ chatBackButton: false });
  assert.equal(closeOpenChat(), false);
  assert.deepEqual(pressed, []);
});

test('step 3 returns a secondary tab to Chats', () => {
  const pressed = stubDocument({
    destinations: [
      { label: 'Chats' },
      { label: 'Announcements' },
      { label: 'Profile', active: true },
    ],
  });
  assert.equal(goToHomeTab(), true);
  assert.deepEqual(pressed, ['Chats']);
});

test('step 3 leaves the press alone on Chats itself', () => {
  const pressed = stubDocument({
    destinations: [{ label: 'Chats', active: true }, { label: 'Profile' }],
  });
  assert.equal(goToHomeTab(), false);
  assert.deepEqual(pressed, []);
});

test('auth Back returns forgot to sign in and first-step signup to welcome', () => {
  assert.deepEqual(authBackDestination('forgot', 1), { mode: 'login', signupStep: 1 });
  assert.deepEqual(authBackDestination('signup', 1), { mode: 'welcome', signupStep: 1 });
});

test('auth Back walks signup steps before leaving signup', () => {
  assert.deepEqual(authBackDestination('signup', 3), { mode: 'signup', signupStep: 2 });
  assert.deepEqual(authBackDestination('signup', 2), { mode: 'signup', signupStep: 1 });
  assert.deepEqual(authBackDestination('login', 1), { mode: 'welcome', signupStep: 1 });
});

test('status-gate Back closes inline work before signing out', () => {
  assert.equal(statusGateBackAction({
    editingRecovery: true, editingDetails: true, choosingReplacement: true, busy: false,
  }), 'close-recovery');
  assert.equal(statusGateBackAction({
    editingRecovery: false, editingDetails: true, choosingReplacement: true, busy: false,
  }), 'close-details');
  assert.equal(statusGateBackAction({
    editingRecovery: false, editingDetails: false, choosingReplacement: true, busy: false,
  }), 'close-proof-picker');
  assert.equal(statusGateBackAction({
    editingRecovery: false, editingDetails: false, choosingReplacement: false, busy: true,
  }), 'wait');
  assert.equal(statusGateBackAction({
    editingRecovery: false, editingDetails: false, choosingReplacement: false, busy: false,
  }), 'sign-out');
});
