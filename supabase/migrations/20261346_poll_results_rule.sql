-- Chapter 04, rows 85 and 90/91: when a poll's results become visible.
--
-- The app's rule today is hard-coded: no percentage before you vote, and "Final
-- results" only after close. The design's p.85 frame shows percentages while the
-- poll is still open, so the rule has to be data, not a constant in a component.
--
-- Three values, and the default keeps the app's current behaviour:
--   after_vote  — percentages appear once the viewer has voted (today, and the
--                 stricter reading of the design);
--   always      — percentages are live for everyone while the poll is open, which
--                 is what p.85 draws (row 85);
--   after_close — nothing but the count line until the close time passes.
--
-- RLS: no new policies. The column is readable wherever the post is readable —
-- the option to hide results cannot itself leak a result, because the tallies
-- stay in the app's existing poll path. Writing the rule is an author action and
-- rides on the confessions author-update policy added in 20261343.
alter table public.confessions
  add column if not exists poll_results_rule text not null default 'after_vote'
    check (poll_results_rule in ('after_vote', 'always', 'after_close'));
