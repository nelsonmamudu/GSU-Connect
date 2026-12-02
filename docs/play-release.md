# Getting GSU Connect onto Play

The order below is the order that avoids rework: sign the bundle first, then
create the app in the console, then upload to internal testing, then fill in the
forms Play will not let you skip.

Everything under "You have to do this" needs the owner's Play Console account,
bank/identity details or the upload key. The repo side is already done: the
version lives in `android/version.properties`, the upload key is read from a
git-ignored `android/keystore.properties`, and `npm run android:aab` produces the
signed bundle.

## 1. Create the upload key (once, on your machine)

The upload key proves the update came from you. Play stores its public half when
you make the first upload. If you lose the private half you cannot update the app
without asking Google to reset it, so back the `.jks` up somewhere you control —
a password manager's file store or an encrypted drive, not the repository.

```bash
keytool -genkeypair -v -keystore ~/gsu-connect-upload.jks \
  -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Then:

```bash
cp android/keystore.properties.example android/keystore.properties
```

and fill in the absolute path to that `.jks` plus the two passwords. The file is
git-ignored; check `git status` shows nothing before you go on.

## 2. Build the bundle

From `app/`:

```bash
npm ci --no-audit --no-fund
npm run android:aab          # build the current version
```

The script builds the web app, refuses to continue if the first load or the
stylesheet breaks the budget, syncs `dist/` into the Android project, then runs
Gradle. It prints the file, the version, the size and the sha256:

```
android/app/build/outputs/bundle/release/app-release.aab
```

If it stops with "android/keystore.properties is missing", the bundle would have
been unsigned — that is the intended failure, not a bug.

For the next release, upload a higher `versionCode`:

```bash
npm run android:aab -- --bump --name 1.0.1
```

Play rejects a repeated `versionCode`, so `--bump` is not optional after the
first upload.

## 3. Create the app in Play Console

1. Play Console → **Create app**. Name `GSU Connect`, language English, app,
   free, and accept the developer programme policies.
2. **Set up your app → App name / category** → Education.
3. **Store listing**: copy the title, short and full description from
   `docs/play-store-listing.md`, and add the icon, feature graphic and at least
   two phone screenshots.
4. **App content** — the forms Play blocks publishing on:
   - Privacy policy: `https://gsuconnect.com/privacy`
   - App access: "All functionality is restricted" with a working test account.
     Use an approved student account, not the founder account, so the review
     team sees the ordinary app.
   - Ads: no. In-app purchases: no.
   - Content rating questionnaire: UGC and chat yes; no location, no gambling.
   - Target audience: 18+ only.
   - Data safety: `files/play-data-safety.md`.
   - Government apps: no. News: no.
5. **Testing → Internal testing → Create new release**, upload the `.aab`, add
   your own email as a tester, roll out. Install from the opt-in link Play gives
   you — that is the first real test of the shell, not just the browser.

## 4. Closed testing before production

New personal developer accounts usually have to run a closed test with a
minimum number of testers for a set number of days before Play unlocks
production (Play currently shows 12 testers for 14 days on the Dashboard; treat
the number in your console as the truth). Plan for it: recruit the first cohort
of students as testers, which also gives you real crash reports in the founder
Crashes tab instead of guesses.

## 5. Production

Once the closed test is done, promote the tested bundle to production rather
than uploading a new one — the reviewed artefact is the one that ships.

## What the Android shell does and does not do

- It bundles `dist/`, so it launches offline and does not wrap the live site.
  A web deploy does **not** update the installed app: the in-app "Reload" banner
  covers the web and installed-PWA path only. A Play update is what reaches the
  shell.
- Password-recovery links come back into the app through the `gsuconnect://auth`
  deep link (`src/lib/nativeAuthLinks.ts`).
- **Push in the shell does not work yet.** The web push path (Firebase JS in a
  service worker) is not available inside an Android WebView, so an installed
  Play build shows "this browser cannot receive push". Native push through
  `@capacitor/push-notifications` plus a `google-services.json` from the same
  Firebase project is the next step, and it cannot be built before that file
  exists. Web push — Chrome on a phone, and the installed PWA — works today; see
  `docs/push-go-live.md`.

## Checklist before you press "Roll out"

- [ ] `npm run test:all` clean
- [ ] `npm run build && npm run check:budget` clean
- [ ] `android/keystore.properties` exists, is git-ignored, and the `.jks` is backed up
- [ ] versionCode is higher than the last upload
- [ ] Data safety answers match `public/privacy.html`
- [ ] Test account given to Play review, and it is an ordinary approved student
- [ ] The bundle installed from the internal-testing opt-in link opens and signs in
