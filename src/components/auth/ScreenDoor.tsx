import React, { useEffect } from 'react';
import { GetStartedScreen, SplashScreen, WelcomeIntro } from '../launch/LaunchFlow';
import { GuestGateSheet, GuestHome, type GateAction } from './GuestScreens';
import { LoginLookup } from './LoginLookup';
import { __setFeatureSnapshot } from '../../lib/featureFlags';
import type { DepartmentItem } from '../../types';

/**
 * The `?screen=<name>` door for rows 1–14 (launch and the sign-in room).
 *
 * `?signup=` opens one Chapter 02 screen at a time; this does the same for the
 * screens that sit in front of it, which otherwise have to be walked through —
 * the splash's 700 ms timer, three welcome slides, Get started, Look around —
 * before a capture can see them. It renders the same components the flow
 * renders, with the same copies and the same callbacks pointing back into the
 * flow, so nothing is a mock-up: only the entry point is fixed.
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

export const ScreenDoor: React.FC<{
  name: string;
  departments: DepartmentItem[];
  renderAuth: (mode?: 'signin' | 'signup') => React.ReactNode;
  /** `?post=` for the shared-post preview (row 8). */
  postId?: string | null;
}> = ({ name, departments, renderAuth, postId }) => {
  /* Row 12 sits behind `security_captcha_enabled`, which is off at launch. The
     door answers the switch the same way an admin flip does, so the capture is
     the real screen and not a drawing of it. */
  const captcha = name === 'human-check';
  useEffect(() => {
    if (captcha) __setFeatureSnapshot({ security_captcha_enabled: true });
  }, [captcha]);

  const gate: GateAction = 'like';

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
      return <GetStartedScreen onCreate={noop} onSignIn={noop} onLookAround={noop} />;
    case 'guest-home':
      return <GuestHome onJoin={noop} onSignIn={noop} onGate={noop} />;
    case 'guest-gate':
      return (
        <>
          <GuestHome onJoin={noop} onSignIn={noop} onGate={noop} />
          <GuestGateSheet action={gate} onCreate={noop} onSignIn={noop} onClose={noop} />
        </>
      );
    case 'login-lookup':
      return postId ? <LoginLookup postId={postId} renderAuth={renderAuth} /> : null;
    case 'signout':
      return <AuthScreenDoor departments={departments} notice="Please sign in again" />;
    case 'faceid':
    case 'human-check':
    case 'signin-typing':
    case 'signin-error':
    case 'signin':
    default:
      return <AuthScreenDoor departments={departments} startIn="signin" />;
  }
};

/* The sign-in room, loaded the same way the app loads it. */
const LazyAuth = React.lazy(async () => {
  const mod = await import('../AuthScreen');
  return { default: mod.AuthScreen };
});

const AuthScreenDoor: React.FC<{
  departments: DepartmentItem[];
  startIn?: 'signin' | 'signup';
  notice?: string;
}> = (props) => (
  <React.Suspense fallback={null}>
    <LazyAuth {...props} />
  </React.Suspense>
);

export default ScreenDoor;
