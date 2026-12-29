import React from 'react';
import { SignupFlow, SIGNUP_STATES, type SignupState, type LiveSignupRole } from './SignupFlow';

/**
 * The `?signup=<state>` door for Chapter 02 (design 15–56).
 *
 * Mounted from MainApp's signed-out branch before the welcome, so a link or a
 * capture opens the exact screen with nothing over it. The flow owns its own
 * state after that; the door only seeds the first screen and keeps the address
 * in step so a reload lands where you were.
 */
export const SignupDoor: React.FC<{
  state: string;
  departments: string[];
  faculties?: string[];
  onSubmit?: (record: unknown) => void;
}> = ({ state, departments, faculties, onSubmit }) => {
  const known = (SIGNUP_STATES as readonly string[]).includes(state);
  const [current, setCurrent] = React.useState<SignupState>(known ? (state as SignupState) : 'role');
  return (
    <SignupFlow
      departments={departments}
      faculties={faculties}
      state={current}
      keyboard={new URLSearchParams(window.location.search).has('kb')}
      onState={(next) => {
        setCurrent(next);
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('signup', next);
          window.history.replaceState(null, '', url);
        } catch {
          /* a sandboxed frame can refuse history writes; the screen still moves */
        }
      }}
      onSubmit={onSubmit}
    />
  );
};

/**
 * The live role step (round 37). Chapter 01's Create account opens here before the real
 * sign-up form, because it is the Book's own screen: the same markup the plates were shot
 * from, mounted without the door's address bar and with `onRole` in place of the chapter's
 * state machine. Nothing else is reachable from it — the picker's back leaves the flow.
 */
export const LiveRoleStep: React.FC<{
  onRole: (role: LiveSignupRole) => void;
  onBack: () => void;
}> = ({ onRole, onBack }) => (
  <SignupFlow
    departments={[]}
    state="role"
    onState={(next) => {
      /* the picker's only other move is its back chevron, which returns to Get started */
      if (next !== 'role') onBack();
    }}
    onRole={onRole}
  />
);

export default SignupDoor;
