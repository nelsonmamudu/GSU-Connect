# Feature status

One row per feature that exists in this repository. The switch key is the
shared key in `src/config/featureRegistry.ts` and `public.feature_flags`.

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

- The client registry is `src/config/featureRegistry.ts`. Its defaults are the
  current values above and act as the fallback when the server cannot be reached.
- `src/config/featureFlags.ts` reads the switches at runtime through the
  `app_feature_flags` RPC after sign-in. A change on the server needs no rebuild.
- Screens use the `FeatureGate` component or the `useFeatureFlag` /
  `isFeatureEnabled` helpers from the same store.
- Admins change switches in Admin → Features. The server checks `is_admin()`
  in `admin_set_feature_flag` and in the registry guard.
- The server registry check is `phase1_private.assert_feature_registry()` in
  `supabase/migrations/20261332_switch_registry.sql`. `tests/feature-registry.test.mjs`
  fails if the client keys and the server keys drift apart.
