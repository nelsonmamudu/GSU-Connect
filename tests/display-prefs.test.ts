import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GLASS_LEVEL,
  applyDisplayPrefs,
  glassLevelValueText,
  readGlassLevel,
  readIncreaseContrast,
  readReduceMotion,
  readReduceTransparency,
  readTextScale,
  setGlassLevel,
  setIncreaseContrast,
  setReduceMotion,
  setReduceTransparency,
  setTextScale,
} from '../src/lib/displayPrefs';

function installMockDom(opts: { prefersMoreContrast?: boolean } = {}) {
  const store = new Map<string, string>();
  const styleMap = new Map<string, string>();
  const dataset: Record<string, string> = {};
  const listeners = new Map<string, Set<EventListener>>();

  const root = {
    dataset,
    style: {
      fontSize: '',
      setProperty: (k: string, v: string) => styleMap.set(k, v),
      getPropertyValue: (k: string) => styleMap.get(k) ?? '',
    },
  };

  let prefersContrast = Boolean(opts.prefersMoreContrast);

  const mockWindow = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    },
    matchMedia: (query: string) => ({
      matches: query === '(prefers-contrast: more)' ? prefersContrast : false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
    dispatchEvent: (ev: Event) => {
      for (const fn of listeners.get(ev.type) ?? []) fn(ev);
      return true;
    },
    addEventListener: (type: string, fn: EventListener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: EventListener) => {
      listeners.get(type)?.delete(fn);
    },
  };

  Object.defineProperty(globalThis, 'window', { value: mockWindow, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', {
    value: { documentElement: root },
    configurable: true,
    writable: true,
  });

  return {
    store,
    styleMap,
    dataset,
    setOsContrast: (v: boolean) => {
      prefersContrast = v;
    },
  };
}

test('glass level defaults to 55, clamps 0..100, persists non-default values, and applies --glass-level (0..1)', () => {
  const { store, styleMap } = installMockDom();

  assert.equal(DEFAULT_GLASS_LEVEL, 55);
  assert.equal(readGlassLevel(), 55);
  applyDisplayPrefs();
  assert.equal(styleMap.get('--glass-level'), '0.55');

  setGlassLevel(0);
  assert.equal(readGlassLevel(), 0);
  assert.equal(store.get('gsu_glass_level_v1'), '0');
  assert.equal(styleMap.get('--glass-level'), '0');
  assert.equal(glassLevelValueText(0), 'Clearer');

  setGlassLevel(100);
  assert.equal(readGlassLevel(), 100);
  assert.equal(store.get('gsu_glass_level_v1'), '100');
  assert.equal(styleMap.get('--glass-level'), '1');
  assert.equal(glassLevelValueText(100), 'Frosted');

  // Out-of-range inputs clamp cleanly.
  setGlassLevel(-25);
  assert.equal(readGlassLevel(), 0);
  setGlassLevel(180);
  assert.equal(readGlassLevel(), 100);

  // Invalid stored string falls back to the default (55).
  store.set('gsu_glass_level_v1', 'not-a-number');
  assert.equal(readGlassLevel(), 55);

  // Resetting to the default removes the storage key and re-applies it.
  setGlassLevel(55);
  assert.equal(store.has('gsu_glass_level_v1'), false);
  assert.equal(readGlassLevel(), 55);
  assert.equal(styleMap.get('--glass-level'), '0.55');
  assert.equal(glassLevelValueText(55), 'Balanced');
});

test('increase contrast inherits OS prefers-contrast: more until user stores explicit 1 or 0', () => {
  const { store, dataset, setOsContrast } = installMockDom({ prefersMoreContrast: true });

  // Unset in localStorage -> inherits OS prefers-contrast: more.
  assert.equal(readIncreaseContrast(), true);
  applyDisplayPrefs();
  assert.equal(dataset.increaseContrast, 'true');

  // User explicitly turns it OFF -> stored '0' suppresses OS media query.
  setIncreaseContrast(false);
  assert.equal(store.get('gsu_increase_contrast_v1'), '0');
  assert.equal(readIncreaseContrast(), false);
  assert.equal(dataset.increaseContrast, 'false');

  // User explicitly turns it ON -> stored '1' keeps it on even when OS preference turns off.
  setOsContrast(false);
  setIncreaseContrast(true);
  assert.equal(store.get('gsu_increase_contrast_v1'), '1');
  assert.equal(readIncreaseContrast(), true);
  assert.equal(dataset.increaseContrast, 'true');
});

test('text scale, reduce transparency, and reduce motion round-trip cleanly', () => {
  const { dataset, styleMap } = installMockDom();
  setTextScale(1.25);
  assert.equal(readTextScale(), 1.25);
  assert.equal(styleMap.get('--ts'), '1.25');
  assert.equal(dataset.textScale, 'xl');

  setReduceTransparency(true);
  assert.equal(readReduceTransparency(), true);
  assert.equal(dataset.reduceTransparency, 'true');

  setReduceMotion(true);
  assert.equal(readReduceMotion(), true);
  assert.equal(dataset.reduceMotion, 'true');
});
