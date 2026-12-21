-- 20261318_saved_posts_reactions_mutes.sql
--
-- Saved posts, post reactions and mutes move from the device into the
-- signed-in account, so they survive clearing app data and follow the user
-- to a new phone. The local copies stay only as an offline mirror; the
-- server is now the truth.
--
-- Three small tables, all with row level security on and owner-only
-- policies: a row is visible only to the user it belongs to, so nobody can
-- read another person's saved posts, reactions or mute list. Plain table
-- access under those policies is enough for the writes; only two reads need
-- a function, because both must answer for other people without naming
-- them:
--
--   * post_reaction_counts returns just a number per post and emoji. It
--     never returns a user id, so counts cannot be turned into "who reacted
--     with what". It answers only for posts the caller may already read.
--   * trending_topics reads the post text itself, which no client may do
--     directly (the body lives inside a JSON envelope in content), and
--     returns only short topic strings. It reads a post only when the
--     caller could read that post, so a term can never come from a post
--     outside the caller's scope.
--
-- Mute hiding is folded into public.can_read_confession, the one predicate
-- every Pulse reader already calls (see 20261254): a muted person's posts
-- stop being readable, so the feed and search get quiet at once. Anonymous
-- rows still carry author_id on the server, so a muted person's whispers
-- go quiet too, without ever revealing who wrote them. The reply and
-- comment readers below drop a muted person's comments the same way, so
-- the counts still match what the thread shows. Chat messages never pass
-- through any of this, so a muted person's messages still arrive normally.
--
-- ROLLBACK: drop the three tables, the two new functions, and restore
-- public.can_read_confession to its 20261257 body.

