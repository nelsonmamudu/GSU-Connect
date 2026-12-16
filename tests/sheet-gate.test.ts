// One sheet at a time across the post-sign-in gates.
//
// PushPrepGate and PwaInstallGate both want to open a sheet right after sign-in.
// These pin the coordinator that keeps them apart: the push decision is
// announced either way, the push sheet claims the shared slot, and the install
// hint waits for the slot to close.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  hasPushPrepDecided,
  isSheetOpen,
  markPushPrepClosed,
  markPushPrepOpening,
  markPushPrepSkipping,
  resetSheetGateForTests,
  wasPushPrepShownThisLaunch,
  whenPushPrepDecided,
  whenSheetsClosed,
} from '../src/lib/sheetGate';

test('the push decision is announced either way', () => {
  resetSheetGateForTests();
  assert.equal(hasPushPrepDecided(), false);

  let decided = 0;
  const cancel = whenPushPrepDecided(() => {
    decided += 1;
  });
  assert.equal(decided, 0, 'a waiter waits');

  markPushPrepSkipping();
  assert.equal(hasPushPrepDecided(), true);
  assert.equal(decided, 1, 'the waiter runs when the decision is made');
  assert.equal(wasPushPrepShownThisLaunch(), false, 'skipping is not asking');

  // Already decided: the next waiter runs immediately.
  whenPushPrepDecided(() => {
    decided += 1;
  });
  assert.equal(decided, 2);
  cancel();
});

test('the push sheet claims the slot until it closes', () => {
  resetSheetGateForTests();
  assert.equal(isSheetOpen(), false);

  markPushPrepOpening();
  assert.equal(isSheetOpen(), true);
  assert.equal(wasPushPrepShownThisLaunch(), true);
  assert.equal(hasPushPrepDecided(), true);

  let closed = 0;
  const cancel = whenSheetsClosed(() => {
    closed += 1;
  });
  assert.equal(closed, 0, 'a waiter waits for the sheet to close');

  markPushPrepClosed();
  assert.equal(isSheetOpen(), false);
  assert.equal(closed, 1, 'the waiter runs once the slot is free');
  cancel();
});

test('a close with no sheet open is a no-op, and a free slot runs at once', () => {
  resetSheetGateForTests();
  markPushPrepClosed();
  assert.equal(isSheetOpen(), false);

  let ran = 0;
  whenSheetsClosed(() => {
    ran += 1;
  });
  assert.equal(ran, 1, 'with no sheet open the waiter runs immediately');
});

test('cancelling a waiter stops it running', () => {
  resetSheetGateForTests();
  let ran = 0;
  const cancel = whenPushPrepDecided(() => {
    ran += 1;
  });
  cancel();
  markPushPrepSkipping();
  assert.equal(ran, 0, 'a cancelled decision waiter never runs');

  markPushPrepOpening();
  let closed = 0;
  const cancelClose = whenSheetsClosed(() => {
    closed += 1;
  });
  cancelClose();
  markPushPrepClosed();
  assert.equal(closed, 0, 'a cancelled close waiter never runs');
});

test('the gates are wired to the coordinator', () => {
  const read = (relative: string) =>
    readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');

  const pushPrep = read('src/components/PushPrepGate.tsx');
  assert.match(pushPrep, /markPushPrepOpening\(\)/, 'the push sheet claims the slot');
  assert.match(pushPrep, /markPushPrepSkipping\(\)/, 'a skipped push still decides');
  assert.match(pushPrep, /markPushPrepClosed\(\)/, 'closing releases the slot');

  const install = read('src/components/PwaInstallGate.tsx');
  assert.match(install, /wasPushPrepShownThisLaunch\(\)/);
  assert.match(install, /whenPushPrepDecided\(/);
  assert.match(install, /whenSheetsClosed\(show\)/);
});
