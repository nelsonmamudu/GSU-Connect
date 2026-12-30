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
import {
  HOME_TAB,
  owningPrimaryTab,
  resolveTabAlias,
  stepShellBack,
  type ShellNavSnapshot,
} from '../src/lib/tabNavigation';

const realDocument = globalThis.document;
const realLgfx = (globalThis as typeof globalThis & { LGFX?: unknown }).LGFX;
const realKeyboardEvent = (globalThis as { KeyboardEvent?: unknown }).KeyboardEvent;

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
  if (realKeyboardEvent === undefined) {
    delete (globalThis as { KeyboardEvent?: unknown }).KeyboardEvent;
  } else {
    (globalThis as { KeyboardEvent?: unknown }).KeyboardEvent = realKeyboardEvent;
  }
});

/** A minimal stand-in for the two lookups the back steps make. */
function stubDocument(options: {
  chatBackButton?: boolean;
  chatBackHidden?: boolean;
  chatBackResting?: boolean;
  profileScreen?: boolean;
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
          ? { click: () => pressed.push('Back to chats'), closest: () => options.chatBackResting ? {} : null, getClientRects: () => options.chatBackHidden ? [] : [{}] }
          : null;
      }
      if (selector.includes('data-shell-screen="profile"')) {
        return options.profileScreen ? {} : null;
      }
      if (selector.includes('aria-current="page"')) return active ?? null;
      return null;
    },
    querySelectorAll: (selector: string) =>
      selector.includes('Primary navigation') ? destinations : [],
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

test('step 3 returns a non-home tab to Pulse', () => {
  const pressed = stubDocument({
    destinations: [
      { label: 'Pulse' },
      { label: 'Chats' },
      { label: 'Campus', active: true },
      { label: 'Explore' },
    ],
  });
  assert.equal(goToHomeTab(), true);
  assert.deepEqual(pressed, ['Pulse']);
});

test('step 3 returns Profile (no active tab) to Pulse', () => {
  const pressed = stubDocument({
    profileScreen: true,
    destinations: [{ label: 'Pulse' }, { label: 'Chats' }, { label: 'Campus' }, { label: 'Explore' }],
  });
  assert.equal(goToHomeTab(), true);
  assert.deepEqual(pressed, ['Pulse']);
});

test('step 3 leaves the press alone on Pulse itself', () => {
  const pressed = stubDocument({
    destinations: [{ label: 'Pulse', active: true }, { label: 'Chats' }],
  });
  assert.equal(goToHomeTab(), false);
  assert.deepEqual(pressed, []);
});

test('an open dialog closes via Escape before chat or tab navigation runs', () => {
  const calls: string[] = [];
  (globalThis as { document?: unknown }).document = {
    querySelector: () => null,
    querySelectorAll: (selector: string) =>
      selector.includes('role="dialog"') ? [{ closest: () => null }] : [],
    dispatchEvent: (event: { key?: string }) => {
      calls.push(`escape:${event.key}`);
      return true;
    },
  };
  (globalThis as { KeyboardEvent?: unknown }).KeyboardEvent = class {
    key: string;
    constructor(_type: string, init: { key: string }) {
      this.key = init.key;
    }
  };
  const offChat = pushBackHandler(() => {
    calls.push('chat');
    return true;
  }, BACK_PRIORITY.chat);
  try {
    assert.equal(runBackHandlers(), true);
    assert.deepEqual(calls, ['escape:Escape']);
  } finally {
    offChat();
  }
});

function baseShell(overrides: Partial<ShellNavSnapshot> = {}): ShellNavSnapshot {
  return {
    createOpen: false,
    drawerOpen: false,
    adminOpen: false,
    activeChatId: null,
    activeTab: HOME_TAB,
    profileReturnTab: HOME_TAB,
    ...overrides,
  };
}

test('tab aliases fold into the four v2 destinations', () => {
  assert.equal(HOME_TAB, 'pulse');
  assert.equal(resolveTabAlias('feed'), 'pulse');
  assert.equal(resolveTabAlias('gist'), 'whispers');
  assert.equal(resolveTabAlias('people'), 'explore');
  assert.equal(resolveTabAlias('repository'), 'academics');
  assert.equal(owningPrimaryTab('whispers'), 'pulse');
  assert.equal(owningPrimaryTab('announcements'), 'campus');
  assert.equal(owningPrimaryTab('academics'), 'campus');
  assert.equal(owningPrimaryTab('profile'), null);
});

