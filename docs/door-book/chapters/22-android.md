# Chapter 22 · Android adaptations

Where Android differs: fingerprint unlock, Material permission dialogs, the notification shade with inline reply and the Play Store update flow. Everything else follows the iPhone screens.

*Benchmarks:* Material 3 · WhatsApp Android · Google Pay

5 screens. NEW 5.


---
### P#637 · A#279 · `android-fingerprint` · Android · Fingerprint unlock
**NEW** · nothing in the app yet · Android frame

**Purpose.** On Android the same App Lock uses the system BiometricPrompt (fingerprint or face), shown as a bottom sheet. Wording changes from ‘Face ID’ to ‘Fingerprint’.

**Design notes (interactions).**
* Success → back to where you were.
* Use PIN → device PIN.
* Back gesture on the lock screen exits the app.

**Way in.** Tap from P#505 `settings-applock` (See the Android version…).

**Controls and where they go.**
* Use PIN → P#009 `signin`
* Cancel → P#638 `android-permission`
* **REQUIRED (not drawn)** control containing “Cancel” → P#009 `signin`
* **REQUIRED (not drawn)** “Use passcode” → toast "Phone passcode"

---
### P#638 · A#280 · `android-permission` · Android · Permission dialog
**NEW** · nothing in the app yet · Android frame

**Purpose.** Material-style permission prompt with ‘While using the app’, ‘Only this time’ and ‘Don’t allow’. The pre-permission value screen is identical to iPhone.

**Design notes (interactions).**
* Don’t allow twice → ‘Open settings’ banner on the feature.
* Android 13+: notifications permission asked after the value screen.

**Way in.** Tap from P#637 `android-fingerprint` (Cancel).

**Controls and where they go.**
* While using the app → P#639 `android-notifs`
* Only this time → P#639 `android-notifs`
* Don’t allow → P#639 `android-notifs`
* **REQUIRED (not drawn)** control containing “Don’t allow” → P#068 `perm-denied-set`
* **REQUIRED (not drawn)** control containing “Don't allow” → P#068 `perm-denied-set`

---
### P#639 · A#281 · `android-notifs` · Android · Notification shade
**NEW** · nothing in the app yet · Android frame

**Purpose.** How notifications look and group on Android: one expandable group for chats with inline Reply and Mark as read; separate channels for Class reminders, Notices and Nudges so the system settings match ours.

**Design notes (interactions).**
* Reply inline → sends without opening the app.
* Long-press → channel settings (Messages, Class, Notices, Nudges).
* Check-in alert has a ‘Check in’ action button.

**Way in.** Tap from P#638 `android-permission` (While using the app), P#638 `android-permission` (Only this time), P#638 `android-permission` (Don’t allow).

**Controls and where they go.**
* Reply → P#640 `android-update`
* **REQUIRED (not drawn)** control containing “Reply” → P#286 `chat-thread`

---
### P#640 · A#282 · `android-update` · Android · Play Store update
**NEW** · nothing in the app yet · state: Optional · Android frame

**Purpose.** Optional in-app update (flexible update flow): downloads in the background, then a ‘Restart to update’ snackbar.

**Way in.** Tap from P#639 `android-notifs` (Reply).

**Controls and where they go.**
* Update now → P#069 `home-foryou`
* Later → P#069 `home-foryou`

---
### P#641 · A#548 · `android-more` · Android · refused permissions, back button, share and pickers
**NEW** · nothing in the app yet · Android frame

**Purpose.** The Android-only moments: permission refused (with ‘Don’t ask again’), predictive back, the system share sheet, the photo picker, date and time pickers, and the ‘Update required’ block.

**Design notes (interactions).**
* Back gesture → previous screen or ‘Press back again to exit’.
* Photo picker → Android’s own.
* Must-update → Play Store.

**Way in.** **PLATFORM** — Android-only moments: refused permissions with 'Don't ask again', predictive back, system share sheet, photo picker, date/time pickers, flexible update.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (SEPARATE).** Six Android-only moments in one frame. (1) Refused permission (Don't ask again) · (2) Predictive back · (3) System share sheet · (4) Photo picker · (5) Date and time pickers · (6) Flexible update
