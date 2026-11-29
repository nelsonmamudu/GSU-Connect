# gsuconnect.com cutover

## Current status (2026-11-22, after DNS setup)

- Vercel confirmed DNS is correctly configured, with both recommended apex A records and no conflicts. A subsequent HTTPS fetch successfully loaded the GSU Connect welcome page.
- Owner supplied a Turnstile screenshot showing `gsuconnect.com`, the old Vercel hostname and localhost. Owner reported completion; saving the widget and successful live captcha validation have not been independently tested.
- Updated Supabase Auth Site URL to `https://gsuconnect.com`; retained new/old domain and local-development redirect allowlist entries. The API response confirms the new Site URL.
- Updated the Supabase Edge Function `APP_URL` secret to `https://gsuconnect.com`; connector reported success. Newly generated password-reset, recovery and staff-email links are configured for the new origin; actual delivery and completion still require testing.
- Owner screenshots confirmed domain authentication and the verified `support@gsuconnect.com` sender with green DKIM/DMARC checks. Updated the Edge Function `BREVO_SENDER_EMAIL` secret to that address; connector reported success. No MX/email DNS changes were made by the agent.
- Fixed the separate password-reset `ALLOWED_APP_ORIGINS` secret to include `https://gsuconnect.com,https://gsu-connect.vercel.app`. The previous secret digest matched the old origin alone, which blocked the newly configured APP_URL before email delivery.
- Owner subsequently confirmed receipt of a reset email after requesting it with an account ID. The screenshot confirms inbox delivery, not the full sender address, successful password change, or email-identifier lookup behavior.
- Remaining: full mobile sign-in and email-link completion tests, sender-header verification, investigation of email-identifier reset lookup, general mailbox inbound/outbound tests, and Android rebuild/distribution. Do not interpret a successful page fetch or one delivered email as certification of all flows.

## Initial preparation on 2026-11-22 (historical)

- Attached `gsuconnect.com` to the existing Vercel `gsu-connect` production project (not a new project or database).
- Vercel reports ownership verified, but DNS misconfigured. Ownership verification is not proof that the website or TLS is ready.
- Added `https://gsuconnect.com` and `https://gsuconnect.com/**` to Supabase Auth's redirect allowlist. Kept the existing Vercel and local development entries.
- Kept the live Auth Site URL at `https://gsu-connect.vercel.app` until DNS, HTTPS and Turnstile work on the new domain. No production APP_URL or Brevo sender change was made.
- Updated all public support links/address displays to `support@gsuconnect.com`, including pre-signup policies, the status gate and profile.
- Prepared the Capacitor server URL for the custom domain. Existing installed APKs are unchanged; do not distribute a newly built APK until the domain is ready.
- Left Android application IDs and synthetic login addresses ending in `@gsuconnect.app` unchanged: these are internal identifiers, not public contact addresses. Changing them would risk account/app compatibility.

## Registrar DNS (owner action)

The Vercel connector cannot modify Northwest/external DNS. Keep the current nameservers and edit only web-hosting records. Vercel reported `ns1.hosting.businessidentity.llc` and `ns2.hosting.businessidentity.llc`.

At the registrar's DNS screen, configure root/apex records:

| Type | Name | Value |
| --- | --- | --- |
| A | @ | 216.198.79.1 |
| A | @ | 64.29.17.1 |

These were Vercel's rank-1 IPv4 recommendations when checked. Recheck Vercel's domain settings before applying if its recommendation changes. Replace conflicting root web A/AAAA records if present; do not remove unrelated subdomain records.

**Keep all MX and email-related TXT/CNAME records** (SPF, DKIM, DMARC, mailbox verification). Do not change nameservers or add a root CNAME, since that can disrupt the newly created mailbox. No `www` domain has been attached.

## Complete after DNS propagates

1. Check Vercel domain configuration is no longer misconfigured, HTTPS certificate is valid, and the intended production app loads on `https://gsuconnect.com`.
2. In Cloudflare Turnstile, add `gsuconnect.com` to the hostname allowlist for the widget used by both the frontend and Supabase Auth. Keep the old hostname during transition. Test signup/sign-in/reset captcha on the new origin.
3. Update Supabase Auth Site URL to `https://gsuconnect.com`, retaining both origins in the redirect allowlist during transition.
4. Set `ALLOWED_APP_ORIGINS=https://gsuconnect.com,https://gsu-connect.vercel.app` alongside the Supabase Edge Function secret `APP_URL=https://gsuconnect.com` for password-reset, recovery-email and staff-email links. Verify newly generated links use the new domain and can finish successfully, including logged-out/mobile round trips. Do not expose any keys in chat or Git.
5. Verify `support@gsuconnect.com` (preferably authenticate `gsuconnect.com` with Brevo's supplied DNS records) in Brevo before setting the Edge Function secret `BREVO_SENDER_EMAIL=support@gsuconnect.com`. Preserve the working sender until verified. Do not guess SPF/DKIM values or create a second SPF record. Built-in Supabase Auth SMTP was not configured at inspection; configuring it is separate from the custom functions' Brevo API sender.
6. Test mailbox inbound/outbound delivery, then test real reset/recovery/staff messages and reply handling. Mailbox creation alone does not verify transactional delivery.
7. Rebuild and distribute the Android APK with the prepared Capacitor URL after web checks pass. Existing installations still use their embedded old URL.
8. Consider a permanent old-host redirect only after existing APK/API behavior is tested. Do not redirect API endpoints blindly. Users may need to sign in again on the new origin because browser storage does not migrate between domains.

## Rollback

Keep the old Vercel domain available during migration. If new-origin authentication/email links fail, retain or restore Auth Site URL and Edge Function APP_URL to `https://gsu-connect.vercel.app`. Do not delete accounts or change internal login-address mappings. Mail sender rollback must use the prior verified sender, not a guessed address.

## Local validation

TypeScript lint and production build passed. The targeted pre-signup policies/support render test passed with the new mailto address. The full launch-scope suite passed 7/10: the same three failures (entry copy, deferred-table loading flags, notification copy) were reproduced against the unchanged base commit. No live email, DNS/TLS, new-origin captcha, or browser sign-in test has been certified by these checks.
