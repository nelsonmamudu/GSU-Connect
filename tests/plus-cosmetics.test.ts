import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_STYLES,
  PLUS_BADGES,
  PROFILE_FRAMES,
  PROFILE_THEMES,
  STICKER_PACKS,
  canUseCosmetic,
  catalogueFor,
  isCosmeticLocked,
  resolveActiveCosmetic,
} from '../src/lib/plusCosmetics';
import { monthlyShields } from '../src/lib/plusEntitlement';

test('Emerald is free and Sunset, Ocean and Midnight are Plus only', () => {
  const emerald = PROFILE_THEMES.find((theme) => theme.id === 'emerald');
  assert.ok(emerald);
  assert.equal(emerald.plusOnly, false);
  for (const id of ['sunset', 'ocean', 'midnight']) {
    const theme = PROFILE_THEMES.find((item) => item.id === id);
    assert.ok(theme, `${id} theme missing`);
    assert.equal(theme.plusOnly, true, `${id} must be Plus only`);
  }
});

test('a free user sees locked Plus themes and can still use Emerald', () => {
  const free = catalogueFor('theme', false);
  assert.equal(free.find((item) => item.id === 'emerald')?.locked, false);
  assert.equal(free.find((item) => item.id === 'sunset')?.locked, true);
  assert.equal(free.find((item) => item.id === 'ocean')?.locked, true);
  assert.equal(free.find((item) => item.id === 'midnight')?.locked, true);
  assert.equal(isCosmeticLocked(free[0], false) || false, false);
  assert.equal(canUseCosmetic(PROFILE_THEMES[0], false), true);
  assert.equal(canUseCosmetic(PROFILE_THEMES[1], false), false);
});

test('a Plus user unlocks every theme, frame, card style, sticker pack and badge', () => {
  for (const kind of ['theme', 'frame', 'card_style', 'sticker_pack', 'badge'] as const) {
    const options = catalogueFor(kind, true);
    assert.ok(options.length > 0, `${kind} catalogue is empty`);
    assert.ok(options.every((item) => item.locked === false), `${kind} has a locked item for Plus`);
  }
  const freeThemes = catalogueFor('theme', false);
  assert.ok(freeThemes.some((item) => item.locked));
});

test('Gold, Aurora and Flame frames are Plus only; Plain and Department stay free', () => {
  for (const id of ['gold', 'aurora', 'flame']) {
    const frame = PROFILE_FRAMES.find((item) => item.id === id);
    assert.ok(frame);
    assert.equal(frame.plusOnly, true);
  }
  for (const id of ['plain', 'department']) {
    const frame = PROFILE_FRAMES.find((item) => item.id === id);
    assert.ok(frame);
    assert.equal(frame.plusOnly, false);
  }
});

test('Midnight, Sunrise and Gold card styles are Plus only; Emerald stays free', () => {
  assert.equal(CARD_STYLES.find((item) => item.id === 'emerald')?.plusOnly, false);
  for (const id of ['midnight', 'sunrise', 'gold']) {
    assert.equal(CARD_STYLES.find((item) => item.id === id)?.plusOnly, true);
  }
});

test('some sticker packs and badges are Plus only', () => {
  assert.ok(STICKER_PACKS.some((item) => !item.plusOnly));
  assert.ok(STICKER_PACKS.some((item) => item.plusOnly));
  assert.ok(PLUS_BADGES.length > 0);
  assert.ok(PLUS_BADGES.every((item) => item.plusOnly));
});

test('losing Plus falls back to the free theme, frame and card style', () => {
  assert.equal(resolveActiveCosmetic('theme', 'sunset', false)?.id, 'emerald');
  assert.equal(resolveActiveCosmetic('theme', 'sunset', true)?.id, 'sunset');
  assert.equal(resolveActiveCosmetic('frame', 'gold', false)?.id, 'plain');
  assert.equal(resolveActiveCosmetic('card_style', 'midnight', false)?.id, 'emerald');
  assert.equal(resolveActiveCosmetic('card_style', 'gold', true)?.id, 'gold');
});

test('Plus gets 2 streak shields each month and free gets none', () => {
  assert.equal(monthlyShields(true), 2);
  assert.equal(monthlyShields(false), 0);
});
