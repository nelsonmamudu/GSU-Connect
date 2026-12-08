/**
 * UK English pluralisation and human-friendly zero-count copy helpers.
 *
 * Avoids awkward bare "0 <noun>" strings ("0 online", "0 upcoming", "0 votes")
 * and singular/plural mismatches ("1 votes", "1 unread messages").
 */
export function pluralise(
  count: number,
  singular: string,
  plural = `${singular}s`,
  zero?: string,
): string {
  if (count === 0 && zero !== undefined) return zero;
  const formatted = count.toLocaleString('en-GB');
  return `${formatted} ${count === 1 ? singular : plural}`;
}

export function formatOnlineCount(count: number): string {
  return count <= 0
    ? 'No one active right now'
    : `${count.toLocaleString('en-GB')} online`;
}
