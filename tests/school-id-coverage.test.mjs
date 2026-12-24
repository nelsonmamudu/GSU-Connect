import test from 'node:test';
import assert from 'node:assert/strict';
import { replayChain } from '../supabase/tests/chain/run-chain.mjs';

test('every public and phase1_private base table has school_id and its index', async () => {
  const { db } = await replayChain();
  try {
    const tables = await db.query(`
      select schemaname, tablename
        from pg_tables
       where schemaname in ('public', 'phase1_private')
       order by schemaname, tablename
    `);
    assert.ok(tables.rows.length > 0, 'the replay must contain app tables');

    const missing = [];
    for (const { schemaname, tablename } of tables.rows) {
      const column = await db.query(
        `select a.attnotnull, pg_get_expr(d.adbin, d.adrelid) as default_expr
           from pg_attribute a
           join pg_class c on c.oid = a.attrelid
           join pg_namespace n on n.oid = c.relnamespace
           left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
          where n.nspname = $1 and c.relname = $2
            and a.attname = 'school_id' and a.attnum > 0 and not a.attisdropped`,
        [schemaname, tablename]
      );
      if (column.rows.length === 0) {
        missing.push(`${schemaname}.${tablename}: missing school_id column`);
        continue;
      }
      const row = column.rows[0];
      if (!row.attnotnull) missing.push(`${schemaname}.${tablename}: school_id is nullable`);
      if (!/^'gsu'::text$/.test(row.default_expr || '')) {
        missing.push(`${schemaname}.${tablename}: school_id default is ${row.default_expr}`);
      }

      const indexName = `${tablename}_school_id_idx`;
      const index = await db.query(
        `select 1
           from pg_index i
           join pg_class idx on idx.oid = i.indexrelid
           join pg_class tbl on tbl.oid = i.indrelid
           join pg_namespace n on n.oid = tbl.relnamespace
           join pg_attribute a on a.attrelid = tbl.oid and a.attnum = any(i.indkey)
          where n.nspname = $1 and tbl.relname = $2
            and idx.relname = $3 and a.attname = 'school_id'`,
        [schemaname, tablename, indexName]
      );
      if (index.rows.length === 0) {
        missing.push(`${schemaname}.${tablename}: missing index ${indexName} on school_id`);
      }
    }

    assert.deepEqual(missing, [], `school_id coverage failures:\n${missing.join('\n')}`);
  } finally {
    await db.close();
  }
});

test('current_school_id falls back to gsu for missing, malformed or invalid claims', async () => {
  const { db } = await replayChain();
  try {
    const current = async () => (await db.query('select public.current_school_id() as id')).rows[0].id;

    await db.exec(`select set_config('request.jwt.claims', '', false)`);
    assert.equal(await current(), 'gsu');

    await db.exec(`select set_config('request.jwt.claims', 'not-json', false)`);
    assert.equal(await current(), 'gsu');

    await db.exec(`select set_config('request.jwt.claims', '[1,2]', false)`);
    assert.equal(await current(), 'gsu');

    await db.exec(`select set_config('request.jwt.claims', '{"school_id":"Not A Slug!"}', false)`);
    assert.equal(await current(), 'gsu');

    await db.exec(`select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000000"}', false)`);
    assert.equal(await current(), 'gsu');

    await db.exec(`select set_config('request.jwt.claims', '{"school_id":"gsu"}', false)`);
    assert.equal(await current(), 'gsu');

    await db.exec(`select set_config('request.jwt.claims', '{"school_id":"other-school"}', false)`);
    assert.equal(await current(), 'other-school');
  } finally {
    await db.close();
  }
});
