import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * Locked product invariant (docs/product-invariants.md §1):
 * the rotating connect card must never be removed or flattened in a redesign.
 * It opens from the member card and "Open connect card" action, rotates in 3D
 * between front and back, honours reduced motion, and stays shareable.
 */

const profile = readFileSync(new URL('../src/components/ProfileView.tsx', import.meta.url), 'utf8');
const card = readFileSync(new URL('../src/components/ConnectCard.tsx', import.meta.url), 'utf8');
const invariantsDoc = readFileSync(new URL('../docs/product-invariants.md', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('Profile member card and Open connect card action open the 3D sheet', () => {
  assert.match(profile, /import \{ RotatingConnectCard \} from '\.\/ConnectCard';/);
  assert.match(profile, /setProfileSheet\('card'\)/);
  assert.doesNotMatch(profile, /action="My card"/);
  assert.match(profile, /Open connect card/);
  const memberCard = profile.indexOf('aria-label="Member card"');
  const openCardAction = profile.indexOf('Open connect card', memberCard);
  const stats = profile.indexOf('aria-label="Profile statistics"');
  assert.ok(memberCard >= 0 && openCardAction > memberCard && stats > openCardAction);
  assert.match(profile, /open=\{profileSheet === 'card'\}/);
  assert.match(profile, /title="My connect card"/);
  assert.match(profile, /<RotatingConnectCard/);
  // Final §7.15 inline green/gold Member card hero previews identity and opens
  // the sheet — it never flattens away the rotating card.
  assert.match(profile, /aria-label="Member card"/);
  assert.match(profile, /GSU Connect · Member/);
  // The static-only ConnectCardFront must not replace RotatingConnectCard on Profile.
  assert.doesNotMatch(profile, /<ConnectCardFront/);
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

test('the connect card keeps its verified share back, disclaimer and Share card action', () => {
  assert.match(card, /Share to connect\./);
  assert.doesNotMatch(card, /Scan to connect\./, 'no scanner exists, so the card must not promise one');
  assert.match(card, /Not an official GSU ID\. Independent student-built community\./);
  assert.match(profile, /handleShareCard/);
  assert.match(profile, />\s*Share card\s*</);
  assert.match(profile, /Flip card/);
  // Opening the sheet always starts on the front face.
  assert.match(profile, /setCardFlipped\(false\);\s*\n\s*setProfileSheet\('card'\)/);
});

test('the lock is documented where redesigns start', () => {
  assert.match(invariantsDoc, /rotating connect card/i);
  assert.match(invariantsDoc, /never replace or strand the 3D-flip sheet/i);
  assert.match(readme, /docs\/product-invariants\.md/);
});
