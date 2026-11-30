-- Reconcile department course lengths with the curated list the app ships.
--
-- Every row in public.departments was seeded as 4 years — including Medicine,
-- Pharmacy, Law, Nursing and Architecture — so dept_duration() under-reported
-- the length of every long course. That value feeds straight into
-- grad_year_for() and level_label(), which derive a cohort's graduation year and
-- displayed level, so a 5-year student was handed a graduation year one session
-- too early and every level-based chat room would have been labelled a year off.
--
-- The source of truth is DEFAULT_GSU_DEPARTMENTS in src/types.ts. This migration
-- brings the table back in line with it: 16 five-year courses and Medicine at
-- six years. Everything else stays at four.

update public.departments d
set duration_years = v.years
from (values
  ('Agricultural Economics', 5),
  ('Agricultural Extension', 5),
  ('Agriculture', 5),
  ('Animal Science', 5),
  ('Fisheries & Aquaculture', 5),
  ('Horticulture & Landscape Management', 5),
  ('Soil Science', 5),
  ('Nursing', 5),
  ('Architecture', 5),
  ('Building Technology', 5),
  ('Estate Management', 5),
  ('Quantity Surveying', 5),
  ('Law', 5),
  ('Common & Islamic Law', 5),
  ('Pharmacy', 5),
  ('Science Laboratory Technology', 5),
  ('Medicine', 6)
) as v(name, years)
where lower(btrim(d.name)) = lower(btrim(v.name))
  and d.duration_years is distinct from v.years;

-- Anyone stored at a numeric level keeps that level but may need a new
-- graduation year, because the maths that produced it has changed. Cohort
-- labels ("Class of YYYY") are deliberate and are left alone.
do $$
declare r record; v_grad int;
begin
  for r in
    select id, level, department, grad_year
    from public.profiles
    where level ~ '^[0-9]{1,3}$'
      and btrim(coalesce(department, '')) <> ''
  loop
    v_grad := public.grad_year_for(r.level, public.dept_duration(r.department), public.session_end_year());
    if v_grad is not null and v_grad is distinct from r.grad_year then
      update public.profiles set grad_year = v_grad where id = r.id;
    end if;
  end loop;
end $$;
