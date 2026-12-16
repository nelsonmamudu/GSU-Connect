# Installing the web app

The site is installable, and the app asks at the right moment. This is the web
path; the APK path is [`android-updates.md`](android-updates.md).

## One worker, two jobs

`public/firebase-messaging-sw.js` is a single service worker that does Firebase
push **and** makes the site installable. Chrome only offers "Add to home
screen" for a site whose service worker handles `fetch`, so the worker has a
`fetch` listener — and that listener deliberately caches nothing. A navigation
is passed straight to the network, so a deploy is live on the next load instead
of being served from a stale app shell. There is no offline shell: the app's own
offline handling lives in the page.

`src/main.tsx` registers the worker once, after the first frame, through
`registerInstallWorker()` in `src/lib/push.ts`. It is a no-op inside the
installed Android shell, which has no service worker, and push reuses that same
registration rather than creating a second one. The worker fetches the Firebase
compat scripts only when it was registered with a config, so a build without
`VITE_FIREBASE_*` still gets an installable site for free.

## The prompt

- **Android Chrome** fires `beforeinstallprompt`. `PwaInstallGate` captures it,
  suppresses the browser's own mini-infobar, and offers an Install button.
  Tapping it calls `prompt()`; `appinstalled` clears the banner. "Later" closes
  it for the session.
- **iOS** fires no install event at all. `PwaInstallGate` shows a one-time "Add
  to Home Screen" screen after sign-in, with the Share → Add to Home Screen
  steps, and records the flag under `gsu:pwa-install-hint` so it never appears
  twice.

The rules are pure functions in `src/lib/pwaInstall.ts`; the UI is in
`src/components/PwaInstallGate.tsx`. `tests/pwa-install.test.ts` pins both,
including that the worker has a `fetch` handler and never touches the Cache API.

## Not two sheets at once

The push pre-prompt (`PushPrepGate`) asks at the same moment, so the two would
otherwise stack. They share `src/lib/sheetGate.ts`: the push gate announces its
decision either way and claims a shared slot while its sheet is open, and the
install hint waits for that decision before showing. If the push sheet asks,
the hint waits for it to close and then shows; if push asked before the hint
was even due, the hint waits for the next app start. `tests/sheet-gate.test.ts`
pins the coordinator.

## The manifest

`public/site.webmanifest`: `id: "/"` (a stable identity across deploys),
`display: standalone` with `display_override` listing standalone first, the
1024px icon, and the theme/background colours. The install prompt itself is not
in the manifest — it is the window event above.
