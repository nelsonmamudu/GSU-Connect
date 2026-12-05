import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * Locked product invariant (docs/product-invariants.md §1):
 * the rotating connect card must never be removed or flattened in a redesign.
 * It lives behind Profile -> My card in the "My connect card" sheet, rotates in
 * 3D between front and back, honours reduced motion, and stays shareable.
 */

const profile = readFileSync(new URL('../src/components/ProfileView.tsx', import.meta.url), 'utf8');
const card = readFileSync(new URL('../src/components/ConnectCard.tsx', import.meta.url), 'utf8');
const invariantsDoc = readFileSync(new URL('../docs/product-invariants.md', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('Profile hero opens My card in the My connect card sheet, not inline on the scroll', () => {
  assert.match(profile, /import \{ RotatingConnectCard \} from '\.\/ConnectCard';/);
  assert.match(profile, /setProfileSheet\('card'\)/);
  assert.match(profile, />\s*My card\s*</);
  assert.match(profile, /open=\{profileSheet === 'card'\}/);
  assert.match(profile, /title="My connect card"/);
  assert.match(profile, /<RotatingConnectCard/);
  // No static inline Member card section left sitting on the Profile page.
  assert.doesNotMatch(profile, /aria-label="Member card"/);
  assert.doesNotMatch(profile, /<SectionTitle>Member card<\/SectionTitle>/);
});

test('the connect card genuinely rotates in 3D and swaps instantly under reduced motion', () => {
  assert.match(card, /export function RotatingConnectCard/);
  assert.match(card, /export function ConnectCardFront/);
  assert.match(card, /export function ConnectCardBack/);
  assert.match(card, /\[perspective:1000px\]/);
  assert.match(card, /\[transform-style:preserve-3d\]/);
  assert.match(card, /\[backface-visibility:hidden\]/);
  assert.match(card, /\[transform:rotateY\(180deg\)\]/);
  assert.match(card, /aria-pressed=\{flipped\}/);
  assert.match(card, /usePrefersReducedMotion\(\)/);
  assert.match(card, /reduceMotion \? \(/);
});

test('the connect card keeps its verified scan back, disclaimer and Share card action', () => {
  assert.match(card, /Scan to connect\./);
  assert.match(card, /Not an official GSU ID\. Independent student-built community\./);
  assert.match(profile, /handleShareCard/);
  assert.match(profile, />\s*Share card\s*</);
  assert.match(profile, /Flip card/);
  // Opening the sheet always starts on the front face.
  assert.match(profile, /setCardFlipped\(false\);\s*\n\s*setProfileSheet\('card'\)/);
});

test('the lock is documented where redesigns start', () => {
  assert.match(invariantsDoc, /rotating connect card/i);
  assert.match(invariantsDoc, /must not\s+sit inline|not inline/i);
  assert.match(readme, /docs\/product-invariants\.md/);
});
