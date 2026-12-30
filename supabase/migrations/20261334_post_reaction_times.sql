-- When the reactions on a post happened, so the app can tell a HOT post from a
-- merely popular one.
--
-- The HOT chip is a velocity rule, not a total: a post is hot while it keeps
-- pulling reactions — fifteen or more inside six hours — and the chip goes as
-- soon as it drops below that. Comments and views never count.
--
-- post_reaction_counts() (20261318) answers with a lifetime total per emoji, and
-- a total cannot say whether those reactions arrived in the last hour or last
-- term. So this function returns the timestamps and nothing else: no user id,
-- no emoji, no post text. The caller counts them with the same window and the
-- same threshold it uses to draw the chip (src/lib/hotPosts.ts), which keeps
-- both numbers in one place instead of duplicating them here.
--
-- The window is an argument for the same reason: the client owns the constant.
-- Guards: approved accounts only, and only posts the caller may read — the same
-- can_read_confession() predicate that gates the post itself, so a muted or
-- moderated post never leaks its reaction rhythm either.

create or replace function public.post_reaction_times(
  p_posts uuid[],
  p_window_minutes integer
)
returns table (post_id uuid, reacted_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if p_window_minutes is null or p_window_minutes < 1 then
    raise exception 'The window must be at least one minute';
  end if;

  return query
    select r.post_id, r.created_at
    from public.post_reactions r
    where r.post_id = any(coalesce(p_posts, '{}'::uuid[]))
      and r.created_at > now() - make_interval(mins => p_window_minutes)
      and r.created_at <= now()
      and public.can_read_confession(r.post_id);
end
$function$;

comment on function public.post_reaction_times(uuid[], integer) is
  'Reaction timestamps inside a window, for posts the caller may read: no user id and no emoji, so it can only ever answer "how fast", never "who".';

revoke all on function public.post_reaction_times(uuid[], integer) from public, anon;
grant execute on function public.post_reaction_times(uuid[], integer) to authenticated;
