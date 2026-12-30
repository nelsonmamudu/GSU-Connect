import test from 'node:test';
import assert from 'node:assert/strict';
import { shortName } from '../src/lib/personName';

test('a plain name shortens to its first word', () => {
  assert.equal(shortName('Ibrahim Sani'), 'Ibrahim');
  assert.equal(shortName('  Amina   Bello Musa '), 'Amina');
  assert.equal(shortName('Halima'), 'Halima');
});

test('a title never stands alone as someone’s name', () => {
  assert.equal(shortName('Dr. Emeka Okafor'), 'Dr. Okafor');
  assert.equal(shortName('Prof Aisha Bello'), 'Prof Bello');
  assert.equal(shortName('Assoc. Prof. Musa Ibrahim Danladi'), 'Assoc. Prof. Danladi');
  assert.equal(shortName('Alhaji Sani'), 'Alhaji Sani');
});

test('names that only look like titles are left alone', () => {
  assert.equal(shortName('Drew Okoro'), 'Drew');
  assert.equal(shortName('Professional Studies'), 'Professional');
});

test('empty names use the caller’s fallback; a lone title is kept', () => {
  assert.equal(shortName('', 'member'), 'member');
  assert.equal(shortName(null, 'member'), 'member');
  assert.equal(shortName(undefined), '');
  assert.equal(shortName('Dr.'), 'Dr.');
});
