-- Point push_dispatch() at the push-send function.
--
-- Run this in the Supabase SQL editor (project ref wctkyqydjoepgmlhfsiw) after:
--   1. push-send is deployed, and
--   2. its PUSH_FUNCTION_TOKEN secret is set.
--
-- Replace both placeholders first. The token must be the *same* random string
-- given to the function; the URL is the function's own address.
--
-- The SQL editor runs one statement per call, so this file is deliberately a
-- single statement. While these secrets are missing, push_dispatch() returns 0
-- and the in-app inbox keeps working.

select vault.create_secret(
         'https://wctkyqydjoepgmlhfsiw.supabase.co/functions/v1/push-send',
         'push_function_url',
         'pg_net target for push_dispatch()'
       ),
       vault.create_secret(
         '<PUSH_FUNCTION_TOKEN>',
         'push_function_token',
         'Bearer token the push-send function expects from the database'
       );

-- Rotating either value later (a separate statement each, because create_secret
-- refuses a name that already exists):
--
-- select vault.update_secret(
--          (select id from vault.secrets where name = 'push_function_token'),
--          '<NEW_TOKEN>',
--          'push_function_token'
--        );