begin;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.saved_posts (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.confessions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table if not exists public.post_reactions (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.confessions(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table if not exists public.muted_users (
  user_id uuid not null references auth.users(id) on delete cascade,
  muted_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, muted_user_id),
  constraint muted_users_not_self check (user_id <> muted_user_id)
);

create index if not exists saved_posts_user_id_idx on public.saved_posts (user_id, created_at desc);
create index if not exists post_reactions_post_id_idx on public.post_reactions (post_id, emoji);
create index if not exists muted_users_user_id_idx on public.muted_users (user_id, created_at desc);

alter table public.saved_posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.muted_users enable row level security;

revoke all on public.saved_posts from public, anon;
revoke all on public.post_reactions from public, anon;
revoke all on public.muted_users from public, anon;

grant select, insert, delete on public.saved_posts to authenticated;
grant select, insert, update, delete on public.post_reactions to authenticated;
grant select, insert, delete on public.muted_users to authenticated;

-- Owner-only access. There is deliberately no select policy that shows
-- anyone else's rows: reaction counts come from the aggregate function
-- below, which is the only door that answers for other people, and it
-- answers with numbers only.
create policy "saved posts are private to their owner"
  on public.saved_posts
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "post reactions are private to their owner"
  on public.post_reactions
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "mutes are private to their owner"
  on public.muted_users
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and user_id <> muted_user_id);

-- Realtime only ever delivers rows the policy already allows, so these
-- stay the owner's own rows; enabling it lets a second device refresh.
alter publication supabase_realtime add table public.saved_posts, public.post_reactions, public.muted_users;

-- ---------------------------------------------------------------------------
-- 2. Reaction counts: numbers only, and only for posts the caller may read
-- ---------------------------------------------------------------------------

create or replace function public.post_reaction_counts(p_posts uuid[])
returns table (post_id uuid, emoji text, reaction_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    select r.post_id, r.emoji, count(*)::bigint as reaction_count
    from public.post_reactions r
    where r.post_id = any(coalesce(p_posts, '{}'::uuid[]))
      and public.can_read_confession(r.post_id)
    group by r.post_id, r.emoji;
end
$function$;

comment on function public.post_reaction_counts(uuid[]) is
  'How many people reacted to each post with each emoji. Counts only: no user id ever leaves this function, and a post answers only when the caller may read it.';

revoke all on function public.post_reaction_counts(uuid[]) from public, anon;
grant execute on function public.post_reaction_counts(uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Trending topics: real words from recent posts the caller may read
-- ---------------------------------------------------------------------------

create or replace function public.trending_topics(p_limit integer default 6)
returns table (term text, post_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 6), 1), 12);
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    with recent as (
      select c.id,
             coalesce(
               case
                 when c.content like '{"__gsu":1,%'
                   then c.content::jsonb ->> 'text'
               end,
               c.content
             ) as body,
             coalesce(c.poll_question, '') as poll_text
      from public.confessions c
      where c.status = 'approved'
        and c.created_at >= now() - interval '7 days'
        and (c.expires_at is null or c.expires_at > now())
        and public.can_read_confession(c.id)
    ), tokens as (
      select r.id as post_id, token.tok as word
      from recent r
      cross join lateral regexp_split_to_table(
        lower(r.body || ' ' || r.poll_text), '[^a-z0-9]+'
      ) as token(tok)
    ), course_codes as (
      select r.id as post_id,
             upper(m[1]) || ' ' || m[2] as word
      from recent r
      cross join lateral regexp_matches(
        upper(r.body || ' ' || r.poll_text),
        '\y(CSC|MTH|BIO|BCH|PHY|CHM|STA|ENG|GST|EDU|POL|SOC|ECO|ACC|BUS|LAW|MED|NUR|MLS|PSY|GEO|AGR|VET|MCB|PSB|SLM|CRP|HSM|INS|SLT|NAD|SLMD)\s+(\d{3})\y',
        'g'
      ) as m
    ), scored as (
      select word, count(distinct post_id)::bigint as posts
      from (
        select post_id, word
        from tokens
        where length(word) >= 4
          and word not in (
            'that','this','with','have','from','they','will','your','were','what','when','them',
            'then','than','there','been','more','some','into','over','under','about','should',
            'would','could','must','just','like','also','only','very','much','many','every',
            'each','other','another','because','before','after','again','still','even','make',
            'made','take','took','come','came','know','knew','think','want','wants','need',
            'needs','please','thanks','thank','today','yesterday','tomorrow','people','person',
            'students','student','school','university','something','anything','nothing',
            'going','does','did','done','being','were','have','has','had','are','is','was',
            'were','for','and','the','you','your','our','ours','all','any','off','out','now',
            'day','days','week','time','get','got','getting','see','saw','say','said','one',
            'two','three','four','five','six','seven','eight','nine','ten','first','last',
            'new','good','best','well','sure','really','much','way','ways','thing','things',
            'lot','lots','bit','little','big','small','long','short','right','left','keep',
            'let','lets','try','tried','help','helps','work','works','working','class',
            'classes','exam','exams','test','tests','quiz','quizzes','lecture','lectures',
            'course','courses','department','faculty','level','year','years','room','rooms',
            'hall','campus'
          )
      union all
        select post_id, word
        from course_codes
      ) terms
      group by word
    )
    select s.word as term, s.posts as post_count
    from scored s
    where s.posts >= 2
    order by s.posts desc, s.word asc
    limit v_limit;
end
$function$;

comment on function public.trending_topics(integer) is
  'Most used words and course codes in the last 7 days of posts the caller may read. Returns short topic strings only, and nothing when recent activity is too small to name a topic.';

revoke all on function public.trending_topics(integer) from public, anon;
grant execute on function public.trending_topics(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Mute hiding inside the one visibility predicate
-- ---------------------------------------------------------------------------
--
-- 20261254 gave can_read_confession one definition and 20261257 kept that
-- body while widening its comment. This replaces the function with the same
-- body plus one clause: a post by a muted person is not readable. The
-- caller's own posts always pass, so muting never hides your own words.
-- Chat messages never call this function, so they still arrive normally.

create or replace function public.can_read_confession(p_post uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.confessions c
    where c.id = p_post
      and (
        public.is_admin()
        or c.author_id = (select auth.uid())
        or (
          public.is_approved()
          and c.status = 'approved'
          and (c.expires_at is null or c.expires_at > now())
          and not exists (
            select 1
            from public.muted_users m
            where m.user_id = (select auth.uid())
              and m.muted_user_id = c.author_id
          )
          and (
            c.audience = 'everyone'
            or (
              c.audience in ('dept', 'class')
              and coalesce(
                nullif(btrim(c.author_department), ''),
                (select pa.department from public.profiles pa where pa.id = c.author_id)
              ) = (
                select p.department from public.profiles p where p.id = (select auth.uid())
              )
            )
          )
        )
      )
  );
$function$;

comment on function public.can_read_confession(uuid) is
  'True when the signed-in account may read this post, including its audience scope and the caller''s own mutes. Used by the confessions policy and by every post reader and writer — polls, replies, upvotes, reports, anonymous comments and their counts — so the rule has one definition.';

revoke all on function public.can_read_confession(uuid) from public;
grant execute on function public.can_read_confession(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Comments by a muted person stay hidden, and counts match the thread
-- ---------------------------------------------------------------------------
--
-- Hiding the post is not enough: a muted person can still reply under
-- someone else's post. These four readers gain the same one-clause mute
-- test on the comment author. Bodies are the current ones from 20261254
-- and 20261257 with that clause added; nothing else changes. Writers are
-- untouched: mute is a viewing choice, not a block, so a muted person can
-- still reply and the muting user simply never sees it.

create or replace function public.post_reply_counts(p_posts uuid[])
returns table (post_id uuid, reply_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select c.post_id, count(*)::bigint as reply_count
  from phase1_private.confession_comments c
  join public.confessions p
    on p.id = c.post_id
   and p.post_as = 'named'
   and p.status = 'approved'
  where public.is_approved()
    and c.status = 'approved'
    and public.can_read_confession(c.post_id)
    and not exists (
      select 1
      from public.muted_users m
      where m.user_id = (select auth.uid())
        and m.muted_user_id = c.author_id
    )
    and c.post_id = any(coalesce(p_posts, '{}'::uuid[]))
  group by c.post_id;
$function$;

create or replace function public.list_post_replies(p_post uuid)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  author_id uuid,
  author_name text,
  author_role text,
  author_department text,
  like_count bigint,
  liked_by_me boolean,
  mine boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if phase1_private.named_reply_post(p_post) is null then
    raise exception 'This post is not open for replies';
  end if;
  if not public.can_read_confession(p_post) then
    raise exception 'This post is not open for replies';
  end if;
  return query
    select c.id,
           c.body,
           c.created_at,
           p.id as author_id,
           p.full_name as author_name,
           p.role as author_role,
           p.department as author_department,
           (select count(*) from phase1_private.post_reply_likes l where l.reply_id = c.id)::bigint as like_count,
           exists(
             select 1 from phase1_private.post_reply_likes l
             where l.reply_id = c.id and l.user_id = auth.uid()
           ) as liked_by_me,
           (c.author_id = auth.uid()) as mine
    from phase1_private.confession_comments c
    join public.profiles p on p.id = c.author_id and p.status = 'approved'
    where c.post_id = p_post
      and c.status = 'approved'
      and not exists (
        select 1
        from public.muted_users m
        where m.user_id = auth.uid()
          and m.muted_user_id = c.author_id
      )
    order by c.created_at asc, c.id asc;
end;
$function$;

create or replace function public.list_anonymous_comments(
  p_post uuid,
  p_before_time timestamptz default null,
  p_before_id uuid default null
)
returns table (
  id uuid,
  body text,
  status text,
  created_at timestamptz,
  alias text,
  parent_id uuid,
  parent_alias text,
  mine boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if not public.can_read_confession(p_post) then return; end if;
  return query
    with base as (
      select c.id, c.body, c.status, c.created_at, c.author_id, c.parent_id
      from phase1_private.confession_comments c
      where c.post_id = p_post and c.status = 'approved'
        and not exists (
          select 1
          from public.muted_users m
          where m.user_id = auth.uid()
            and m.muted_user_id = c.author_id
        )
    ), firsts as (
      select b.author_id, min(b.created_at) as first_at from base b group by b.author_id
    ), ranked as (
      select f.author_id, row_number() over (order by f.first_at, f.author_id) as n from firsts f
    )
    select b.id, b.body, b.status, b.created_at, 'Anonymous ' || r.n::text,
           b.parent_id,
           case when pb.id is null then null else 'Anonymous ' || pr.n::text end,
           b.author_id = auth.uid()
    from base b
    join ranked r on r.author_id = b.author_id
    left join base pb on pb.id = b.parent_id
    left join ranked pr on pr.author_id = pb.author_id
    where (p_before_time is null or (b.created_at, b.id) < (p_before_time, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000'::uuid)))
    order by b.created_at desc, b.id desc
    limit 50;
end
$function$;

create or replace function public.confession_comment_counts(p_posts uuid[])
returns table (post_id uuid, approved_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    select c.post_id, count(*)::bigint
    from phase1_private.confession_comments c
    where c.post_id = any(p_posts) and c.status = 'approved'
      and public.can_read_confession(c.post_id)
      and not exists (
        select 1
        from public.muted_users m
        where m.user_id = auth.uid()
          and m.muted_user_id = c.author_id
      )
    group by c.post_id;
end
$function$;

revoke all on function public.post_reply_counts(uuid[]) from public, anon;
grant execute on function public.post_reply_counts(uuid[]) to authenticated;

revoke all on function public.list_post_replies(uuid) from public, anon;
grant execute on function public.list_post_replies(uuid) to authenticated;

revoke all on function public.list_anonymous_comments(uuid, timestamptz, uuid) from public, anon;
grant execute on function public.list_anonymous_comments(uuid, timestamptz, uuid) to authenticated, service_role;

revoke all on function public.confession_comment_counts(uuid[]) from public, anon;
grant execute on function public.confession_comment_counts(uuid[]) to authenticated, service_role;

notify pgrst, 'reload schema';

commit;
