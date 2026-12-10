# Cross-screen integration & remaining actions — large batch 5

10 December 2026 · Bounded implementation and browser verification. **Not exhaustive prototype parity, native-device certification or a live security-policy audit.** This closes the originally planned integration batch, not every possible screen/action permutation.

## What changed

### Real navigation, not demo transitions

- A post opened from Notifications returns to the inbox, then its originating primary tab. Profile and Settings → Saved also retain their own post-return destinations. Search and Pulse keep their existing returns.
- Leaving a consumed post, notice, chat or notifications deep link removes its route parameters from query/hash without discarding unrelated query values, plain anchors or auth fragments. A consumed chat link does not reopen the thread on reload.
- Browser-history departure checks the real active chat, closes that layer first and applies the shell Back transition rather than acting on an obsolete conversation placeholder.
- Real-shell tests sign in through the production UI with synthetic HTTP, cycle all four tabs, push Profile/Settings and return to Campus at 393px, 320px dark/125% text and 1280px.

### Honest bookmark / reshare / share behavior

- Bookmarks and reshare marks are explicitly **account-scoped, device-local**. Removed the fabricated repost tally derived from like counts and the claim that a local flag distributed a post to connections. Actual distribution uses chat send, Copy link or the device share menu.
- Feed, detail and share controls synchronize their local state. Identity changes do not briefly render another account's saved/marked state. Storage refusal reports failure instead of claiming success.
- Share actions serialize immediately; controls and dismissal freeze while a send is pending. Clipboard/system-share/chat failures remain inside the sheet with retry feedback. Native-share cancellation is silent. A completion from an unmounted/account-changed/payload-changed sheet cannot announce success into the replacement screen.
- ShareSheet stays mounted while its normal closing animation runs; liveness, open state and request generations guard late results. Existing shared sheet focus/Back/body-lock behavior is retained.
- Settings calls these “Bookmarked posts on this device”; a real-shell bookmark opens from Saved with the saved state intact and a Back-to-Saved destination.

### Report and moderation actions

- Report submission has an immediate lock, preserves the chosen reason on failure, freezes reason/Cancel/dismissal while pending, and reports the failure inside the modal. Confirmed submission disables the Reported action.
- Reveal-author, like, vote, review and delete handlers gain permission/duplicate/liveness guards as applicable. Current role controls delete visibility; the fixture uses the actual supported faculty-admin role, not an invented department-admin permission.
- Delete/reveal failures are inside Post options rather than obscured by the modal. The options fieldset and dismissal freeze during the request. Confirmed deletion removes the row even if the parent still supplies an older feed snapshot.
- Deletion only claims success after the service returns the deleted row; existing server authorization remains authoritative. UI guards do not replace RLS or cancel an already-sent request.
- Not interested is described as hiding a post **for this session**, with Undo, not as a server-ranking preference.

## Visual evidence

Production-component fixtures use synthetic identities/content and expose fixture controls behind their sheets. Shell captures use the actual application with local HTTP doubles, not production accounts. Screenshots use reduced motion; motion preference regressions are separate. Original A has no standalone share/report/options capture in the 71-destination baseline, so these sheets are presented directly rather than mislabeled as exact one-to-one comparisons.

| Surface / flow | 393px | 320px dark / 125% text | 1280px |
| --- | --- | --- | --- |
| Signed-post share | [capture](share-393.jpg) | [capture](share-320-dark-xl.jpg) | [capture](share-1280.jpg) |
| Whisper share | [capture](whisper-share-393.jpg) | [capture](whisper-share-320-dark-xl.jpg) | [capture](whisper-share-1280.jpg) |
| Post options | [capture](options-393.jpg) | [capture](options-320-dark-xl.jpg) | [capture](options-1280.jpg) |
| Report | [capture](report-393.jpg) | [capture](report-320-dark-xl.jpg) | [capture](report-1280.jpg) |
| Shell → Profile → Settings → Campus | [capture](shell-campus-393.jpg) | [capture](shell-campus-320.jpg) | [capture](shell-campus-1280.jpg) |

Additional shell evidence: [notification post → inbox → Campus](notification-return-campus.jpg), [offline Explore](shell-offline-explore.jpg), [saved post reopened](saved-post-reopened.jpg).

