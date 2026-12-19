import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('proof paths are existing direct children of the applicant folder', async () => {
  const db = new PGlite();
  const uid='00000000-0000-4000-8000-000000000010';
  try {
    await db.exec(`create role authenticated; create role anon; create schema auth; create schema storage;
      create function auth.uid() returns uuid language sql stable as $$ select '${uid}'::uuid $$;
      grant usage on schema auth,storage to authenticated;
      create table public.profiles(id uuid,status text,id_card_path text);
      create table storage.objects(bucket_id text,name text);
      grant select on storage.objects to authenticated;
      grant select,insert,update on public.profiles to authenticated;
      insert into public.profiles values ('${uid}','pending',null);
      insert into storage.objects values ('id-cards','${uid}/proof.jpg'),('id-cards','${uid}/nested/proof.jpg'),('id-cards','${uid}/back\\slash.jpg'),('elsewhere','${uid}/wrongbucket.jpg');`);
    await db.exec(await readFile(new URL('../supabase/migrations/20261276_proof_path_validation.sql', import.meta.url), 'utf8'));
    await db.exec('create trigger proof_update before update of id_card_path on public.profiles for each row execute function public.guard_id_card_path(); create trigger proof_insert before insert on public.profiles for each row execute function public.guard_id_card_path_insert(); set role authenticated');
    await db.query('update public.profiles set id_card_path=$1', [`${uid}/proof.jpg`]);
    for (const path of [`${uid}/nested/proof.jpg`, `${uid}/back\\slash.jpg`, `${uid}/wrongbucket.jpg`, `${uid}//proof.jpg`, `${uid}/`, `/${uid}/proof.jpg`, `${uid}/../proof.jpg`, `00000000-0000-4000-8000-000000000020/proof.jpg`]) {
      await assert.rejects(db.query('update public.profiles set id_card_path=$1',[path]), undefined, path);
      await assert.rejects(db.query('insert into public.profiles values ($1,$2,$3)',[uid,'pending',path]), undefined, path);
    }
    await db.query('update public.profiles set id_card_path=null');
  } finally { await db.close(); }
});
