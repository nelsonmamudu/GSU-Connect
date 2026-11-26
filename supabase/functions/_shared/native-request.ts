// Is this call from the installed app, where Turnstile cannot run?
//
// Capacitor serves the bundled build from `https://localhost` inside the Android
// WebView. Cloudflare's Turnstile widget never issues a token there, so every
// submit from the app used to fail the security check. The app now sends no
// token and names itself `platform: 'native'`.
//
// A browser cannot forge `Origin`: the value is set by the browser itself and
// rewritten by no script. So a web page cannot take this path, and the web app
// keeps its Turnstile requirement unchanged. A non-browser client (curl) can set
// both fields, which is why this only ever skips the challenge — the durable
// per-IP and per-identifier rate limits in each function still apply, and it is
// the reason Supabase Auth's own CAPTCHA is off rather than per-platform.
//
// Rollback: delete the two call sites (password-reset, recovery-email) and this
// file; both functions then require a token again.

export const APP_SHELL_ORIGIN = 'https://localhost';

export function isNativeAppRequest(req: Request, platform: unknown): boolean {
  if (platform !== 'native') return false;
  return (req.headers.get('origin') ?? '').trim() === APP_SHELL_ORIGIN;
}
