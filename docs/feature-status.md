# Feature status

One row per feature that exists in this repository. The switch key is the
shared key in `src/config/features.ts` and `public.feature_flags`.

| Feature | Status | Switch key | Current value |
| --- | --- | --- | --- |
| Moments | Launch | `moments` | On |
| Gist confessions | Launch | `confessions` | On |
| Class check-in | Launch | `class_checkin` | On |
| Marketplace | Built behind a flag | `marketplace` | Off |
| Rides and errands | Built behind a flag | `rides_errands` | Off |
| Anonymous comments | Built behind a flag | `anonymous_comments` | Off |
| Voice calls | Built behind a flag | `voice_calls` | Off |

## How switches work

- The one client registry is `src/config/features.ts`. Its defaults are the
  current values above and act as the fallback when the server cannot be reached.
- `src/lib/featureFlags.ts` reads the live switches through the
  `feature_flags_public` RPC after sign-in. A change on the server needs no rebuild.
- Screens use `useFeature` / `featureEnabled` from `src/lib/featureFlags.ts`,
  or the `FeatureGate` component.
- Admins change switches in Admin → Features. The server checks `is_admin()`
  in `admin_set_feature_flag` and in the registry guard.
- The server registry check is `phase1_private.assert_feature_registry()` in
  `supabase/migrations/20261332_switch_registry.sql`. `tests/feature-registry.test.mjs`
  fails if the client keys and the server keys drift apart.