test('shell back walks overlays, chat, sub-view, then Pulse before exiting', () => {
  assert.deepEqual(stepShellBack(baseShell({ drawerOpen: true, createOpen: true })), { drawerOpen: false });
  assert.deepEqual(stepShellBack(baseShell({ createOpen: true })), { createOpen: false });
  assert.deepEqual(stepShellBack(baseShell({ adminOpen: true })), { adminOpen: false });
  assert.deepEqual(
    stepShellBack(baseShell({ activeTab: 'chats', activeChatId: 'c1' })),
    { activeChatId: null },
  );
  assert.deepEqual(stepShellBack(baseShell({ activeTab: 'announcements' })), { activeTab: 'campus' });
  assert.deepEqual(stepShellBack(baseShell({ activeTab: 'academics' })), { activeTab: 'campus' });
  assert.deepEqual(stepShellBack(baseShell({ activeTab: 'whispers' })), { activeTab: 'pulse' });
  assert.deepEqual(
    stepShellBack(baseShell({ activeTab: 'profile', profileReturnTab: 'chats' })),
    { activeTab: 'chats' },
  );
  assert.equal(owningPrimaryTab('notifications'), null);
  assert.deepEqual(
    stepShellBack(baseShell({ activeTab: 'notifications', profileReturnTab: 'campus' })),
    { activeTab: 'campus' },
  );
  assert.deepEqual(
    stepShellBack(baseShell({ activeTab: 'explore' })),
    { activeTab: 'pulse' },
  );
  assert.equal(stepShellBack(baseShell({ activeTab: 'pulse' })), null);
});

test('Phase 4 Campus pushes keep Campus highlighted and return to Campus', () => {
  for (const tab of ['timetable', 'calendar', 'library', 'gpa', 'partners'] as const) {
    assert.equal(owningPrimaryTab(tab), 'campus');
    assert.deepEqual(stepShellBack(baseShell({ activeTab: tab })), { activeTab: 'campus' });
  }
  assert.equal(resolveTabAlias('courses'), 'timetable');
  assert.equal(resolveTabAlias('study'), 'partners');
});

test('Study partners opened from Explore Edit courses returns to Explore', () => {
  assert.deepEqual(
    stepShellBack(baseShell({ activeTab: 'partners', pushReturnTab: 'explore' })),
    { activeTab: 'explore' },
  );
});

test('Post replies push returns to Search when opened from Search, else Pulse', () => {
  assert.equal(owningPrimaryTab('post'), 'pulse');
  assert.equal(owningPrimaryTab('search'), null);
  assert.deepEqual(stepShellBack(baseShell({ activeTab: 'post' })), { activeTab: 'pulse' });
  assert.deepEqual(
    stepShellBack(baseShell({ activeTab: 'post', postReturnTab: 'search' })),
    { activeTab: 'search' },
  );
  assert.deepEqual(
    stepShellBack(baseShell({ activeTab: 'search', profileReturnTab: 'explore' })),
    { activeTab: 'explore' },
  );
});

test('auth Back returns forgot to sign in and first-step signup to welcome', () => {
  assert.deepEqual(authBackDestination('forgot', 1), { mode: 'login', signupStep: 1 });
  assert.deepEqual(authBackDestination('signup', 1), { mode: 'welcome', signupStep: 1 });
});

