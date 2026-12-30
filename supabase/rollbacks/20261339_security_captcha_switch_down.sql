-- Down for 20261339_security_captcha_switch.sql.
--
-- Removes the row and nothing else. The client registry still names the key, so
-- a missing row reads as "on" for an old client (the switch system's rule). That
-- is why this down file is only for rolling the whole batch back, never for
-- hiding the switch again — set `enabled = false` for that.
delete from public.feature_flags where key = 'security_captcha_enabled';
