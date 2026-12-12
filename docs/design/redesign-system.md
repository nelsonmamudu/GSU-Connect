# Redesign system (piece 1)

The one design layer for the GSU Connect redesign. Piece 1 builds the tokens and
the shared chrome; later pieces rebuild each screen's inner content against this
file.

The source of truth is the prototype interaction atlas
(`GSU-Connect-prototype-interaction-atlas.pdf`, 393×852 frames, chapters Tabs,
Chats, Campus, Explore, Create). Colours, radii, type sizes and spacing below
were sampled from those frames, not chosen from memory.

## Where things live

| What | File |
| --- | --- |
| Tokens, type ladder, surfaces, motion variables | `src/styles/system.css` |
| Glass material (the only file allowed to blur) | `src/styles/glass.css` |
| Base palette, fonts, existing radii and shadows | `src/styles/tokens.css` |
| Motion presets for the `motion` library | `src/components/system/motion.ts` |
| Chrome components, one import path | `src/components/system/index.ts` |
| Visual guardrails (type, glass budget, hit targets) | `scripts/check-*.mjs` |

`src/index.css` imports `system.css` after `tokens.css` and `glass.css`, so the
layer is available to every screen and both themes.

## Tokens

### Colour

Light values are sampled from the atlas. Dark values swap in `html.dark`, never
through `dark:` classes.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` / `--color-canvas` | `#F2F4F1` | `#070A08` | Screen canvas under the wash |
| `--surface` | `#FFFFFF` | `#151917` | Cards, bars, sheet bodies |
| `--sunken` | `#F4F6F3` | `#1D2220` | Wells, inputs, inset rows |
| `--ink` | `#0B0F0D` | `#F5F8F6` | Titles and primary text |
| `--ink-2` | `#3C4043` | `#B4BBB7` | Body text |
| `--ink-3` | `#596066` | `#949D98` | Subtitles, metadata, timestamps |
| `--line` | `rgba(60,60,67,.13)` | `rgba(255,255,255,.12)` | Hairlines |
| `--brand` | `#0A7A4F` | `#4BE0A0` | Tint text and icons |
| `--brand-fill` | `#0A7A4F` | `#0A7A4F` | Solid buttons and selected chips |
| `--ds-mint` | `#E8F2ED` | `#17231E` | Composer well, quiet panels |
| `--ds-mint-strong` | `#D9ECE3` | `#1E3029` | Avatar fallback, mint badge |
| `--ds-hero-from` → `--ds-hero-to` | `#16553F` → `#0B3D2E` | `#0F2A21` → `#071A14` | Deep green hero cards |
| `--gold` | `#F6B91A` | `#F6B91A` | Deadlines, streak |
| `--ds-pink` | `#FF2D55` | `#FF6482` | Avatar and category accent |
| `--ds-teal` | `#30B0C7` | `#4FD0E4` | Second accent |
| `--red` | `#FF3B30` | `#FF3B30` | System alerts and real unread counts |

Rules:

- Green is the only tint. Gold, pink and teal are accents on avatars, badges and
  category tiles; they never carry body text.
- Red means a system alert or a real unread count. Nothing decorative.
- Every text role clears WCAG AA on canvas, surface and mint in both themes
  (`tests/palette.test.ts`). Do not add a new text colour without that check.

### Type

One family: SF Pro on Apple, the platform sans elsewhere, Instrument Sans
offline. Sizes are iPhone points; the build's Dynamic Type hook multiplies each
px font-size by `--ts` exactly once.

| Class | Size / line / weight | Use |
| --- | --- | --- |
| `.ds-display` | 34 / 1.12 / 700, −0.02em | Root screen title |
| `.ds-title` | 28 / 1.16 / 700 | Pushed screen section title |
| `.ds-headline` | 22 / 1.22 / 700 | Sheet title, modal title |
| `.ds-card-title` | 17 / 1.3 / 600 | Card and row headline |
| `.ds-body` | 15 / 1.5 / 400 | Body copy, eyebrow greeting |
| `.ds-subtitle` | 15 / 1.35 / 400, ink-3 | One muted line under a title |
| `.ds-meta` | 13 / 1.3 / 500 | Metadata |
| `.ds-micro` | 11 / 1.2 / 600 | Badge counts, tab labels |

Tracking tightens as size grows. Serif stays limited to official notice
headlines and Whisper quotes (repo rule, enforced by `check:type`). Italic is
banned in UI copy.

### Spacing

