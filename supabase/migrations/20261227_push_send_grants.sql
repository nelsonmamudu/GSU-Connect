-- push-send reads notifications and push_devices, then marks rows as pushed and
-- retires dead tokens. It runs with the service role, which bypasses row level
-- security but still needs ordinary table privileges: without these the PostgREST
-- call comes back 403 and the function fails before it ever reaches FCM.

grant select, update on public.notifications to service_role;
grant select, update on public.push_devices to service_role;