test('auth Back walks signup steps before leaving signup', () => {
  assert.deepEqual(authBackDestination('signup', 3), { mode: 'signup', signupStep: 2 });
  assert.deepEqual(authBackDestination('signup', 2), { mode: 'signup', signupStep: 1 });
  assert.deepEqual(authBackDestination('login', 1), { mode: 'welcome', signupStep: 1 });
  // A returning student still gets one tap back to Welcome from sign-in.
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

test('Phase 5 Settings drill-downs are pushes: subpage -> Settings -> Profile -> owning tab', () => {
  assert.equal(owningPrimaryTab('settings'), null);
  assert.equal(owningPrimaryTab('settings/appearance'), null);
  assert.equal(owningPrimaryTab('review'), null);
  for (const sub of [
    'settings/appearance', 'settings/notifications', 'settings/language', 'settings/data',
    'settings/privacy', 'settings/security', 'settings/blocked', 'settings/saved', 'settings/help', 'settings/about',
  ] as const) {
    assert.deepEqual(stepShellBack(baseShell({ activeTab: sub })), { activeTab: 'settings' });
  }
  assert.deepEqual(stepShellBack(baseShell({ activeTab: 'review' })), { activeTab: 'settings' });
  assert.deepEqual(stepShellBack(baseShell({ activeTab: 'settings' })), { activeTab: 'profile' });
  assert.deepEqual(stepShellBack(baseShell({ activeTab: 'settings/saved', savedReturnTab: 'profile' })), { activeTab: 'profile' });
  assert.deepEqual(
    stepShellBack(baseShell({ activeTab: 'profile', profileReturnTab: 'explore' })),
    { activeTab: 'explore' },
  );
});

test('Help policy sheets open without pushing #hash entries that pop the shell stack', async () => {
  const { readFileSync } = await import('node:fs');
  const settings = readFileSync('src/components/SettingsView.tsx', 'utf8');
  // The shell's popstate handler moved from App.tsx into MainShell.tsx.
  const app = readFileSync('src/components/shell/MainShell.tsx', 'utf8');
  assert.match(settings, /data-sheet="terms"/);
  assert.match(settings, /data-sheet="privacy"/);
  assert.doesNotMatch(settings, /location\.hash\s*=\s*['"`]sheet-/);
  assert.match(app, /window\.location\.hash === '#sheet-terms' \|\|[\s\S]*?window\.location\.hash === '#sheet-privacy'[\s\S]*?window\.location\.hash === '#sheet-community-guidelines'/);
});

test('a post opened from notifications returns to the inbox, preserving its owning-tab return', () => {
  assert.deepEqual(stepShellBack(baseShell({activeTab:'post',postReturnTab:'notifications'})), {activeTab:'notifications'});
  assert.deepEqual(stepShellBack(baseShell({activeTab:'notifications',profileReturnTab:'campus'})), {activeTab:'campus'});
});

test('posts opened from Profile and Saved retain their pushed origin', () => {
  assert.deepEqual(stepShellBack(baseShell({activeTab:'post',postReturnTab:'profile'})), {activeTab:'profile'});
  assert.deepEqual(stepShellBack(baseShell({activeTab:'post',postReturnTab:'settings/saved'})), {activeTab:'settings/saved'});
});

test('notice board preserves its real outgoing origin', () => {
  for (const origin of ['pulse','campus','search','notifications','settings'] as const) {
    assert.deepEqual(stepShellBack(baseShell({activeTab:'announcements',noticeReturnTab:origin})), {activeTab:origin});
  }
});

test('step 2 never presses a retained chat behind a pushed screen', () => {
  for (const state of [{chatBackHidden:true},{chatBackResting:true}]) {
    const pressed=stubDocument({chatBackButton:true,...state});
    assert.equal(closeOpenChat(),false);
    assert.deepEqual(pressed,[]);
  }
});


test('Info-owned Saved/privacy pushes return to Chats without losing the room', () => {
  for (const activeTab of ['settings/saved', 'settings/privacy'] as const) {
    const snapshot: ShellNavSnapshot = {createOpen:false,drawerOpen:false,adminOpen:false,activeChatId:'room',activeTab,profileReturnTab:'pulse',chatSettingsReturn:true};
    assert.deepEqual(stepShellBack(snapshot), {activeTab:'chats'});
    assert.deepEqual(stepShellBack({...snapshot, chatSettingsReturn:false}), {activeTab:'settings'});
  }
});


test('New group belongs to Chats and pops to its retained root before leaving the tab', () => {
  assert.equal(owningPrimaryTab('new-group'), 'chats');
  assert.deepEqual(stepShellBack(baseShell({activeTab:'new-group'})), {activeTab:'chats'});
  assert.deepEqual(stepShellBack(baseShell({activeTab:'new-group', createOpen:true})), {createOpen:false});
});

test('chat notification Back returns to its inbox while ordinary chat Back stays in Chats', () => {
  const state = {createOpen:false,drawerOpen:false,adminOpen:false,activeChatId:'chat',activeTab:'chats' as const,profileReturnTab:'pulse' as const};
  assert.deepEqual(stepShellBack({...state,chatReturnTab:'notifications'}),{activeChatId:null,activeTab:'notifications'});
  assert.deepEqual(stepShellBack(state),{activeChatId:null});
});