4px base: `--ds-space-1` 4, `-2` 8, `-3` 12, `-4` 16, `-5` 20, `-6` 24, `-8` 32,
`-10` 40, `-12` 48, `-16` 64. Inside a control, 2 / 6 / 10 / 14 are also valid.
Screen gutters are 20px. A card's inner padding is 16 or 20px. Do not invent a
13px gap.

### Radius

| Token | Value | Use |
| --- | --- | --- |
| `--ds-radius-xs` | 8 | Tiny badge |
| `--ds-radius-sm` | 12 | Segmented thumb |
| `--ds-radius-control` | 14 | Inputs, selects |
| `--ds-radius-card` | 22 | Cards, inset groups |
| `--ds-radius-notice` | 24 | Official notice |
| `--ds-radius-hero` | 28 | Hero card, modal |
| `--ds-radius-sheet` | 38 | Bottom sheet |
| `--ds-radius-pill` | 999 | Buttons, chips, search, tab capsule |

One-line actions and fields are pills. A multi-line card is never a pill.

### Elevation

Three named tiers, nothing in between:

| Token | Use |
| --- | --- |
| `--ds-elevation-rest` | A content card: 0.5px hairline, no drop shadow |
| `--ds-elevation-raised` | Hero card, popover, detached button |
| `--ds-elevation-floating` | Sheet, modal, toast, tab capsule |

The `+` button uses `--ds-elevation-brand`, a soft green cast, not a glow.

### Material

`--ds-material-glass`, `--ds-material-glass-strong`, `--ds-material-edge`,
`--ds-material-highlight` alias the real glass tokens in `tokens.css`. The blur
itself lives only in `glass.css`, because `check:perf` fails any
`backdrop-filter` outside that file and caps it at four variants.

Fallbacks, all already enforced:

- low-RAM or slow frames (`html[data-perf="low"]`) → opaque surface, no blur;
- Lite mode (`html[data-lite="on"]`) → no sheen, glass kept;
- reduced transparency (OS or Settings) → opaque surface, wash off;
- no `backdrop-filter` support → opaque surface;
- increase contrast → opaque surface with `--line-strong` edges.

Never put a content card on glass. Never nest glass in glass beyond the allowed
shell → sheet → popover stack.

### Motion

| Token | Value | Use |
| --- | --- | --- |
| `--ds-dur-instant` | 120ms | Press feedback |
| `--ds-dur-quick` | 180ms | Colour and background changes |
| `--ds-dur-base` | 260ms | Chips, small entrances |
| `--ds-dur-settle` | 340ms | Sheet settle-back after a cancelled drag |
| `--ds-dur-push` | 420ms | Pushed screen |
| `--ds-ease-out` | `cubic-bezier(.22,1,.36,1)` | Anything that informs |
| `--ds-ease-liquid` | `cubic-bezier(.3,1.2,.5,1)` | Anything that lands |
| `--ds-ease-push` | `cubic-bezier(.2,.9,.25,1)` | Push and pop |

Motion rules:

1. Feedback starts on pointer-down, never on release.
2. Springs start from the current on-screen value and carry velocity. A drag
   that reverses must not jump.
3. Default spring is critically damped (`bounce: 0`). Bounce only after a flick.
4. Animate `transform` and `opacity` only. Do not animate blur; it re-blurs every
   frame on an old Android.
5. Enter and exit along the same path. A sheet that rises must fall.
6. Reduced motion collapses every spring. The global rule in `index.css` handles
   CSS; `motionFor()` and `usePrefersReducedMotion()` handle JS. The fallback is
   a cross-fade of at most 150ms, never a slide.
7. Nothing loops. No ambient motion (repo guard bans wallpaper motion).

Presets: `springLand`, `springSheet`, `springMomentum`, `fade`, plus
`motionFor(momentum)` and `staggerDelay(index)`.

## Components

All chrome is imported from `src/components/system`:

```ts
import { AppHeader, GlassTabBar, Card, Button, Sheet, PersonRow } from '../system';
```

