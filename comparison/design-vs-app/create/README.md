# Chapter 07 — the camera and the edit studio (153–169)

Captured from the running app against the local Supabase double
(`comparison/tools/create/batch-create.mjs`), mirroring the feed batch driver.

All fifteen screens are **Always-dark** in the design, so each row is one
six-panel sheet: the design in light and dark, then the real build at 375 and
320, light and dark — every row paints the same dark surface in both themes.

## Layout

| dir | contents |
|-----|----------|
| `design/` | the design plates, `<id>.png` (light) and `<id>-dark.png` (dark), 780×1688 |
| `app/` | the app captures at 375 and 320, light and dark (`<row>-<id>-<width>[-dark].png`), plus `<row>-<id>.png` (the 375 light capture used as the row's middle cell) |
| `sheet/` | the six-panel sheets, `<row>-<id>-sheet.png` (2076×754) |

## The fifteen rows

| # | design id | row | what it is |
|---|-----------|-----|------------|
| 153 | `create-camera` | 153-create-camera | the camera door — full-bleed viewfinder, recording timer, mode chips, capture control |
| 154 | `cam-tools` | 154-cam-tools | the camera's tool row — flip, flash, timer, grid, aspect, settings |
| 155 | `edit-text` | 155-edit-text | overlay text on the frame — fonts, colour, size, alignment |
| 156 | `edit-stickers` | 156-edit-stickers | sticker presets as a bottom sheet over the frame |
| 157 | `edit-draw` | 157-edit-draw | freehand draw — brush, eraser, highlighter, undo, redo |
| 160 | `edit-music` | 160-edit-music | song picker as a bottom sheet, picked-track strip |
| 161 | `edit-crop` | 161-edit-crop | crop overlay — aspect ratios, rotate |
| 162 | `create-multi` | 162-create-multi | multi-capture — strip above the shutter, thumbnail row |
| 163 | `gallery-albums` | 163-gallery-albums | the frame's source picker — album list with counts |
| 164 | `video-trim` | 164-video-trim | trim view — scrubber, handles, range readout |
| 165 | `clip-tools` | 165-clip-tools | the clip's action row — mute, speed, loop, draw-on, delete |
| 166 | `clip-recording` | 166-clip-recording | the live recording surface — indicator, timer, pause, stop |
| 167 | `clip-review` | 167-clip-review | the review surface — play/retake, trim entry, post/discard |
| 168 | `create-video` | 168-create-video | the video capture door — record button, timer, mode chips |
| 169 | `create-captured` | 169-create-captured | the edit hub — captured frame with the edit rail above it |

## The viewfinder

No capture in this chapter depends on `getUserMedia`. The viewfinder and clip
surfaces are drawn with the design's own photo asset (`public/photos/p1..p12.jpg`)
as a background-cover div, mirroring the renderer's `Photo` primitive. This is a
stated departure: the chapter is the door and the edit studio, not the camera
driver, so the frame is the design's plate as a cover rather than a live feed.

## Rebuilding

```bash
# design plates (design renderer on :3111)
node comparison/tools/signup/design2.mjs <id>
node comparison/tools/signup/design2.mjs <id> &dark

# app captures (app dev server on :3023, mock Supabase on :54322)
BASE=http://127.0.0.1:3023/ MOCK_URL=http://127.0.0.1:54322 \
  node comparison/tools/create/batch-create.mjs all

# six-panel sheets
python3 comparison/tools/signup/sheet.py \
  design/<id>.png design/<id>-dark.png \
  app/<row>-<id>-375.png app/<row>-<id>-375-dark.png \
  app/<row>-<id>-320.png app/<row>-<id>-320-dark.png \
  sheet/<row>-<id>.png

# PDF
python3 comparison/design-vs-app/build.py /tmp/s.html
node comparison/design-vs-app/build.mjs /tmp/s.html comparison/design-vs-app/design-vs-app.pdf
```

The CURATED entries for all fifteen rows live in `comparison/design-vs-app/build.py`.
