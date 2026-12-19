-- Rate-limit identifiers must not survive deletion of the account. New table
-- was introduced in 20261278; validate before adding the cascade relationship.
alter table phase1_private.funnel_rate_limits
  add constraint funnel_rate_limits_user_fk foreign key (user_id)
  references auth.users(id) on delete cascade not valid;
alter table phase1_private.funnel_rate_limits validate constraint funnel_rate_limits_user_fk;
