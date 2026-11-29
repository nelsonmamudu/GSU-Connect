# Edge function configuration, CORS and typecheck scope

Phase 0, step 8. What was wrong, what changed, and what still has to happen in
the dashboard before a deploy.

## What was wrong

**CORS was open on every function.** All three browser-facing functions
(`password-reset`, `recovery-email`, `staff-email`) answered with
`Access-Control-Allow-Origin: *`. That tells *any* page on the internet it may
read the response. For a function that issues password-reset mail, or one that
binds a recovery address to the calling account, that is the wrong default: a
page a student happens to be visiting can call the function from their browser
and read the result.

`password-reset` runs with `verify_jwt: false` by necessity — it has to work for
a signed-out user — so CORS was the only thing standing between that endpoint and
arbitrary third-party pages.

**A secret existed for this and was never used for it.** `ALLOWED_APP_ORIGINS` is
already set on the project and is already parsed by `password-reset`, but only to
validate the *redirect* in reset links. Its own header comment describes it as a
list of "comma-separated exact HTTPS origins (no wildcards or paths)".

**Nothing described how the functions were deployed.** There was no
`supabase/config.toml`, so each function's `verify_jwt` was whatever was last
clicked in the dashboard. The deployed values are:

| function | `verify_jwt` | why |
| --- | --- | --- |
| `password-reset` | `false` | must work for a signed-out user; it does its own Turnstile + rate limits |
| `recovery-email` | `true` | caller is already signed in |
| `staff-email` | `true` | caller is already signed in |

`verify_jwt` only proves the caller *has* a token, so each function still
identifies the caller and checks `active_app_session` itself. That stays.

**The edge functions were not typechecked.** `tsconfig.json` excluded
`supabase/functions`, but four tests imported files under it, so a handful of
edge files were dragged back into the app program — reporting errors against DOM
libs and no Deno globals — while the rest were never checked at all. The worst of
both outcomes.

## What changed

### `supabase/functions/_shared/cors.ts` (new)

One policy, resolved per request:

- exact `https` origins from `ALLOWED_APP_ORIGINS` (wildcards, `http`, paths and
  credentials in the secret are ignored, not trusted)
- this project's own Vercel hosts — production alias plus branch/deployment
  previews, scoped to team `nelsongmamudu-4506` so no other account can claim a
  matching name
- `http://localhost` / `http://127.0.0.1` for local development only

An unrecognised origin gets **no** `Access-Control-Allow-Origin` header. The
browser then blocks the response; the function's own auth still rejects the
request, so this is a second lock, never the only one.

`Vary: Origin` is set on every reply, allowed or not — without it a denial could
be cached and served to a legitimate origin.

The policy is applied **once at the serve boundary** (`withCorsPolicy`) rather
than at each of the eighteen reply sites, and it *replaces* any header the
handler set. The handlers still contain their own `Access-Control-Allow-Origin`
values; the boundary overwrites them, so no reply can leak the old wildcard.

`OPTIONS` returns `204` with no body — the browser only reads the headers.

### Wiring

Each function's `Deno.serve(...)` now wraps its handler:

```ts
Deno.serve(
  withCorsPolicy(handler, {
    allowedOrigins: () => parseAllowedOrigins(Deno.env.get('ALLOWED_APP_ORIGINS')),
  })
);
```

`password-reset` also lost its inline `OPTIONS` branch, which is now handled by
the wrapper before the handler runs.

### `supabase/config.toml` (new)

Pins `verify_jwt` per function to what is deployed today, so a CLI deploy cannot
quietly change who can call each one. It also records the few storage/auth
settings the app depends on, and nothing secret.

### Typecheck split

| command | scope |
| --- | --- |
| `npm run lint` | app + `npm run lint:functions` |
| `npm run lint:functions` | `tsconfig.functions.json`: `supabase/functions/**` and the four tests that exercise them |

`tsconfig.functions.json` understands Deno's globals (`@types/deno`) and the
`jsr:` specifier, which npm's TypeScript cannot resolve on its own — a one-line
`declare module` in `_shared/jsr-modules.d.ts` points it at the
`@supabase/supabase-js` types already installed for the app.

`tsconfig.json` keeps excluding `supabase/functions` **and** the four tests that
import it, so the two programs no longer overlap.

This caught a real defect immediately: the new CORS import was missing from
`password-reset/index.ts`, which the old setup could not see.

## Verification

- `npm run lint` — app and edge both clean.
- `npm run test:cors` — 12/12: parsing rejects wildcards/paths/credentials; the
  app origins and this team's previews pass; lookalike hosts
  (`gsuconnect.com.evil.example`, `gsu-connect.vercel.app.evil.example`,
  `http://gsu-connect.vercel.app`), `*`, `null` and a missing header all fail;
  loopback works and `http://` to a public host does not; preflight returns 204
  without running the handler; the wrapper strips an existing `*`; and no
  function source contains a wildcard origin, with `config.toml` agreeing with the
  deployed `verify_jwt` values.
- `npm run test:entry` — 60/60. One assertion was updated deliberately: it pins
  the exact secret reads for a password-reset request, and CORS now reads
  `ALLOWED_APP_ORIGINS` once per request.
- Deliberately broke a type in `_shared/cors.ts` and confirmed
  `lint:functions` fails; restored and confirmed clean.
- `test:launch-scope` still reports its three known pre-existing copy failures,
  identical on `main`.

## Before this is deployed

1. **`ALLOWED_APP_ORIGINS` must cover every origin the app is served from.** It
   currently holds the production origins. Add the custom domain if it is not
   there, or sign-in flows break with a CORS error rather than an obvious failure.
2. **Preview deployments** are covered by the built-in pattern. If the Vercel team
   is ever renamed, pass a `pattern` to `withCorsPolicy` — do not widen the
   allowlist.
3. **Deploy all three functions together.** A partially deployed fleet is fine
   (the old ones still work) but the point is that all three stop answering `*`.
4. Verify one real round trip per function from the deployed origin: request a
   password reset signed out, confirm a recovery address signed in, confirm a
   staff email signed in.

Rolling back is a redeploy of the previous version; nothing here is a migration.
