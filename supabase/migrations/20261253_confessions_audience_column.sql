-- Narrowed post audience: enforce in the database, not the component.
--
-- strix-security flagged (CWE-602) that "My dept" / "My class" was written
-- inside the post's content envelope and checked only by the feed's
-- visiblePosts filter. Search, ?post= links, the post screen and a plain REST
-- select all bypassed it, so a post a student deliberately narrowed stayed
-- readable by every approved account — while the composer said it was "hidden
-- from the rest of campus".
--
-- The fix is the one the review asked for: the audience becomes real columns so
-- a row-level policy can filter on it, and the read policy applies the
-- department test. The client filter stays as defence in depth.

-- `author_department` already exists on this table and is what the feed reads,
-- so the policy uses it rather than growing a second, divergent copy.
alter table public.confessions
  add column if not exists audience text not null default 'everyone';

-- Only the two narrowed values plus the default are meaningful.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'confessions_audience_check'
  ) then
    alter table public.confessions
      add constraint confessions_audience_check
      check (audience in ('everyone', 'dept', 'class'));
  end if;
end $$;

-- Backfill from the legacy envelope marker so posts written before this
-- migration keep the audience their author chose. The marker lives in the
-- content JSON as "audience":"dept" / "audience":"class".
update public.confessions
   set audience = case
     when content like '%"audience":"dept"%' then 'dept'
     when content like '%"audience":"class"%' then 'class'
     else 'everyone'
   end
 where audience = 'everyone';

-- Older rows may predate the column; fill it from the author's profile so the
-- policy has something to compare against. Named posts only: an anonymous row
-- must never store the author's department, or the anonymity leaks (the table
-- already refuses it through confessions_author_department_named_only).
-- An anonymous post that carries a narrowed audience is resolved against the
-- author's profile inside public.can_read_confession(uuid), where the lookup
-- runs as the definer and does not depend on this column.
update public.confessions c
   set author_department = p.department
  from public.profiles p
 where p.id = c.author_id
   and c.post_as = 'named'
   and (c.author_department is null or btrim(c.author_department) = '');

-- Read policy: a narrowed post is readable by its author, by admins, and by
-- students in the same department. 'class' is treated as department scope for
-- the read policy because the row has no class column; the feed still narrows
-- it further to level, and the composer no longer promises more than that.
drop policy if exists "confessions read" on public.confessions;
create policy "confessions read" on public.confessions
  for select using (
    public.is_admin()
    or author_id = (select auth.uid())
    or (
      public.is_approved()
      and (status = 'approved')
      and (expires_at is null or expires_at > now())
      and (
        audience = 'everyone'
        or (
          audience in ('dept', 'class')
          and author_department is not null
          and author_department = (
            select p.department from public.profiles p where p.id = (select auth.uid())
          )
        )
      )
    )
  );
