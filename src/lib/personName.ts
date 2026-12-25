/** Titles people at GSU put before their name. Compared without the full stop. */
const TITLES = new Set([
  'dr', 'prof', 'professor', 'assoc', 'mr', 'mrs', 'ms', 'miss', 'engr', 'arc', 'barr', 'pharm',
  'surv', 'qs', 'tpl', 'rev', 'pastor', 'fr', 'sir', 'mal', 'malam', 'mallam', 'malama',
  'alh', 'alhaji', 'haj', 'hajia', 'hajiya', 'sheikh', 'imam', 'chief',
]);

const isTitle = (word: string) => TITLES.has(word.replace(/\./g, '').toLowerCase());

/**
 * The short form of a name, for tight places such as a chat preview.
 *
 *   "Ibrahim Sani"      → "Ibrahim"
 *   "Dr. Emeka Okafor"  → "Dr. Okafor"
 *
 * Taking the first word alone turned every lecturer into "Dr.".
 */
export function shortName(fullName: string | null | undefined, fallback = ''): string {
  const words = (fullName || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback;
  const nameAt = words.findIndex((word) => !isTitle(word));
  if (nameAt === -1) return words.join(' ');
  if (nameAt === 0) return words[0];
  return [...words.slice(0, nameAt), words[words.length - 1]].join(' ');
}
