import React from 'react';
import { GetStartedScreen, SplashScreen, WelcomeIntro } from '../launch/LaunchFlow';
import { GuestGateSheet, GuestHome } from './GuestScreens';
import { __setFeatureSnapshot } from '../../lib/featureFlags';

/**
 * The `?screen=<name>` door for rows 1–14 (launch and the sign-in room).
 *
 * `?signup=` opens one Chapter 02 screen at a time; this does the same for the
 * screens in front of it, which otherwise have to be walked through — the
 * splash's timer, three welcome slides, Get started, Look around — before a
 * capture can see them. It renders the same components the flow renders, with
 * the same copies and the same callbacks pointing back into the flow, so
 * nothing is a mock-up: only the entry point is fixed.
 *
 * Imported statically, on purpose. Everything it renders is already in the
 * app's first-load graph — `LaunchFlow` draws the welcome and imports
 * `GuestScreens` itself — so the door adds this switch and nothing else. A
 * dynamic import here made the bundler hoist those shared modules into a chunk
 * the entry then had to preload, which cost the first load ~48 KB for a door
 * that only a capture ever opens.
 *
 * The share preview and the sign-in room arrive as render props from App, which
 * keeps them behind their existing lazy imports.
 *
 * Names, in row order: splash, welcome-1, welcome-2, welcome-3, getstarted,
 * guest-home, guest-gate, login-lookup, signin, signin-typing, signin-error,
 * human-check, signout, faceid. The typing, error and human-check screens are
 * the sign-in room itself; the capture kit types into it to reach them.
 */
export const SCREEN_DOOR_NAMES = [
  'splash', 'welcome-1', 'welcome-2', 'welcome-3', 'getstarted',
  'guest-home', 'guest-gate', 'login-lookup',
  'signin', 'signin-typing', 'signin-error', 'human-check', 'signout', 'faceid',
] as const;

export type ScreenDoorName = (typeof SCREEN_DOOR_NAMES)[number];

const noop = () => undefined;

/** One door to another. The `?screen=` and `?signup=` addresses are the app's real
 *  entry points — MainShell mounts the same components from them that the flow walks
 *  through — so a door moves by changing the address and letting the shell mount the
 *  target, rather than by borrowing a copy of it here. A sandboxed frame can refuse the
 *  navigation; the panel just stays where it is. */
const door = (search: string) => {
  try {
    window.location.search = search;
  } catch {
    /* no-op */
  }
};

export const ScreenDoor: React.FC<{
  name: string;
  renderAuth: (mode?: 'signin' | 'signup') => React.ReactNode;
  renderLookup: (postId: string) => React.ReactNode;
  postId?: string | null;
}> = ({ name, renderAuth, renderLookup, postId }) => {
  /* Row 12 sits behind `security_captcha_enabled`, which is off at launch. The
     door answers the switch the same way an admin flip does, so the capture is
     the real screen and not a drawing of it. The flag is read when the sign-in
     room first mounts, which is below this line. */
  if (name === 'human-check') {
    __setFeatureSnapshot({ security_captcha_enabled: true });
    return <>{renderAuth('signin')}</>;
  }

  switch (name) {
    case 'splash':
      return <SplashScreen />;
    case 'welcome-1':
      return <WelcomeIntro index={0} onIndex={noop} onSkip={noop} onDone={noop} />;
    case 'welcome-2':
      return <WelcomeIntro index={1} onIndex={noop} onSkip={noop} onDone={noop} />;
    case 'welcome-3':
      return <WelcomeIntro index={2} onIndex={noop} onSkip={noop} onDone={noop} />;
    case 'getstarted':
      /* The Book's three doors off this screen (row 5's taps): Create account opens the
         role picker (row 21, `?signup=role`), "I already have an account" the sign-in room
         (row 9) and "Just looking around" the guest view (row 6). They were inert here,
         which made the row-5 panel a drawing of a flow instead of an entry to one. The
         live launch still sends Create account to the sign-in room's details step — the
         real form owns its own validation and submit — and that is logged as a deliberate
         difference in comparison/design-vs-app/signup/README.md. */
      return (
        <GetStartedScreen
          onCreate={() => door('?signup=role')}
          onSignIn={() => door('?screen=signin&auth')}
          onLookAround={() => door('?screen=guest-home')}
        />
      );
    case 'guest-home':
      return <GuestHome onJoin={noop} onSignIn={noop} onGate={noop} />;
    case 'guest-gate':
      return (
        <>
          <GuestHome onJoin={noop} onSignIn={noop} onGate={noop} />
          <GuestGateSheet action="like" onCreate={noop} onSignIn={noop} onClose={noop} />
        </>
      );
    case 'login-lookup':
      return postId ? <>{renderLookup(postId)}</> : null;
    default:
      return <>{renderAuth('signin')}</>;
  }
};

export default ScreenDoor;
