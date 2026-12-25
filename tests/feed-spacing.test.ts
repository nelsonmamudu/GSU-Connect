import test from 'node:test';
import assert from 'node:assert/strict';
import { enforceAnonSpacing, ANON_WINDOW } from '../src/lib/feedSpacing';

interface Post {
  id: string;
  anon: boolean;
}

const make = (pattern: string): Post[] =>
  pattern.split('').map((flag, index) => ({ id: `p${index}`, anon: flag === 'a' }));
const isAnon = (p: Post) => p.anon;
const atMostOnePerWindow = (posts: Post[], window = ANON_WINDOW) => {
  for (let i = 0; i + window <= posts.length; i += 1) {
    const slice = posts.slice(i, i + window);
    if (slice.filter((p) => p.anon).length > 1) return false;
  }
  return true;
};

test('keeps one anonymous post per six items for dense anonymous feeds', () => {
  const input = make('aaaaaaaaaaaa');
  const out = enforceAnonSpacing(input, isAnon);
  assert.ok(atMostOnePerWindow(out));
  assert.ok(out.length >= 1, 'at least one anonymous post survives');
  assert.equal(out.filter((p) => p.anon).length, Math.ceil(out.length / ANON_WINDOW));
});

test('never reorders named posts and never invents posts', () => {
  const input = make('nnannnnannnnannnnn');
  const out = enforceAnonSpacing(input, isAnon);
  assert.ok(atMostOnePerWindow(out));
  assert.deepEqual(
    out.filter((p) => !p.anon).map((p) => p.id),
    input.filter((p) => !p.anon).map((p) => p.id),
  );
  for (const post of out) assert.ok(input.includes(post));
});

test('the invariant holds for every pattern up to ten items', () => {
  for (let length = 0; length <= 10; length += 1) {
    for (let mask = 0; mask < 1 << length; mask += 1) {
      const input: Post[] = Array.from({ length }, (_, index) => ({
        id: `x${index}`,
        anon: (mask & (1 << index)) !== 0,
      }));
      const out = enforceAnonSpacing(input, isAnon);
      assert.ok(atMostOnePerWindow(out), `pattern ${length}/${mask}`);
      // Named posts survive untouched and in order.
      assert.deepEqual(
        out.filter((p) => !p.anon).map((p) => p.id),
        input.filter((p) => !p.anon).map((p) => p.id),
      );
    }
  }
});

test('new posts arriving at the top still respect the window', () => {
  const base = make('nannnnnnnnnnnna');
  const withNew = enforceAnonSpacing(base, isAnon);
  // A refresh prepends a new anonymous post and a new named post.
  const refreshed = [{ id: 'new-anon', anon: true }, { id: 'new-named', anon: false }, ...base];
  const out = enforceAnonSpacing(refreshed, isAnon);
  assert.ok(atMostOnePerWindow(out));
  assert.equal(out[0].id, 'new-anon', 'a fresh anonymous post may open the feed');
  assert.deepEqual(
    out.filter((p) => !p.anon).map((p) => p.id),
    refreshed.filter((p) => !p.anon).map((p) => p.id),
    'named order survives the insert',
  );
});

test('anonymous-only feeds collapse to one in six rather than blank the feed', () => {
  const out = enforceAnonSpacing(make('aaaaaa'), isAnon);
  assert.equal(out.length, 1);
});
