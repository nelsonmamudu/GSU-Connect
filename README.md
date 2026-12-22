# GSU Connect

An independent, student-built community for Gombe State University students to
connect with classmates, find notices and share study materials.

> GSU Connect is not affiliated with, endorsed by, or operated by Gombe State
> University. It is not an official GSU service.

## Stack

- **Frontend:** React 19 + TypeScript + Vite, Tailwind CSS 4, `motion` for animation.
- **Backend:** Supabase (Postgres + Row Level Security, Auth, Edge Functions).
- **Media:** Backblaze B2 private bucket, written via short-lived presigned URLs
  minted by `/api/media/presign` and served through the Cloudflare Worker on
  `media.gsuconnect.com`. See [docs/b2-media-migration.md](docs/b2-media-migration.md).
- **Hosting:** Vercel (static build + serverless `api/` routes).
- **Mobile:** Capacitor Android shell that loads the app's own bundled build
  (`dist/`); `capacitor.config.ts` sets no server URL, so the APK never depends on
  the live website and updates only when a new build is installed.

## Run locally

**Prerequisites:** Node.js 20+.

1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env.local` and fill in the keys you need. The
   minimum for the app to boot is `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`.
3. Run the dev server:
   `npm run dev` (serves on `http://0.0.0.0:3000`)

`.env.example` also lists the server-only secrets (Supabase service role, cron
secret, Brevo sender, B2 keys, Turnstile secret). Those must never be prefixed
with `VITE_`, because that prefix ships them to the browser bundle.

## Checks

| Command | What it covers |
| --- | --- |
| `npm run lint` | `tsc --noEmit` over the app source |
| `npm run build` | Production Vite build |
| `npm run test:entry` | Entry, funnel, audit-regression and Phase 1 access suites |
| `npm run test:launch-scope` | Launch-scope render/source assertions |
| `npm run test:media` | Upload routes, media Worker and B2 script tests |
| `npm run test:all` | Lint plus the main suite set |

Several suites talk to a live Supabase project and are meant to be run against
staging, not production.

## Repository layout

```
src/            React app (components/, services/, lib/, utils/, types.ts)
api/            Vercel serverless routes (presign, cleanup)
supabase/       Migrations, Edge Functions, SQL test scripts
android/        Capacitor Android shell
tests/          Node/tsx test suites
docs/           Design notes, runbooks and launch checklists
scripts/        Operational helper scripts
```

## Documentation

Start with [docs/product-invariants.md](docs/product-invariants.md) for locked
product signatures that no redesign may remove (including the rotating connect
card on Profile), [docs/before-launch-checklist/](docs/before-launch-checklist/) for
the launch gate, and [docs/phase1-rollout.md](docs/phase1-rollout.md) for the
current access-model rollout.

## Support

`support@gsuconnect.com` — the address is defined once in
`src/lib/constants.ts`.