| Component | Implementation | Notes |
| --- | --- | --- |
| `AppHeader` | `shell/ScreenHeader.tsx` | 34px large title, muted subtitle, glass capsule for search/bell, green avatar; compact variant for pushed screens. Handles the collapse at 30px of scroll. |
| `GlassTabBar` | `shell/TabBar.tsx` | Floating capsule, 4 destinations, active tint pill, real red unread count, detached raised `+`. Minimises to 52px on scroll. 44px targets. |
| `Sheet` | `ui/Glass.tsx` (`GlassSheet`) | Drag to dismiss with velocity, Android back, focus trap, safe-area footer. |
| `Modal` | `system/Modal.tsx` | Centred 420px task dialog, Escape and back dismiss through the shared stack. |
| `Button` | `ui/Button.tsx` | Primary, secondary, gray, outline, ghost, danger, glass; 44px minimum. |
| `Input` | `ui/Input.tsx` | 48px, 16px text so iOS does not zoom. |
| `Card` | `ui/Card.tsx` | 22px, solid, hairline, no shadow. |
| `ListRow` / `ListGroup` | `ui/ListGroup.tsx` | 52px settings row, 30px icon tile, trailing value or toggle. |
| `PersonRow` | `system/PersonRow.tsx` | 56px avatar row with time and badge, or a detail line. |
| `AvatarBadge` | `system/AvatarBadge.tsx` | Round avatar, real count badge or presence dot, outside the circle. |
| `Chip`, `ChipRow`, `GlassSegmented` | `ui/Chip.tsx`, `ui/Glass.tsx` | Selected chip fills green; segmented control has one gliding thumb. |
| `SearchField` | `system/SearchField.tsx` | 44px pill, magnifier, clear button, no duplicate label. |
| `EmptyState` | `ui/EmptyState.tsx` | Icon tile, one title, one sentence, one action. |
| `ToastProvider` / `useToast` / `InlineToast` | `system/Toast.tsx` | Confirms something that already happened. Above the tab bar, announced politely, auto-dismisses. |

Icons: `lucide-react` at 1.8 stroke, round caps (set globally in `index.css`).
`unslop-ui`: list actions keep icons; destinations get a chevron, not a
pictogram.

## What uses it now (piece 1 scope)

The shell chrome applies to every route:

- **Pulse, Chats, Campus, Explore** — `AppHeader` (large title, greeting/date
  eyebrow, muted subtitle, glass capsule, green avatar) and `GlassTabBar`.
- **Every pushed screen** — `AppHeader` compact variant, back circle, shared
  sheet and overlay stack. The tab bar slides away on immersive routes.
- **Create sheet and all sheets** — `GlassSheet` with the 38px material.
- **Signed-out, gates, admin, chat thread** — same canvas, wash and safe areas;
  their inner content is unchanged.

New in this piece and not yet placed on a screen: `SearchField`, `PersonRow`,
`AvatarBadge`, `Modal`, `ToastProvider` (mounted, no screen triggers it yet).
They are built here so pieces 2–6 do not each invent one.

## How later pieces use this

1. **Do not add colour, size, radius or timing values.** If a value is missing,
   add the token to `system.css` first and record it here.
2. Replace `text-[n]` + `font-*` pairs on a screen with the `ds-` class that
   matches its rank: one `.ds-display` per screen, `.ds-subtitle` directly under
   it, `.ds-card-title` inside cards, `.ds-meta` for metadata.
3. Replace ad-hoc cards with `Card`, ad-hoc rows with `PersonRow` or `ListRow`,
   ad-hoc search with `SearchField`, ad-hoc dialogs with `Sheet` or `Modal`.
4. Keep route names, copy, permissions and data flow exactly as they are. This
   is a visual and motion change only.
5. Leave the tab bar and header alone unless the prototype shows a real
   difference; both are now shared, so one edit changes every screen.
6. Run `npm run lint` (type, glass budget, hit targets, hooks) and `npm run
   build` before opening a PR. `test:design-guards`, `test:touch-targets` and
   `test:reduced-motion` cover this layer directly.

## Known gaps against the prototype

- **Icons.** The prototype uses SF Symbols; the app uses lucide at 1.8 stroke.
  The weight and caps match; a few glyph shapes differ.
- **Refraction.** The prototype's glass bends the backdrop slightly. The repo
  bans SVG displacement filters (`check:perf`), so glass is blur, saturation and
  a lit edge only.
- **Atmosphere.** The atlas backdrop is a raster wash; the app uses two radial
  gradients (`--wash`) plus the mint panels. Close, not pixel-identical.
- **Dynamic Island and status bar.** The atlas frames include the device chrome;
  the app keeps the safe-area insets instead.
- **Inner screens.** Piece 1 does not rebuild feed cards, compositors, chat
  bubbles or toolkits. They keep the older type utilities until pieces 2–6.
- **Toast.** Mounted but unused until a screen needs a confirmation.
