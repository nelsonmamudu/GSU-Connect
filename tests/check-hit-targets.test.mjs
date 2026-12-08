import test from 'node:test';
import assert from 'node:assert/strict';
import { checkWorkspaceTargets, scanSourceForSub44Targets } from '../scripts/check-hit-targets.mjs';

test('check-hit-targets flags explicit sub-44 height/width and bare inline link-buttons', () => {
  const sample = `
    export function BadControls() {
      return (
        <div>
          <button type="button" className="h-8 w-8 rounded-full">X</button>
          <button type="button" className="min-h-[36px] px-2">View</button>
          <button type="button" className="font-semibold text-brand underline cursor-pointer">try again</button>
          <div role="button" className="h-10 w-10">Tap</div>
        </div>
      );
    }
  `;
  const violations = scanSourceForSub44Targets(sample, 'BadControls.tsx');
  assert.equal(violations.length, 4);
  assert.match(violations[0].reason, /h-8/);
  assert.match(violations[1].reason, /min-h-\[36px\]/);
  assert.match(violations[2].reason, /lacks 44px height/);
  assert.match(violations[3].reason, /h-10/);
});

test('check-hit-targets accepts 44px+ controls, min-w-0 flex resets, and .hit-44 expanders', () => {
  const sample = `
    export function GoodControls() {
      return (
        <div>
          <button type="button" className="grid h-11 w-11 place-items-center">X</button>
          <button type="button" className="inline-flex min-h-[44px] min-w-0 flex-1 items-center px-3">Open</button>
          <button type="button" className="hit-44 inline-flex items-center px-1 underline">Cancel</button>
        </div>
      );
    }
  `;
  const violations = scanSourceForSub44Targets(sample, 'GoodControls.tsx');
  assert.deepEqual(violations, []);
});

test('entire src/ workspace passes checkWorkspaceTargets with zero sub-44 violations', () => {
  const violations = checkWorkspaceTargets();
  assert.deepEqual(violations, []);
});
