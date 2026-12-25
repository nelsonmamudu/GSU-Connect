# Chapter 13 — projector mode (screen 394)

| # | File | What to look at |
|---|------|-----------------|
| 01 | `01-projector-light.png` | Full black screen at 375 px: `CSC 301 · CHECK IN` at the top, the giant green code, the QR code in a white card, and `gsuconnect.com/live · New code in Ns` at the foot. |
| 02 | `02-projector-dark.png` | Dark theme — identical, because the projector is always black. |
| 03 | `03-projector-320.png` | 320 px: the same layout, the code scaled to the ring. |

The screen is rendered through `OverlayPortal` so it covers the whole viewport
instead of being clipped into the sheet that opened it. Tapping shows the small exit
control; Escape and the Android back gesture also leave. A `wakeLock` is requested
while it is open and released on unmount, and a refused or missing lock is ignored.

The QR was verified by decoding the screenshot above:

```
$ node /tmp/qrcheck/decode.mjs comparison/design-vs-app/checkin/projector/01-projector-light.png
https://gsuconnect.com/live?c=CSC%20301
```

`/live` is handled by `App.tsx` (pathname check in the deep-link effect) so the link
works without a query-string router, and `vercel.json` rewrites `/live` to
`/index.html` so the path itself resolves on Vercel. Both the projector and the QR
sit behind the `class_checkin` switch.
