# Safe owner-arranged staging founder test

Do not disable the owner-binding guard, change `phase1_private.app_owner`, impersonate a real account, or use production. An owner who controls the existing staging founder account should run this in a private staging session; never share the access token in chat or a ticket.

1. Confirm the endpoint and connected account are staging `rdtlgmxlvhpxfhnadfoq`, and confirm the staging founder account is approved and unexpired. Sign in normally to create a real, active staging session.
2. Create a fresh synthetic staging author, post and anonymous comment with no real user data. Record only their generated IDs locally. The test author must not be the founder.
3. Using the founder's own session, list confession reports and anonymous-comment review and verify their projections do not include author identifiers. Call each reveal with `credible_threat`; check the returned synthetic author and one matching audit row per call, containing the founder ID and reason. Check that NULL and `other` reasons fail and create no audit record.
4. Test an expired/revoked founder session and a separate ordinary user session: list, review and both reveals must be denied. Do not revoke another person's real session.
5. Remove the synthetic post, comment, reports and author; remove the test-only audit rows with the owner-authorized staging maintenance procedure if policy permits. Confirm counts are zero, without deleting unrelated audit evidence. Record pass/fail, date and migration version, not tokens or personal data.

The isolated PGlite tests already prove logic using mocked identity predicates; staging non-founder denial was tested with a rolled-back synthetic account. The positive staging flow and actual audit tables remain unverified until this owner-arranged test is completed.
