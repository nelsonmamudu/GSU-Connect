import React from 'react';
import { SignupFlow, SIGNUP_STATES, type SignupState } from './SignupFlow';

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

export default SignupDoor;
