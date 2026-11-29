# Liquid Glass, everywhere

`src/liquid-glass-everywhere.css` is the single, last-loaded layer that gives every
surface the same material. It is un-layered on purpose, so it beats Tailwind's
`@layer utilities` (`bg-sunken`, `bg-brand-subtle`, `bg-surface`, ...) without
editing hundreds of call sites.

## Tiers (thicker glass = deeper shadow, stronger lens)

| Tier | Used for | Look |
| --- | --- | --- |
| **Lens** | tab bar, headers, drawer, sheets, menus, segmented controls, chips | real SVG refraction via `GlassOptics` (Chromium / Android WebView), then frost; specular rim; deep float shadow |
| **Pane** | `glass-card`, `glass-panel`, `gx-card`, `gx-group`, `neo-tile`, `bg-surface` | frosted, legible, lit rim |
| **Well** | `glass-field`, `bg-sunken*` (inputs, selects, textareas, wells) | recessed glass: inner shadow, lit lip; fills with light and a brand ring on focus |

Tinted glass: primary (`bg-brand`, ink) and destructive buttons, `bg-brand-subtle`
chips and the state banners (`bg-success-bg`, `bg-danger-bg`, ...) tint the glass
rather than painting it opaque.

## Rules
- **No glass on glass.** A pane/well inside another glass surface keeps a thin
  tinted fill and drops its own backdrop blur.
- Overlays **materialise** (blur resolves to sharp) with an animation that never
  replaces an animation the element already has (`sheet-rise`, `animate-*`).
- The navigation drawer is an inset, floating, fully lit panel.
- Scrims soften and cool the page instead of blacking it out.

## Accessibility and fallbacks
- `prefers-reduced-transparency` / `prefers-contrast: more`: solid surfaces, no blur.
- `prefers-reduced-motion`: no materialise / press spring.
- No `backdrop-filter`: denser fills so text never sits on raw wallpaper.
- Safari / Firefox: SVG filters are not supported inside `backdrop-filter`, so
  `data-lens` is `off` and the same surfaces keep blur + saturation + specular rim.

## Lens targets
`src/components/GlassOptics.tsx` measures each target and builds a displacement
map per distinct geometry (pooled, capped at 28). `gx-tabbar`, `gx-sheet`,
`gx-chrome`, `gx-capsule` and `gx-seg` were added alongside the existing `glass-*`.

---

# Liquid Glass 26 (`src/liquid-glass-26.css`, `src/lib/glass26.ts`)

The last layer in the stack. It re-tunes the material against Apple's iOS 26 Liquid
Glass behaviour (WWDC25 "Meet Liquid Glass", HIG Materials) and adds the motion.

- **Wallpaper**: `public/wallpapers/fountain-light.jpg` / `fountain-dark.jpg`, drifting
  slowly behind `.gc-wp`. Swap the files (same names) to change the photos. Glass reads
  as glass only when there is saturated, moving colour behind it to bend.
- **Light mode**: clear glass (thin white veil), saturate + brightness lift, rim lit from
  the top-left, cool refracted tint on the lower inner lip, coloured (not grey) shadows.
- **Dark mode**: darker, bluer fills, a cool top-edge highlight and inner bloom, deeper
  shadows. Not an inversion of light mode.
- **Thickness**: bigger glass is denser (sheets, drawer), smaller glass is clearer.
- **Touch**: small controls swell and bloom with light under the finger, then spring back
  with overshoot; tabs squish and their icon pops; the selection pill is a little lens.
- **Scroll**: the tab bar shrinks to icon-only while scrolling down, expands on scroll up
  or touch; top chrome and the tab bar get denser with a deeper shadow when content is
  scrolled beneath them (Apple's adaptive shadow/tint).
- **Welcome / Sign-in** (`data-wp-motion=on`): calmer, blurred photo behind the copy.
- **Fixes found while testing**: swipe-row actions showed through translucent rows
  (now fade in with the drag); sent bubbles are tinted glass with light timestamps.
- **Type**: SF-first stack (`-apple-system`, SF Pro), falling back to the bundled
  DM Sans / Plus Jakarta Sans; tight tracking on titles; halo on text that sits on the photo.
- **Accessibility**: reduced transparency / more contrast -> solid surfaces; reduced
  motion -> no drift, spring or shrink.
