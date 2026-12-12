# Screenshot tour

> The refreshed dual-book workflow (executable prototype + current app),
> safe preview host, current mobile navigation, coverage limits and GitHub
> publication are documented in [docs/interface-tours](../docs/interface-tours/README.md).
> The commands below describe the historical single-book workflow.

The full-interface tour in `GSU-Connect-interface-tour.pdf` is produced by these
scripts. They drive the real app in headless Chromium, so every frame is an
actual component rendering actual state — not a rebuilt mock.

## What runs

| Piece | File | Role |
| --- | --- | --- |
| Supabase double | `qa-harness/mock-supabase.mjs` | Answers the REST, Auth, Storage and Edge Function routes the browser SDK calls, with realistic fixture data. Persona is switched at runtime. |
| Tour | `scripts/capture-app-tour.mjs` | Walks the nine chapters and writes `qa-tour/*.png` plus `manifest.json`. |
| Edge states | `qa-harness/capture-signup-final.mjs` | The one state a signed-in persona cannot reach: the post-sign-up completion card. The pending/rejected/suspended gates are captured in chapter 2 by switching the mock persona. |
| Extended states | `qa-harness/capture-tour-extras.mjs` | Captures normal-viewport click paths for Calendar, Focus Room, Search, settings, profile sheets, attachment drafts, Create and staff tools. Re-runs replace its own manifest entries. |
| PDF | `scripts/make-tour-pdf.mjs` | Renders the manifest into the captioned, paginated report. |
| PDF check | `qa-harness/pdf-preview.mjs` | Renders given pages of the PDF back to PNG, for reviewing pagination. |

## Running it

```bash
# 1. Local Supabase double (terminal 1)
node qa-harness/mock-supabase.mjs            # 127.0.0.1:54321

# 2. The app (terminal 2) — .env.local must point at the double
npm run dev                                   # 0.0.0.0:3000

# 3. Capture, then build the report (terminal 3)
npm run capture:tour           # chapters 1–9
npm run capture:tour:states    # sign-up completion, suspended gate
node qa-harness/capture-tour-extras.mjs # current search, focus, calendar, settings and draft dialogs
npm run capture:tour:shrink    # print-scale JPEGs (keeps the PDF ~8 MB)
npm run capture:tour:pdf       # writes GSU-Connect-interface-tour.pdf
```

Keep the order: `capture:tour:states` appends the step-2/3 frames to the
manifest, and a re-run of `TOUR_ONLY=entry` replaces all chapter-1 frames — so
after any partial re-shoot of chapters 1 or 2, re-run `capture:tour:states`
before `capture:tour:shrink` or the step-3 frames drop out of the report.

The shrink step is not optional if the PDF is going to be shared: printing the
full 2× captures produces an ~18 MB file, while the `qa-tour/web` copies bring it
down to roughly 8 MB. `capture:tour:pdf` picks them up automatically when
`qa-tour/web` exists.

A single chapter can be re-shot with `TOUR_ONLY=chats`, `TOUR_ONLY=campus,me`,
and so on; the manifest merges the result into what is already there.

### Browser

`CHROMIUM_PATH` selects the binary (default `/tmp/chromium`). In this sandbox
that binary comes from `@sparticuz/chromium`, which needs the NSS libraries it
ships in `al2023.tar.br`:

```bash
node -e "const {brotliDecompressSync}=require('zlib'),fs=require('fs');fs.writeFileSync('/tmp/al2023.tar',brotliDecompressSync(fs.readFileSync('node_modules/@sparticuz/chromium/bin/al2023.tar.br')))"
tar -xf /tmp/al2023.tar -C /tmp/al2023
export LD_LIBRARY_PATH=/tmp/al2023/lib
```

## Conventions

- **`.env.local`** holds a fake anon key. The app needs *some* value for
  `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` to boot.
- **The double checks the fixture password.** `Campus123` signs in; anything
  else gets the GoTrue `invalid_credentials` error, so the wrong-credentials
  frame is real. The busy frame is captured by holding the token request open
  with `page.route` — if you re-shoot chapter 1, keep that route logic.
- **Tall screens** are captured by growing the window to the height of the
  content, so the fixed header and tab bar stay at the top and bottom of the
  frame. Auth screens pin an `h-[100dvh]` column with an inner `overflow-y-auto`,
  so their scroll container is measured too (anything under `.auth-rise`).
  The PDF slices anything over 2400px into labelled parts.
- **Overlays** (sheets, dialogs) are captured at normal viewport height, because
  they are anchored to the window.
- **Nothing is committed**: `qa-tour/` and the generated PDFs are ignored.
  The one exception is `docs/interface-tour.pdf`, which is the published copy.

## Output

`qa-tour/manifest.json` is the source of truth for the report:

```json
{ "chapter": "3 · Chats", "file": "03-06-chat-group", "title": "Group conversation",
  "description": "…", "tags": ["chats", "conversation"] }
```

Captions live here, not in the PDF script, so re-running one chapter updates
only its own pages.

## What the tour cannot cover

Live voice or video calls, real push delivery, realtime updates arriving
mid-conversation, Backblaze B2 uploads, and the native Android shell. Those need
a second device or the live network.