Context comparisons, **not pixel-equivalence certification**: [Campus return vs a-03](campus-return-comparison.jpg), [saved post detail vs a-05](saved-post-comparison.jpg), [offline shell vs shared offline a-67](offline-shell-comparison.jpg). The offline pair compares a reusable state example with a real shell banner, not two identical destinations. Different sample content/chrome is intentional.

**18 viewport/state captures + 3 context pairs = 21 JPEGs.**

## Acceptance

`test:integration` passes **31 scenario subtests / 32 TAP tests**:

- Twelve sheet cases: share, whisper share, options and report at three viewport/preference combinations; focus containment, Back dismissal and page-width checks.
- Feed/detail/share bookmark and reshare synchronization; account isolation; no fabricated social count.
- Browser-storage refusal; missing/rejected clipboard then retry; system-share cancellation vs failure.
- Real chat-send HTTP failure/retry, immediate duplicate lock, disabled actions and pending Back/Escape protection.
- Account change during a delayed share; no stale success announcement.
- Report failure/reason retention/confirmed retry/pending freeze; Not interested Undo with no write.
- Admin downgrade removes the stale delete action.
- Three real-shell tab/Profile/Settings/Back cases.
- Cold query post and hash chat links, sign-in, route cleanup and reload; bounded reply-fetch count.
- Notification post/inbox/owning-tab return; browser-history chat departure; offline/reconnect screen preservation without an automatic-outbox claim.
- Admin delete failure/retry/pending protection/confirmed row removal with stale parent data.
- Shell bookmark → Settings Saved → same saved post with Back-to-Saved.

Included in package scripts and browser CI. Reproduce locally with a compatible Chromium executable:

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  CAPTURE_INTEGRATION_DIR=qa-tour/reference/batch5 npm run test:integration
```

Deep-link/Back/pluralisation unit tests: **36/36**. App/functions TypeScript, design/hook guards, launch scope, modal semantics, Phase 7 motion/type and poll checks pass. Production-config-shaped build with public dummy configuration passes at **175.7 KB first-load JS / 29.8 KB CSS**, below the 192 KB internal JS alarm / 200 KB JS / 40 KB CSS ceilings. Existing ineffective dynamic-import warning remains non-blocking. Final broader browser regressions all pass:

| Suite | TAP tests (including parent wrappers) |
| --- | ---: |
| New integration | 32 |
| Remaining interactions | 67 |
| People / accounts | 56 |
| Chat thread / official room | 15 |
| Prototype alignment | 11 |
| Chats list | 12 |
| Sign-in / reset | 9 |
| Signup / status gates | 12 |
| Explore discovery | 27 |
| Touch targets | 4 |
| Reduced motion | 2 |
| **Browser total** | **247** |

These counts include suite wrappers; they are not counts of fully completed screens. `git diff --check` is clean. Browser tests use local doubles only; no Supabase/Vercel connected-app operation or production-data test ran.

## Remaining acceptance boundary

- The destination ledger remains **66 partially worked/audited live destinations + 2 preview replacements + 3 launch-deferred = 71**, not 66 fully completed screens. Share/report/options add outgoing-action evidence rather than new baseline destinations.
- This is desktop Chromium with synthetic service responses. Native keyboard geometry, camera/gallery/recording, actual OS share sheets, push, email, haptics, installed-app links and Liquid Glass rendering still require real devices.
- Actual RLS, moderation/unmask audit permissions, storage uploads/deletes, delivery/realtime and multi-account/multidevice conflicts still require a separately authorized service/device pass. No live security claims follow from a mocked HTTP response. In-flight UI guards cannot recall an already-sent request.
- Account-owned local bookmarks are not cross-device sync; reshare marks do not create a public repost. Not interested does not persist a ranking preference. Offline banners do not implement an automatic message queue.
- All report-reason/audience/role combinations, concurrent server deletion, every invalid link/service outage, every browser-history stack and every outgoing action remain larger than this bounded test inventory. Author-reveal failure guards are implemented but not a live audit-unmask certification.
- Existing faculty room remains a group with its actual composer, not a newly implemented read-only channel. Campus check-in remains device/session-only, not official attendance.
- Market/Rides, anonymous comments and voice-call launch restrictions are unchanged. No deployment, commit, production write or connected-app operation was performed.
