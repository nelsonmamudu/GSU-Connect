# Browser suite fixes (2026-12-30)

Changes landed on `arena/4b90f860-gsu-connect` while finishing PR #322 browser fixtures.

## App fixes
- `src/components/AuthScreen.tsx`: login identifier field declares `inputMode="text"`.
- `src/lib/suChrome.tsx`: `suScreen` has `zIndex: 100` so the sign-up failure screen sits above auth chrome (Finish later is clickable).
- `src/components/shell/MainShell.tsx`: passes `onInfoPageChange` to `ChatsView`; Chapter 11 Chat info now opens as the pushed `Group info` page on phones.
- `src/components/chats/NewChatSheet.tsx`: search input gets a real 44px minimum tap target.
- `src/components/chats/MessageActionSheets.tsx`: the message actions menu stays mounted behind the emoji reaction picker so Escape/outside-tap closes only the picker first.
- `src/lib/offlineMessages.ts`: workspace connection errors use the same `You appear to be offline. Check your connection and try again.` copy as the rest of the app.

## Test fixes
- Updated sign-in/launch flow helpers for the Door Book journey (Get started → I already have an account → Sign in), the offline sign-up failure screen, Chat info pushed page, new labels/placeholders, moments rail selector, and Chat thread geometry tolerances.

## Still open after this commit
- `tests/campus-notices-browser.test.mjs`: three old session-local check-in tests need rewriting for the live-session check-in design (Door Book ch13).
- `tests/pulse-roots-browser.test.mjs`: needs rewrite for the redesigned Home tabs.
- `tests/integration-browser.test.mjs`: several assertions still target pre-redesign Home tab label and old feed/local reshare and report-done flows.
