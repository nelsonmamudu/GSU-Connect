# Android updates without the Play Store

The APK ships its own copy of the web build, so nothing that is deployed to the
site reaches a phone that already has the app. Until the app is distributed
through Play, a new APK has to be handed out and installed by the app itself.

## How it works

- **Publishing:** `.github/workflows/android-apk-release.yml` builds a signed
  release APK from `android/version.properties` and publishes it as a GitHub
  release tagged `android-v<versionName>`.
- **Checking:** `src/lib/nativeUpdate.ts` asks the GitHub releases API for the
  newest `android-v*` release, compares it with the installed version
  (`App.getInfo().version`), and shows `NativeUpdateBanner` when it is newer.
  One check per launch, at most one every six hours, never in a browser.
- **Installing:** the banner downloads the APK into the app cache through
  Capacitor Filesystem, then `AppUpdaterPlugin.java` hands it to Android's
  package installer through the app's existing FileProvider. Android asks once
  for permission to install from this app (`REQUEST_INSTALL_PACKAGES`); if that
  permission is missing the plugin opens the settings screen instead of failing.
- **Fallback:** if the native plugin is unavailable or the installer cannot be
  opened, the download URL is opened in the phone's browser.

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

Keep an offline copy of the keystore file and its passwords. Losing them means
the app can never be updated in place again, and Play would need an upload-key
reset. They are also what a Play release will be signed with if the app is
published there later.

## Cutting a release

1. Bump `android/version.properties`: `VERSION_CODE` up by one, `VERSION_NAME` to
   the new version.
2. Merge that to `main`.
3. Run the **Android APK release** workflow from `main`.
4. The new release appears under Releases with the APK and its SHA-256. Installed
   apps see it within one launch (or six hours).

The workflow does not bump the version itself: a release nobody can trace back to
a commit in `main` is worse than one more manual step.

## Limits worth knowing

- The GitHub releases API is rate-limited per address, not per phone. A failed
  check is silent: the app simply does not offer an update that launch.
- Updates are prompted, not silent. Android will not replace a running app
  without the user confirming the install.
- If the app is ever published on Play, Play's own update mechanism takes over
  and this banner becomes redundant (it will simply stop matching Play releases).
