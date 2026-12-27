# 09 · Tokens

Truth = the design's `index.css` plus the changes below. Build from tokens, never from sampled pixels (A-008).

## Colour (light / dark)

| Token | Light | Dark |
|---|---|---|
| `--bg` | #ffffff | #000000 |
| `--bg2` | #f2f2f7 | #000000 |
| `--card` | #ffffff | #1c1c1e |
| `--label` | #000000 | #ffffff |
| `--l2` | rgba(60, 60, 67, 0.62) | rgba(235, 235, 245, 0.62) |
| `--l3` | rgba(60, 60, 67, 0.3) | rgba(235, 235, 245, 0.3) |
| `--sep` | rgba(60, 60, 67, 0.16) | rgba(84, 84, 88, 0.55) |
| `--fill` | rgba(120, 120, 128, 0.12) | rgba(120, 120, 128, 0.24) |
| `--fill2` | rgba(120, 120, 128, 0.2) | rgba(120, 120, 128, 0.36) |
| `--bar` | rgba(250, 250, 252, 0.94) | rgba(24, 24, 26, 0.92) |
| `--acc` | #00875a | #2bd68c |
| `--accsoft` | rgba(0, 135, 90, 0.12) | rgba(43, 214, 140, 0.16) |
| `--gold` | #f5a300 | #ffc233 |
| `--pink` | #ff2d55 | #ff375f |
| `--blue` | #007aff | #0a84ff |
| `--indigo` | #5856d6 | #7d7aff |
| `--orange` | #ff9500 | #ff9f0a |
| `--red` | #ff3b30 | #ff453a |
| `--teal` | #19a7b8 | #40c8e0 |
| `--purple` | #af52de | #bf5af2 |
| `--green` | #34c759 | #30d158 |

**Changes (D-012):** `--l2` light = `rgba(60,60,67,.75)`; add `--red-text` = `#d70015` light / `#ff6961` dark; links use `--acc`; labels on `--green` fills are black.

## Font stack
`-apple-system, "SF Pro Text", "SF Pro Display", "InterV", system-ui, "Segoe UI", sans-serif` — letter-spacing -0.012em on the app root (A-001).

## Type sizes (measured across all screens)

| px | Uses | Status |
|---|---|---|
| 96 | 1 | display (keep) |
| 88 | 3 | snap to 96 |
| 84 | 1 | snap to 72 |
| 72 | 1 | display (keep) |
| 64 | 3 | display (keep) |
| 58 | 1 | snap to 56 |
| 56 | 3 | display (keep) |
| 48 | 2 | display (keep) |
| 44 | 5 | snap to 40 |
| 42 | 1 | snap to 40 |
| 40 | 6 | display (keep) |
| 36 | 2 | snap to 34 |
| 34 | 23 | scale |
| 32 | 9 | display (keep) |
| 30 | 11 | snap to 28 |
| 28 | 18 | scale |
| 26 | 36 | display (keep) |
| 24 | 31 | display (keep) |
| 22 | 46 | scale |
| 21 | 4 | snap to 22 |
| 20 | 30 | display (keep) |
| 19 | 15 | snap to 20 |
| 18 | 38 | snap to 17 |
| 17 | 128 | scale |
| 16 | 238 | scale |
| 15.5 | 4 | snap to 15 |
| 15 | 237 | scale |
| 14.5 | 4 | snap to 15 |
| 14 | 207 | snap to 13 |
| 13.5 | 20 | snap to 13 |
| 13 | 309 | scale |
| 12.5 | 26 | snap to 13 |
| 12 | 162 | scale |
| 11.5 | 9 | snap to 12 |
| 11 | 29 | scale |
| 10.5 | 4 | snap to 11 |
| 10 | 12 | snap to 11 |
| 9 | 5 | snap to 11 |
| 8 | 1 | snap to 11 |

## Radii (measured)

| px | Uses |
|---|---|
| 22 | 130 |
| 20 | 95 |
| 14 | 65 |
| 18 | 63 |
| 16 | 61 |
| 24 | 43 |
| 12 | 29 |
| 28 | 25 |
| 10 | 19 |
| 26 | 19 |
| 30 | 13 |
| 32 | 13 |
| 8 | 10 |
| 11 | 7 |
| 34 | 6 |
| 29 | 3 |
| 15 | 2 |
| 40 | 2 |
| 2 | 1 |
| 3 | 1 |
| 7 | 1 |
| 13 | 1 |
| 36 | 1 |
| 46 | 1 |
| 54 | 1 |
| 64 | 1 |

Canonical: cards 22, sheets 40 (floating, 8 inset), buttons full pill (52 / 44 / 32 high), media 22, avatars 50%. Other radii in use (10-32) are inner elements; keep as drawn.

## Contrast (computed)

| Pair | Ratio | Result |
|---|---|---|
| Secondary text --l2 (OLD .62) on white | 3.63:1 | fail |
| Secondary text --l2 (OLD .62) on --bg2 | 3.47:1 | fail |
| Secondary text --l2 (NEW .75) on white | 5.15:1 | pass |
| Secondary text --l2 (NEW .75) on --bg2 | 4.82:1 | pass |
| --l3 (.30) on white (never text) | 1.74:1 | not for text |
| --acc #00875a on white / white on --acc | 4.55:1 | pass |
| --blue #007aff as link text on white | 4.02:1 | fail |
| --red #ff3b30 as text on white | 3.55:1 | fail |
| --red-text #d70015 on white (NEW) | 5.38:1 | pass |
| White on --green #34c759 | 2.22:1 | fail |
| Black on --green #34c759 | 9.46:1 | pass |
| --gold #f5a300 as text on white | 2.07:1 | fail |
| --orange #ff9500 as text on white | 2.20:1 | fail |
| --indigo #5856d6 on white | 5.65:1 | pass |
| Dark --acc #2bd68c on black | 11.10:1 | pass |
| Dark --l2 on black | 6.79:1 | pass |
| Dark --l2 on --card #1c1c1e | 6.24:1 | pass |
| Dark --red-text #ff6961 on black (NEW) | 7.45:1 | pass |
| Agent's #86868B on white | 3.62:1 | fail |
| Agent's #5F6367 on white | 6.06:1 | pass |
