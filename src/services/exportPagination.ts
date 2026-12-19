/** Collect pages until the server returns a short page; never hide page errors. */
export async function collectExportPages<T>(load: (from: number, to: number) => Promise<T[]>, size = 500): Promise<T[]> {
  if (!Number.isInteger(size) || size < 1) throw new Error('Invalid export page size');
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const page = await load(from, from + size - 1);
    rows.push(...page);
    if (page.length < size) return rows;
  }
}
