/**
 * One sheet at a time, across the gates that fire after sign-in.
 *
 * `PushPrepGate` (notifications) and `PwaInstallGate` (the iOS install hint)
 * both want to open a sheet right after a student signs in. Opening both stacks
 * them and reads as two demands at once, so they share this module:
 *
 *   - the push prep gate announces its decision for the launch, and when its
 *     sheet opens and closes;
 *   - the install hint waits for that decision before it claims the slot.
 *
 * The push sheet wins the launch. If it is going to ask, the install hint waits
 * for it to close and then shows; if it asked before the install hint was even
 * due, the install hint waits for the next launch.
 */

export const PUSH_PREP_SHEET = 'push-prep';

let pushPrepDecided = false;
let pushPrepShown = false;
let openSheetId: string | null = null;
const decisionWaiters = new Set<() => void>();
const closeWaiters = new Set<() => void>();

function releaseDecision(): void {
  decisionWaiters.forEach((cb) => cb());
  decisionWaiters.clear();
}

/** `PushPrepGate`: it is going to open its sheet. */
export function markPushPrepOpening(): void {
  pushPrepDecided = true;
  pushPrepShown = true;
  openSheetId = PUSH_PREP_SHEET;
  releaseDecision();
}

/** `PushPrepGate`: it decided not to ask this launch. */
export function markPushPrepSkipping(): void {
  pushPrepDecided = true;
  releaseDecision();
}

/** `PushPrepGate`: its sheet closed. */
export function markPushPrepClosed(): void {
  if (openSheetId !== PUSH_PREP_SHEET) return;
  openSheetId = null;
  closeWaiters.forEach((cb) => cb());
  closeWaiters.clear();
}

/** True once the push prep gate has made its decision for this launch. */
export function hasPushPrepDecided(): boolean {
  return pushPrepDecided;
}

/** Runs `cb` once the push prep gate has decided; returns a cancel function. */
export function whenPushPrepDecided(cb: () => void): () => void {
  if (pushPrepDecided) {
    cb();
    return () => {};
  }
  decisionWaiters.add(cb);
  return () => {
    decisionWaiters.delete(cb);
  };
}

/** True when the push prep sheet has been shown in this launch. */
export function wasPushPrepShownThisLaunch(): boolean {
  return pushPrepShown;
}

/** True while a shared sheet is open. */
export function isSheetOpen(): boolean {
  return openSheetId !== null;
}

/** Runs `cb` once no shared sheet is open; returns a cancel function. */
export function whenSheetsClosed(cb: () => void): () => void {
  if (openSheetId === null) {
    cb();
    return () => {};
  }
  closeWaiters.add(cb);
  return () => {
    closeWaiters.delete(cb);
  };
}

/** Test-only: clear the module state between cases. */
export function resetSheetGateForTests(): void {
  pushPrepDecided = false;
  pushPrepShown = false;
  openSheetId = null;
  decisionWaiters.clear();
  closeWaiters.clear();
}
