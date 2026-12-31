# Calls and Live rooms (Agora)

One-to-one voice/video calls and audio-only Live rooms use Agora RTC on the
free tier. The old peer-to-peer relay (Metered TURN) is removed. The `calls`
table stays as signalling only: ring, accept, reject and hang up.

## What is never done

- No Cloud Recording, no extensions, no paid Agora features.
- No call or room audio is stored, and rooms are never recorded.
- The App Certificate is read only on the server. It is never in client code,
  logs or replies. Do not give it a `VITE_` prefix.

## Server token endpoint

`POST /api/agora/token` (`api/agora/token.js`, Pages wrapper in
`functions/api/agora/token.js`):

1. Checks the caller's Supabase session with `verifySession`.
2. Reads the `calls` or `live_rooms` row through PostgREST with the caller's own
   token, so row-level security applies.
3. Returns an AccessToken2 token from `agora-token` for the channel and the
   caller's derived numeric uid. Lifetime is 7200 seconds (2 hours).

Channel names are fixed by the server:

- `call_<uuid without dashes>` — caller and receiver only.
- `live_<uuid without dashes>` — publisher token only for the host or an
  allowed speaker; listeners get subscriber tokens.

Environment:

| Name | Where | Purpose |
|---|---|---|
| `VITE_AGORA_APP_ID` | GitHub repo variable, build env | Public App ID in the browser bundle |
| `AGORA_APP_ID` | Cloudflare Pages secret | Server App ID |
| `AGORA_APP_CERTIFICATE` | Cloudflare Pages secret | Server certificate only |

The Cloudflare Pages workflow builds with `VITE_AGORA_APP_ID` and pushes
`AGORA_APP_ID` and `AGORA_APP_CERTIFICATE` to Pages secrets on `main`.

## Client

- `src/services/agoraToken.ts` fetches tokens and names channels.
- `src/services/agoraClient.ts` lazy-loads `agora-rtc-sdk-ng` only when a call
  or room starts, so the first-load budget does not include the SDK.
- `src/components/calls/CallsManager.tsx` handles 1:1 incoming, outgoing and
  connected states: dial, ring, accept, reject, hang up, mute mic, camera
  toggle, switch camera, speaker, timer, and permission/offline errors.
- `src/components/live/LiveRoomsView.tsx` lists open rooms, creates audio-only
  rooms, joins as a listener, raises a hand, lets the host allow/decline/remove
  speakers and mute them, and ends rooms automatically after 3 hours. Explore
  shows a Live tab when `live_rooms` is on.

## Database (staging only)

`supabase/migrations/20261353_agora_calls_live_rooms.sql` is **staging only**.
Do not apply it to production until the owner approves the staging run and the
Pages secrets are set. It turns `voice_calls` and `live_rooms` on, creates
`public.live_rooms`, adds the host/listener guard trigger, the feature trigger
and realtime publication.

## Android

`AndroidManifest.xml` already declares `CAMERA`, `RECORD_AUDIO` and
`MODIFY_AUDIO_SETTINGS`. Capacitor 8's `BridgeWebChromeClient` handles WebView
`onPermissionRequest` for `RESOURCE_AUDIO_CAPTURE` and `RESOURCE_VIDEO_CAPTURE`
for the app's own origin (`https://localhost`), asking for the runtime
permissions first. The WebView also keeps media playback allowed without a
fresh gesture.

## Tests that need real devices

Real calls cannot be tested in CI or on this machine. They need two signed-in
test accounts on real devices (or two browsers), the App Certificate in the
Pages environment, and microphone/camera permission granted. Check:

- 1:1 voice and video: ring, accept, reject, mute, camera on/off, switch
  camera, speaker toggle, timer, hang up.
- Live room: create, listen, raise hand, host allow/remove/mute, leave, and the
  3-hour auto end (shorten `ends_at` in staging to test).
- Android: permission prompt appears once, then calls work after Allow.
