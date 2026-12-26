# Noto Emoji — colour SVG pack

- **Source:** [googlefonts/noto-emoji](https://github.com/googlefonts/noto-emoji), folder `2D/svg`
- **Pinned commit:** `3f09871afd5de7289104b2feb6192f5c196af32a`
- **Files:** 3,750 `emoji_uXXXX.svg` (41.7 MB)
- **Licence:** SIL Open Font License, Version 1.1 — see `LICENSE.txt` in this folder
- **Credit:** “Noto Emoji, Copyright 2013 Google LLC, licensed under the SIL Open Font License 1.1.”

Files are served as-is from this folder. Their names are the codepoints of the
emoji they draw (`emoji_u1f44d_1f3fd.svg` is 👍🏽), so `src/lib/notoEmoji.ts`
builds the URL from the stored Unicode key instead of shipping a table of 3,750
paths. Labels and search tags come from Unicode CLDR annotations, generated into
`src/data/noto-emoji/manifest-*.json`.

The pack contains no regional-indicator flags: those live in the upstream
repository's `third_party/region-flags`, which is not part of `2D/svg`. A flag
key therefore falls back to the text glyph in `NotoEmoji`.
