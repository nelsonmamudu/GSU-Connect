# Android updates without the Play Store

The APK ships its own copy of the web build, so nothing that is deployed to the
site reaches a phone that already has the app. Until the app is distributed
through Play, a new APK has to be handed out and installed by the app itself.

## How it works

- **Publishing:** `.github/workflows/android-apk-release.yml` builds a signed
  release APK from `android/version.properties` and publishes it as a GitHub
  release tagged `android-v<versionName>`, under two names and the same bytes:
  `gsu-connect-<versionName>.apk` (what a phone downloads) and
  `gsu-connect.apk` (a moving alias, so
  `https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/gsu-connect.apk`
  always serves the newest build). The same tag also carries
  `android-update.json`, the manifest the app reads instead of the releases API
  (`version`, `versionCode`, `url`, `sizeBytes`, `sha256`, `minVersion`,
  `notes`, `publishedAt`, built with `python3` so the text is always valid
  JSON). A re-run of a version refreshes only the alias: the versioned asset
  and the manifest are never replaced once published, and both APK names carry
  the SHA-256 printed in the release notes and in the manifest.
- **Checking:** `src/lib/nativeUpdate.ts` reads the update manifest the
  workflow publishes as a release asset (`android-update.json`) and compares its
  `version` with the installed one (`App.getInfo().version`), showing
  `NativeUpdateBanner` when it is newer. The manifest is fetched from
  `https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/android-update.json`
  — a *release download*, which does not use GitHub's keyless API quota. Only
  when the manifest is missing (a release published before the workflow wrote
  one) or unusable does the app fall back to the releases API, unchanged. One
  check per launch, never in a browser.
- **Quiet on failure:** 403 and 429 are how GitHub says "rate limited", and the
  app treats them as "not this launch": no banner, no message, no error and no
  retry until the app is next opened. Only an answer from GitHub starts the
  six-hour window, which is stored in `localStorage` under
  `gsu-connect:apk-check` (Unix epoch ms of the last answered check), so an
  offline phone or a GitHub outage does not cost the next launch its turn.
- **Installing:** the banner downloads the APK into the app cache through
  Capacitor Filesystem, verifies it, then `AppUpdaterPlugin.java` hands it to
  Android's package installer through the app's existing FileProvider. Android
  asks once for permission to install from this app
  (`REQUEST_INSTALL_PACKAGES`); the app checks that grant *before* downloading,
  so a phone without it is sent straight to the settings page for this app
  instead of spending 10 MB first. The banner becomes a one-screen explanation
  with an **Install** button that resumes once the switch is on.
- **Verifying:** `ApkInspectorPlugin.java` reads the package name Android would
  see (`PackageManager.getPackageArchiveInfo`) and the file's SHA-256, both
  natively. The install is refused, with a plain message, when the package is
  not `com.gsuconnect.app` or the digest is not the one the release notes print
  (`SHA-256 (both APK names, same file): …`, written by
  `android-apk-release.yml`). A release that publishes no checksum fails closed.
- **No browser fallback:** opening the download in Chrome installs nothing —
  that was reported on a real 1.0.6 phone — so every failure now ends in the
  app with an explanation and a retry. The download page remains the manual
  route.

## The signing key is the whole thing

Android installs an update only when it is signed with the same key as the
installed copy. A new key means every student must uninstall first, so this key
is permanent for the app's lifetime:

| Secret | What it is |
| --- | --- |
| `ANDROID_KEYSTORE_PART1`, `ANDROID_KEYSTORE_PART2` | the `.p12` keystore, base64 encoded, split in two (one secret value that long is rejected by the secrets API) |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
| `ANDROID_KEY_ALIAS` | the key alias inside it |
| `ANDROID_KEY_PASSWORD` | that key's password |
| `GOOGLE_SERVICES_JSON` | the whole `google-services.json` text, exactly as Firebase downloads it |

Keep an offline copy of the keystore file and its passwords. Losing them means
the app can never be updated in place again, and Play would need an upload-key
reset. They are also what a Play release will be signed with if the app is
published there later.

`GOOGLE_SERVICES_JSON` is the Android app's config from Firebase (Add app →
Android, package `com.gsuconnect.app`). The workflow writes it to
`android/app/google-services.json`, which stays git-ignored, before Gradle runs,
then checks that it parses and that its `package_name` is the `applicationId` in
`android/app/build.gradle`. A release run from `main` fails when the secret is
missing, because that APK would ship without native push; a run on any other
branch warns and builds without it. Update the secret whenever the Firebase app
changes — it is replaced on every run, not merged.

## Cutting a release

1. Bump `android/version.properties`: `VERSION_CODE` up by one, `VERSION_NAME` to
   the new version.
2. Merge that to `main`.
3. Run the **Android APK release** workflow from `main`.
4. The new release appears under Releases with both APK names and the SHA-256.
   Installed apps see it within one launch (or six hours).

The workflow does not bump the version itself: a release nobody can trace back to
a commit in `main` is worse than one more manual step.

## Limits worth knowing

- A launch that finds a manifest costs **no** request to `api.github.com`: the
  manifest is a `github.com` release download, which is not part of the API
  quota, and the APK itself is too. Only a release published before the
  workflow wrote a manifest — or a manifest that fails to parse — makes the app
  fall back to the releases API, and that fallback is unauthenticated and draws
  on a quota of 60 an hour per **address**, not per phone. A campus NAT or a
  carrier's CGNAT is one address for everyone behind it, so a few hundred
  launches in an hour can spend it; once it is spent, GitHub returns 403 and
  every check in that hour backs off silently.
- The six-hour window keeps a single installed phone to at most four of those
  sixty even on the fallback path; the guard is the launch and the timer, not
  the network.

## What would remove the quota entirely (not built)

Checked at planning time, not implemented: have
`android-apk-release.yml` write the release facts to a small file on the site
it already deploys (`https://gsuconnect.com/version.json` — `version`, `url`,
`sizeBytes`, written in the publish step beside the release), and read that
first. Serving it from Vercel costs no GitHub quota and no key, the response is
a few hundred bytes instead of the releases list, and GitHub is only touched for
the APK download the student actually asked for. The trade-off is one more thing
that can drift out of sync, which is why it needs the same SHA the notes print.
Until then the cost is one GitHub call per launch.
- Updates are prompted, not silent. Android will not replace a running app
  without the user confirming the install.
- If the app is ever published on Play, Play's own update mechanism takes over
  and this banner becomes redundant (it will simply stop matching Play releases).
