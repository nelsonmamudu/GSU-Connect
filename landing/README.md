# GSU Connect landing page

The standalone React 19 + Vite + Tailwind v4 source for the `/download` landing
page. Its HTML is rendered at build time for immediate, no-JavaScript visibility,
then hydrated by React for interactive controls. CSS and JavaScript are emitted
as hashed same-origin assets; photographs and fonts remain separate files.

This folder is deliberately separate from the app: nothing here is imported by
`src/`, and the app's own build never touches it.

## Rebuild and publish

```sh
npm ci
npm run build:page
```

`build:page` renders `App` with React on the server, temporarily injects that
markup into `index.html`, runs Vite, restores the source template and copies
the result to `public/download.html`. It also
copies the optimized files under `public/landing/` to the preview output. Commit
the copied page and WebP assets — they are what `gsuconnect.com/download` serves.
The source template contains a marker, not stale prerendered content.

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
- Photos are served as separate same-origin WebP files from `public/landing/`;
  keep below-the-fold photos lazy-loaded and do not inline them as data URLs.
- The root element is hydrated with `hydrateRoot`; avoid browser-only reads during
  render so server markup and the first client render remain identical.
- `src/lib/hooks.ts` fetches `SITE.releasesApi` for the live version and size.
  The page needs `https://api.github.com` in Vercel's `connect-src` (see
  `vercel.json`); without it the fetch is blocked and the fallback shows.
