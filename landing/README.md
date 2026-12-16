# GSU Connect landing page

The standalone React 19 + Vite + Tailwind v4 source for the `/download` landing
page. It builds to one self-contained HTML file, which is what the site serves.

This folder is deliberately separate from the app: nothing here is imported by
`src/`, and the app's own build never touches it.

## Rebuild and publish

```sh
npm ci
npm run build:page
```

`build:page` runs `vite build` (with `vite-plugin-singlefile`) and then copies
`landing/dist/index.html` to `public/download.html`. Commit the copied file —
it is the artifact `gsuconnect.com/download` serves.

For local preview without copying:

```sh
npm run dev
```

## Notes

- `src/lib/config.ts` holds every link, number and switch. `SITE.fallback` is
  what the page shows if GitHub's release API is unreachable.
- `SHOW_PLACEHOLDER_TAGS` controls the "Sample #n" tags and the floating
  `Image notes` panel. It is currently `false`, so neither shows. The
  `PLACEHOLDERS` list stays in the file so the photos still to swap (library
  papers, campus backdrop) remain tracked.
- `src/lib/hooks.ts` fetches `SITE.releasesApi` for the live version and size.
  The page needs `https://api.github.com` in Vercel's `connect-src` (see
  `vercel.json`); without it the fetch is blocked and the fallback shows.
