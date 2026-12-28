# Side-by-side site, row 89 captures

`https://gsu-connect-side-by-side.vercel.app` (repo `nelsonmamudu/gsu-connect-side-by-side`,
branch `main`) is where a pass is compared and reviewed. Its own `README.md` is the guide for
adding screens, and this folder only carries what a pass produced for that site when the push
could not be made from here.

## Row 89 — 28 December 2026

`row-89-captures.patch` is the site-side change for row 89 (design p.89 and p.626), ready to
apply in a clone of the site repo:

    git clone https://github.com/nelsonmamudu/gsu-connect-side-by-side.git
    cd gsu-connect-side-by-side
    git apply --binary /path/to/row-89-captures.patch
    find site/i -type f -name '*.webp' | LC_ALL=C sort | xargs sha256sum > site/pictures.sha256
    git add -A && git commit && git push origin main

It adds two GSU Connect screens, light and dark, at the steps where their design screens sit,
following the site README:

- `post-cards` — chapter 1 “Feed and posts” › topic “Home feed” › step 1, ahead of
  `home-campus`, which is where The Door Book’s p.89 sits. Built from
  `comparison/design-vs-app/home/app/89-deal-375.png` and `89-deal-375-dark.png`.
- `deal-detail` — chapter 10 › topic “Pages: following, making and running one” › step 1,
  the design’s p.626. Built from `89-deal-page-375.png` and `89-deal-page-375-dark.png`.
- `names`, the two topics’ `g` lists, and `dark.swap.G` (both have dark pictures).
- `deal-detail`’s group tag moves `N` → `O`: built, but `sponsored_posts` is dark at launch.
- `site/pictures.sha256` lines for the eight new WebPs.

Not in the patch, because it is 74 MB: replace `site/pdf/Design against the app.pdf` with the
current build of `comparison/design-vs-app/design-vs-app.pdf` (311 pages, 28 December 2026).

The patch also moves that PDF's drawer note from "309 pages" to "311 pages · GSU Connect
design against the app (28 December 2026)", which is what the drawer shows beside the link.
Checked by applying the patch to a fresh clone: it lands clean, and running the guide's own
manifest command over the result reproduces `site/pictures.sha256` byte for byte.

## Why this was not pushed

From this sandbox the GitHub credential can read
`nelsonmamudu/gsu-connect-side-by-side` but not write it:

    remote: Permission to nelsonmamudu/gsu-connect-side-by-side.git denied to nelsonmamudu.
    fatal: ... The requested URL returned error: 403

`git push origin main` and `git push origin HEAD:refs/heads/arena/row89-captures` both fail the
same way, so the commit exists only as this patch. The app repo (`nelsonmamudu/GSU-Connect`)
pushes normally from here.

## One mismatch found on the site, left alone

The GSU Connect picture filed at `site/i/*/g/home-sponsored.webp` (chapter 1 › “Home feed” ›
step 3, fifth tile) is the sign-up badge screen — “You’re in, Ibrahim.” — not a feed screen.
It sits under a design id it does not show, which the site’s own guide forbids. It was not
touched here: the placement belongs to the site chat, this sandbox cannot push, and the honest
feed screen for that family is the new `post-cards` capture.
