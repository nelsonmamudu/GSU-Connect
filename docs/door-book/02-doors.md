# 02 · Doors: how every orphan screen is reached

191 screens have no inbound tap in the prototype. Kinds:

| Kind | Meaning | Count |
|---|---|---|
| LAUNCH | app start, not a tap | 1 |
| DOOR | a control must be ADDED on the parent | 30 |
| INTENDED | the wiring table names the door; the drawing does not carry the tap | 35 |
| TRIGGER | the system opens it (push, deep link, server event, role, age) | 33 |
| GESTURE | gesture on the parent | 11 |
| STATE | another condition of the parent screen, no navigation | 50 |
| VARIANT | another look of a card/row on the parent | 13 |
| FLAGOFF | only when a switch is dark/flipped | 4 |
| PLATFORM | one platform or size | 4 |
| REFERENCE | component sheet, not a route | 7 |
| OUTSIDE | email or web, not in the app | 3 |

## LAUNCH (1)

| Screen | Parent | How it is reached |
|---|---|---|
| P#001 `splash` Splash | - | Cold start. Not a tap. 700 ms max, then route: no session and first run -> onb-1; no session and been before -> signin; session + App Lock on -> applock-locked; session + status pending -> home-pending; otherwise home-foryou. |

## DOOR (30)

| Screen | Parent | How it is reached |
|---|---|---|
| P#110 `feed-order` Feed order · Top or Newest | `home-foryou` (P#069) | [ADD] Sort chip 'Top ⌄' at the right end of the tab strip (For You only). Tap: Opens `feed-order` (sheet). Default Top, remembered per device. (15-door-controls.md #1; picture: docs/handoff/door-frames/home-foryou.jpg) |
| P#133 `gist-menu-other` Anonymous post · menu on someone else’s | `pulse-feed` (P#129) | [WIRE] The '...' on every anonymous card (also on pulse-detail header). Tap: Opens `gist-menu-other` (sheet). Report -> report-reasons. 'Reply privately' -> anon-chat-start only when switch anonymous_chat is on, otherwise hide that row. (15-door-controls.md #2; picture: docs/handoff/door-frames/pulse-feed.jpg) |
| P#134 `gist-menu-own` Anonymous post · menu on your own | `gists-mine` (P#132) | [WIRE] The '...' on your own card. Tap: Opens `gist-menu-own` (sheet): one row, Delete (red) -> gist-delete-confirm. (15-door-controls.md #3; picture: docs/handoff/door-frames/gists-mine.jpg) |
| P#148 `anon-search` Anonymous · search | `pulse-feed` (P#129) | [ADD] Search button in the Anonymous header. Tap: Opens `anon-search` (full screen). Results use the dark cards and never show a name. (15-door-controls.md #4; picture: docs/handoff/door-frames/pulse-feed.jpg) |
| P#157 `edit-draw` Edit · drawing | `create-captured` (P#169) | [WIRE] Edit toolbar icon [pencil]. Tap: Opens `edit-draw`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen. (15-door-controls.md #5; picture: docs/handoff/door-frames/create-captured.jpg) |
| P#160 `edit-music` Edit · music picker | `create-captured` (P#169) | [WIRE] Edit toolbar icon [eighth-note]. Tap: Opens `edit-music`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen. (15-door-controls.md #6; picture: docs/handoff/door-frames/create-captured.jpg) |
| P#161 `edit-crop` Edit · crop and rotate | `create-captured` (P#169) | [WIRE] Edit toolbar icon [crop]. Tap: Opens `edit-crop`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen. (15-door-controls.md #7; picture: docs/handoff/door-frames/create-captured.jpg) |
| P#162 `create-multi` Create · several photos | `create-gallery` (P#189) | [WIRE] 'Next' with 2 to 10 photos selected. Tap: 2 to 10 selected -> `create-multi` (edit strip). Exactly 1 selected -> `create-captured`. 0 selected -> Next is greyed (--l3), not tappable. Eleventh tap shows toast 'You can pick up to 10'. (15-door-controls.md #8; picture: docs/handoff/door-frames/create-gallery.jpg) |
| P#180 `event-create-2` Create an event · cover, date, place, who can see… | `event-create` (P#449) | [FIX] The bottom button on event-create must say 'Next', not 'Publish event' (design fault D-022). event-create-2 already has its own Publish (top right), cover, date wheel, place row and audience row. Tap: Next -> `event-create-2` (cover, date and time wheel, place search, audience list). Publish (top right of event-create-2, x=312 y=62) -> `create-posted`. (15-door-controls.md #9; picture: docs/handoff/door-frames/event-create.jpg) |
| P#182 `quick-poll` This or That · quick poll | `create-poll` (P#187) | [ADD] Segmented control 'Poll / This or That'. Tap: 'This or That' segment swaps the form for `quick-poll` in place (no push). Poll is selected by default. (15-door-controls.md #10; picture: docs/handoff/door-frames/create-poll.jpg) |
| P#199 `moment-mine-play` My Moment · playing | `home-foryou` (P#069) | [WIRE] Your own ring (first in the Moments row). Tap: Ring -> `moment-mine-play` (you watching your own Moment; the viewer stack at its bottom -> `moments-mine`). The small + badge -> create-menu. If you have no live Moment the ring -> create-menu. (15-door-controls.md #11; picture: docs/handoff/door-frames/home-foryou.jpg) |
| P#203 `moments-history` My Moments · past Moments and Highlights | `moments-mine` (P#198) | [ADD] Archive button in the 'Viewed by' sheet header; and an 'Archive' ring-tile on profile-moments-tab. Tap: Both open `moments-history` (private archive; Select -> select mode U-008). (15-door-controls.md #12; picture: docs/handoff/door-frames/moments-mine.jpg) |
| P#208 `clip-menu` Clip · menu | `clips-viewer` (P#207) | [ADD] '...' button on the Clip. Tap: Opens `clip-menu` (sheet): Report -> report-reasons; Tip creator -> tip-sheet only when creator_tips is on; Copy link; Not interested. (15-door-controls.md #13; picture: docs/handoff/door-frames/clips-viewer.jpg) |
| P#209 `sound-page` Sound page | `clips-viewer` (P#207) | [WIRE] 'Original sound · name' line under the caption. Tap: Opens `sound-page` (who made it, Clips using it, 'Use this sound'). (15-door-controls.md #14; picture: docs/handoff/door-frames/clips-viewer.jpg) |
| P#216 `clips-how` Clips · the full guide | `clips-intro` (P#215) | [FIX] Whole 'Clip vs Moment vs Post?' callout becomes the door, with a closing link 'Read the full guide ›'. Tap: Opens `clips-how`. Also: a row 'How do Clips work?' on content-types (x=34 y=620) and on settings-help (first row group). (15-door-controls.md #15; picture: docs/handoff/door-frames/clips-intro.jpg) |
| P#226 `reps-lecturers` Class reps and lecturers lists | `explore-people` (P#234) | [ADD] Two cards 'Class reps' and 'Lecturers' above the grid (For you tab). Tap: Each opens `reps-lecturers` with its segment preselected (the segmented control there is Class reps / Lecturers / Creators; the Creators tab here keeps its own tab). (15-door-controls.md #16; picture: docs/handoff/door-frames/explore-people.jpg) |
| P#232 `invites-mine` My invites · codes left, used and finished | `explore-invite` (P#236) | [ADD] 'My invites' row under the Campus Connector progress bar. Tap: Opens `invites-mine`. Sub line: '3 codes left this week'; after all used: 'All used'. (15-door-controls.md #17; picture: docs/handoff/door-frames/explore-invite.jpg) |
| P#240 `contest-entry` Photo contest · enter, one entry, vote and winner | `clash-hub` (P#237) | [FIX] The 'Photo contest' card is already drawn in 'This week's challenges' (earlier register said ADD). Tap: Opens `contest-entry`. Dark: the whole screen is behind campus_clash. (15-door-controls.md #18; picture: docs/handoff/door-frames/clash-hub.jpg) |
| P#243 `friends-drop` Friends’ Drop results · ranked | `drop-result` (P#254) | [ADD] Segmented control 'Campus / Friends' under the result card. Tap: 'Friends' swaps the lower area for `friends-drop` (ranked list of connections only). Campus is default and shows the empty area as drawn. (15-door-controls.md #19; picture: docs/handoff/door-frames/drop-result.jpg) |
| P#246 `streak-milestones` Streak · 7 and 100 days, and chat streaks | `streak-detail` (P#256) | [ADD] 'Milestones' row under the Streak-shield card. Tap: Opens `streak-milestones`. (15-door-controls.md #20; picture: docs/handoff/door-frames/streak-detail.jpg) |
| P#247 `points-page` Points · how I earned them | `streak-detail` (P#256) | [ADD] 'Points' chip on profile-me; 'Points' row on streak-detail. Tap: Both open `points-page`. (15-door-controls.md #21; picture: docs/handoff/door-frames/profile-me.jpg) |
| P#274 `chats-archived` Archived chats | `chats-list` (P#272) | [ADD] 'Archived' row at the top of the list (only when n > 0). Tap: Opens `chats-archived`. Row is hidden when no chat is archived. The 'Requests 2' chip in the strip is a different list; keep it. (15-door-controls.md #22; picture: docs/handoff/door-frames/chats-list.jpg) |
| P#296 `emoji-keyboard` Emoji and sticker keyboard | `chat-thread` (P#286) | [WIRE] Smiley in the message field. Tap: Opens `emoji-keyboard` (replaces the system keyboard; tabs Emoji / GIF (later) / Stickers, Recents first). (15-door-controls.md #23; picture: docs/handoff/door-frames/chat-thread.jpg) |
| P#316 `class-chat-extras` Class chat · info, ‘Seen by’ list and pinned mess… | `chat-course` (P#327) | [WIRE] Three drawn controls: header info, 'Seen by 62', pinned banner. Tap: info -> `class-chat-extras` (course info); 'Seen by 62' -> list sheet; banner -> scroll to the message, long-press on banner (rep only) -> Unpin. (15-door-controls.md #24; picture: docs/handoff/door-frames/chat-course.jpg) |
| P#348 `class-page-menu` Class page · files and three-dot menu | `class-detail` (P#347) | [FIX] The '...' is already drawn in the header (earlier register said ADD). Menu rows per the design: Add to calendar, Mute this class, Share, Report a problem with the course info. Tap: Opens `class-page-menu` (sheet). 'Leave class' is not designed: do not build it; membership comes from the course list. (15-door-controls.md #25; picture: docs/handoff/door-frames/class-detail.jpg) |
| P#358 `pq-answers` Past question · answers, votes and ‘marked correc… | `pq-detail` (P#359) | [ADD] 'All answers' row after the two Top answers. Tap: Opens `pq-answers`. (15-door-controls.md #26; picture: docs/handoff/door-frames/pq-detail.jpg) |
| P#369 `offline-files` My files · space used and removing a file | `library-mine` (P#368) | [FIX] Earlier register said 'My files row on library-mine'; library-mine IS the My files screen. Doors: a 'Manage' link on the 'Downloaded for offline' header, and a 'Downloads' row on settings-data. Tap: Both open `offline-files` (space used bar, swipe a file to remove from the phone). (15-door-controls.md #27; picture: docs/handoff/door-frames/library-mine.jpg) |
| P#455 `edit-profile-more` Edit profile · courses, study place, links and co… | `profile-edit` (P#464) | [ADD] Four rows continuing the list under 'Profile theme': Courses, Study place, Links, Cover. Tap: Each opens a small editor (no frame exists; spec in U-021 of 07-not-designed). Done saves all, Cancel discards. (15-door-controls.md #28; picture: docs/handoff/door-frames/profile-edit.jpg) |
| P#461 `saved-collections` Saved · open one, new collection and remove | `profile-saved` (P#484) | [FIX] The collections are already drawn as the 2x2 grid (earlier register said ADD a row); the + is drawn. Tap: Card -> `saved-collections` (open one). Plus -> 'New collection' sheet (name field + Create). Long-press a card: Rename / Delete. 'All posts' cannot be deleted. (15-door-controls.md #29; picture: docs/handoff/door-frames/profile-saved.jpg) |
| P#612 `admin-audit-detail` Admin · audit record details and filter | `admin-audit` (P#611) | [FIX] `admin-audit` is the frame that draws the audit list (4 rows). Earlier register guessed admin-security. Tap: A row opens `admin-audit-detail`. admin-audit itself opens from admin-dashboard ('Audit log') and from the admin tool list. (15-door-controls.md #30; picture: docs/handoff/door-frames/admin-audit.jpg) |

## INTENDED (35)

| Screen | Parent | How it is reached |
|---|---|---|
| P#006 `guest-home` Just looking around · guest view | `auth-welcome` (P#005) | The wiring table already names it: on auth-welcome the control 'Just looking around' goes here. The drawing shows that control without the tap. Build the tap. |
| P#016 `applock-why` Face ID · what it is for | `settings-applock` (P#505) | The wiring table already names it: on settings-applock the control 'Why' goes here. The drawing shows that control without the tap. Build the tap. |
| P#022 `su-lecturer` Lecturer sign-up | `su-role` (P#021) | The wiring table already names it: on su-role the control 'Lecturer' goes here. The drawing shows that control without the tap. Build the tap. |
| P#030 `su-photo-sheet` Sign-up · profile photo chooser | `su-details` (P#029) | The wiring table already names it: on su-details the control 'Photo' goes here. The drawing shows that control without the tap. Build the tap. |
| P#031 `su-dept-list` Sign-up · department list | `su-details` (P#029) | The wiring table already names it: on su-details the control 'Department' goes here. The drawing shows that control without the tap. Build the tap. |
| P#032 `su-level-list` Sign-up · level list | `su-details` (P#029) | The wiring table already names it: on su-details the control 'Level' goes here. The drawing shows that control without the tap. Build the tap. |
| P#081 `report-selfharm` Report · self-harm opens help straight away | `report-reasons` (P#080) | The wiring table already names it: on report-reasons the control 'Self-harm' goes here. The drawing shows that control without the tap. Build the tap. |
| P#107 `today-states` Today card · other days | `home-foryou` (P#069) | The wiring table already names it: on home-foryou the control 'Today' goes here. The drawing shows that control without the tap. Build the tap. |
| P#145 `anon-near-you` Anonymous · Near you | `pulse-feed` (P#129) | The wiring table already names it: on pulse-feed the control 'Near you' goes here. The drawing shows that control without the tap. Build the tap. |
| P#155 `edit-text` Edit · text on a photo | `create-captured` (P#169) | The wiring table already names it: on create-captured the control 'Faculty' goes here. The drawing shows that control without the tap. Build the tap. |
| P#163 `gallery-albums` Gallery · albums and limited access | `create-gallery` (P#189) | The wiring table already names it: on create-gallery the control 'Recents' goes here. The drawing shows that control without the tap. Build the tap. |
| P#174 `class-group-pick` Audience · choose a class group | `create-audience` (P#185) | The wiring table already names it: on create-audience the control 'class group' goes here. The drawing shows that control without the tap. Build the tap. |
| P#181 `topic-pick` Post details · topic | `create-share` (P#170) | The wiring table already names it: on create-share the control 'Topic' goes here. The drawing shows that control without the tap. Build the tap. |
| P#227 `study-partners` Study partners | `explore-home` (P#220) | The wiring table already names it: on explore-home the control 'Study partners' goes here. The drawing shows that control without the tap. Build the tap. |
| P#239 `clash-hot-take` Clash · the hot-take poll | `clash-hub` (P#237) | The wiring table already names it: on clash-hub the control 'Hot take' goes here. The drawing shows that control without the tap. Build the tap. |
| P#248 `badge-page` Badge page and ‘new badge’ | `explore-invite` (P#236) | The wiring table already names it: on explore-invite the control 'Campus Connector' goes here. The drawing shows that control without the tap. Build the tap. |
| P#273 `chats-unread` Chats · Unread, Groups and Courses filters | `chats-list` (P#272) | The wiring table already names it: on chats-list the control 'Unread' goes here. The drawing shows that control without the tap. Build the tap. |
| P#297 `send-photo` Send a photo or video · preview | `chat-attach` (P#324) | The wiring table already names it: on chat-attach the control 'Photos' goes here. The drawing shows that control without the tap. Build the tap. |
| P#299 `send-file-loc` Files and location in the chat | `chat-attach` (P#324) | The wiring table already names it: on chat-attach the control 'Location' goes here. The drawing shows that control without the tap. Build the tap. |
| P#300 `chat-poll-make` Poll in a chat · make and vote | `chat-attach` (P#324) | The wiring table already names it: on chat-attach the control 'Poll' goes here. The drawing shows that control without the tap. Build the tap. |
| P#301 `chat-contact-event` Contact and event in a chat | `chat-attach` (P#324) | The wiring table already names it: on chat-attach the control 'Contact' goes here. The drawing shows that control without the tap. Build the tap. |
| P#338 `video-call` Video call | `chat-call` (P#328) | The wiring table already names it: on chat-call the control 'Video' goes here. The drawing shows that control without the tap. Build the tap. |
| P#345 `exam-clash` Exams · resolve a clash | `timetable-exams` (P#379) | The wiring table already names it: on timetable-exams the control 'Tap to resolve' goes here. The drawing shows that control without the tap. Build the tap. |
| P#350 `notices-search` Notices · search, filter, follow and mute an offi… | `search-results` (P#223) | The wiring table already names it: on search-results the control 'Notices' goes here. The drawing shows that control without the tap. Build the tap. |
| P#351 `notice-actions` Notice · actions | `notice-detail` (P#355) | The wiring table already names it: on notice-detail the control 'Share' goes here. The drawing shows that control without the tap. Build the tap. |
| P#361 `gpa-add-course` GPA · add or change a course | `gpa-calc` (P#360) | The wiring table already names it: on gpa-calc the control 'Add course' goes here. The drawing shows that control without the tap. Build the tap. |
| P#375 `map-places` Map · search, place page, where I am and location… | `search-results` (P#223) | The wiring table already names it: on search-results the control 'Places' goes here. The drawing shows that control without the tap. Build the tap. |
| P#385 `roster-flagged` Lecturer · Flagged and Absent lists | `checkin-roster` (P#393) | The wiring table already names it: on checkin-roster the control 'Flagged' goes here. The drawing shows that control without the tap. Build the tap. |
| P#392 `checkin-end-confirm` Lecturer · end the session? | `checkin-lecturer-code` (P#391) | The wiring table already names it: on checkin-lecturer-code the control 'End' goes here. The drawing shows that control without the tap. Build the tap. |
| P#489 `notif-filters` Notifications · what each filter shows | `notifs` (P#486) | The wiring table already names it: on notifs the control 'Official' goes here. The drawing shows that control without the tap. Build the tap. |
| P#645 `class-moderate` Class group · remove a message or pause a student | `classrep-home` (P#644) | The wiring table already names it: on classrep-home the control 'Remove' goes here. The drawing shows that control without the tap. Build the tap. |
| P#646 `classrep-approvals` Class rep · check my classmates’ sign-ups | `classrep-home` (P#644) | The wiring table already names it: on classrep-home the control 'sign-ups' goes here. The drawing shows that control without the tap. Build the tap. |
| P#647 `classrep-post` Class rep · post to the class and see who read it | `classrep-home` (P#644) | The wiring table already names it: on classrep-home the control 'Post' goes here. The drawing shows that control without the tap. Build the tap. |
| P#651 `poll-new` Lecturer · make a class question poll | `class-poll` (P#667) | The wiring table already names it: on class-poll the control 'End' goes here. The drawing shows that control without the tap. Build the tap. |
| P#658 `lostfound-admin` Office · lost and found, library hours and new ar… | `office-home` (P#624) | The wiring table already names it: on office-home the control 'Lost' goes here. The drawing shows that control without the tap. Build the tap. |

## TRIGGER (33)

| Screen | Parent | How it is reached |
|---|---|---|
| P#008 `login-lookup` Share link · opened signed out | `auth-welcome` (P#005) | Deep link ?post= / ?profile= / ?notice= opened with no session. After sign-in the app resumes the same link (agent already built this). |
| P#012 `human-check` ‘Are you a person?’ check | `signin` (P#009) | Shown over signin or su-id only when the risk check trips (many tries from one device). BEHIND SWITCH security_captcha_enabled (dark). The PDF marks it NEW; it must be FLAG (D-014). |
| P#013 `signout-system` Signed out by the system | `home-foryou` (P#069) | Any API call returns session-ended (password changed elsewhere, device removed, 90 days idle). Replaces the current screen; one button -> signin. |
| P#020 `pw-new` Set a new password | `forgot-sent` (P#019) | Reached by the link in the reset email (outside the app), opened in the app or web. 'Open Mail' on forgot-sent only opens the mail app. |
| P#044 `su-under18` Under-18 safer defaults | `su-terms` (P#039) | After su-terms Continue, if the date of birth makes the person 16-17, show this once before the next step; Continue -> su-proof. |
| P#052 `su-under16` Sign-up · under 16 | `su-terms` (P#039) | After su-terms Continue, if age < 16. Final screen, no retry with another date on the same device session; only 'Close' -> auth-welcome. |
| P#054 `su-vouch-declined` Vouch · they said no | `su-vouch-wait` (P#053) | A vouch request was declined (push + in-app). Replaces su-vouch-wait; button 'Pick someone else' -> su-vouch-pick. |
| P#066 `add-to-home` Add to home screen (web app) | `home-foryou` (P#069) | WEB ONLY, never inside the installed app. Shown once after the 2nd visit on iOS Safari or Android Chrome; dismiss -> back to the feed. |
| P#067 `perm-push-off` Notifications are off · turn them back on | `notifs` (P#486) | Small banner at the top of notifs and settings-notifs when the OS permission is 'denied'. Tapping the banner opens this guide. |
| P#068 `perm-denied-set` Microphone, photos and location refused | `create-voice` (P#188) | After the OS refuses Microphone, Photos or Location at the moment of use (create-voice, chat voice note, create-gallery, anon-near-you). Android 'Don't allow' reaches it too (wiring rule). |
| P#122 `post-held` Post held for review | `create-uploading` (P#190) | After Post, if the server returns 'held for review' instead of 'posted'. Replaces create-posted. Button 'Okay' -> home-foryou. |
| P#141 `gist-blocked` Anonymous · stopped by the filter | `pulse-compose` (P#131) | Post pressed and the safety filter refuses. Stays on compose with what to change. |
| P#263 `wrapped-not-ready` Wrapped · not ready yet | `profile-me` (P#450) | Wrapped tile pressed before the semester ends or with < 14 days of activity. BEHIND SWITCH wrapped. |
| P#318 `cant-message` You can’t message this person | `chat-new` (P#284) | Pressing Message on a person who does not accept it (under-18 rule or privacy). Modal over the previous screen. |
| P#353 `emergency-student` Emergency message · what a student sees | `splash` (P#001) | Server push of type 'emergency' from management or security. Full screen over anything. Dismiss only with 'I've read this'. |
| P#408 `market-refused` After Publish · listing refused | `market-sell` (P#405) | Publish refused by the filter. BEHIND SWITCH marketplace. |
| P#414 `market-cant-18` Not allowed to sell · under 18 | `market-home` (P#396) | Under-18 account taps Sell. BEHIND SWITCH marketplace. |
| P#415 `market-cant-unverified` Not allowed to sell · not Verified yet | `market-home` (P#396) | Member who is not yet Verified taps Sell. BEHIND SWITCH marketplace. |
| P#419 `rides-accepted` Ride share · request accepted | `rides-requested` (P#426) | Driver accepts: push + this state of rides-tracking. BEHIND SWITCH rides. |
| P#420 `rides-arrived` Ride share · arrived | `rides-tracking` (P#427) | Driver at the gate: state of rides-tracking. BEHIND SWITCH rides. |
| P#460 `profile-missing` Profile · blocked, deleted or not found | `profile-other` (P#462) | Opening a profile that is blocked, deleted or not found. |
| P#533 `pw-expired` Reset link expired | `pw-new` (P#020) | Reset link older than its life, or already used. Button 'Send a new link' -> forgot. |
| P#535 `terms-new` New terms to accept | `splash` (P#001) | After any sign-in or cold start when the accepted Terms version is older than current. Blocks the app until Accept -> where the person was going; Decline -> sign out. |
| P#537 `acct-expired` Account expired or unavailable | `signin` (P#009) | Sign-in succeeds but the account is expired, graduated without a Graduate profile, or removed. One button -> contact support. |
| P#546 `state-offline` Offline (full screen) | `splash` (P#001) | Global: no network where there is nothing cached. Replaces the screen. |
| P#547 `state-error` Something went wrong | `splash` (P#001) | Global: unexpected failure. Plain words, Try again. |
| P#548 `state-slow` Slow network | `splash` (P#001) | Global: banner after 6 s of waiting. |
| P#549 `state-maintenance` Maintenance | `splash` (P#001) | Server flag 'maintenance'. Replaces every screen. |
| P#550 `state-update` Update required | `splash` (P#001) | Server says build too old. Blocks until updated (Android: flexible update, see android-more). |
| P#551 `state-blocked` Account suspended | `signin` (P#009) | Account suspended. Shown on every launch until lifted. |
| P#552 `state-ratelimit` Too many attempts | `signin` (P#009) | Too many attempts on any form; countdown. |
| P#553 `state-camera-denied` Camera permission denied | `create-camera` (P#153) | OS refused Camera. Same layout as perm-denied-set. |
| P#554 `state-404` Post not found | `login-lookup` (P#008) | Link to a post that is gone. |

## GESTURE (11)

| Screen | Parent | How it is reached |
|---|---|---|
| P#074 `home-refresh` Home · Pull to refresh | `home-foryou` (P#069) | Pull down on any Home tab. Not a route. |
| P#077 `home-like-burst` Double-tap like burst | `post-detail` (P#113) | Double-tap a photo anywhere (feed, post-detail, photo-fullscreen). Not a route. |
| P#118 `comment-menu-other` Comment menu · someone else’s | `comments-sheet` (P#115) | Long-press or the ... on another person's comment. |
| P#119 `comment-menu-own` Comment menu · your own | `comments-sheet` (P#115) | Long-press or the ... on your own comment. Edit free for 15 minutes; Delete -> post-delete-comment. |
| P#138 `gist-react` Anonymous · reactions | `pulse-feed` (P#129) | Tap a count to react; long-press for all emoji. Not a route. |
| P#206 `notice-react` Official notice story · react | `notice-story` (P#205) | Reaction row at the bottom of an official notice story (five safe reactions). |
| P#275 `chat-swipe-actions` Chats · swipe right and hold | `chats-list` (P#272) | Swipe right: Pin, Read/Unread. Swipe left: Mute, Archive, Delete. Hold = menu. |
| P#289 `msg-menu-mine` Message menu · your message | `chat-thread` (P#286) | Long-press your own bubble. REPLACES chat-menu (D-013). |
| P#290 `msg-menu-other` Message menu · someone else’s message | `chat-thread` (P#286) | Long-press someone else's bubble. REPLACES chat-menu (D-013). |
| P#295 `reactions-all` Reactions · all emoji and who reacted | `chat-thread` (P#286) | The '+' in the reaction bar, or tap the reaction under a bubble. |
| P#302 `voice-locked` Voice note · locked, listen first, playing | `chat-thread` (P#286) | Hold the mic, slide up to lock; Stop to listen; then send. |

## STATE (50)

| Screen | Parent | How it is reached |
|---|---|---|
| P#010 `signin-typing` Sign in · typing | `signin` (P#009) | Keyboard open on the sign-in form. Same route, focus state; page lifts above the keyboard. |
| P#011 `signin-error` Sign in · wrong password | `signin` (P#009) | Server answered 'wrong password' or 'no such ID'. Same route; typed ID is kept; red well + message. 'Reset password' goes to forgot. |
| P#027 `su-id-format` Sign-up · matric number looks wrong | `su-id` (P#026) | Inline error while typing in su-id when the pattern does not match GSU/yy/DEP/nnnn. Same route. |
| P#028 `su-id-exists` Sign-up · this ID already has an account | `su-id` (P#026) | Server says the ID is registered. Same route, two buttons: Sign in instead -> signin, Reset my password -> forgot. |
| P#033 `su-handle-taken` Sign-up · handle problems | `su-details` (P#029) | Handle field error states (taken + three free alternatives, too short, bad characters). Same route. NOT a destination even though the wiring table points the Handle row here. |
| P#046 `su-invite-bad` Sign-up · invite code problems | `su-invite` (P#045) | Error text under the invite-code field after Apply. 'Skip' -> su-pending. |
| P#073 `home-loading` Home · Loading skeleton | `home-foryou` (P#069) | First paint of any Home tab before data arrives. Skeletons, no spinner. |
| P#075 `home-newposts` Home · New posts pill | `home-foryou` (P#069) | Floating pill when new posts arrive while scrolled down. Tap = scroll to top + toast 'Back to the top' (wiring rule). |
| P#084 `home-offline` Home · Offline | `home-foryou` (P#069) | No network. Cached feed stays readable; banner; queued likes and posts. |
| P#090 `poll-before` Poll · before you vote | `home-poll` (P#085) | Poll card before the person votes. Same card as home-poll. |
| P#091 `poll-final` Poll · finished | `home-poll` (P#085) | Poll card after the end time. Same card. |
| P#096 `home-empty-following` Connections · Empty | `home-following` (P#071) | Zero connections or nothing recent. One CTA -> explore-people. |
| P#108 `feed-exam-mode` Exam season feed | `home-foryou` (P#069) | Calendar-driven: active when today falls inside the exam window held in timetable-exams. No door. |
| P#109 `feed-ends` Feed · the ends | `home-foryou` (P#069) | Four endings, each is the bottom of a list (For You empty, Campus empty, caught up, load-more failed). |
| P#121 `comments-empty` Comments · none yet and could not load | `comments-sheet` (P#115) | Zero comments, or the load failed (Try again). |
| P#124 `compose-suggest` Composer · @mentions and #topics | `create-share` (P#170) | Keyboard state while typing @ or # in create-text, create-share or comment-typing. |
| P#125 `link-preview` Links · preview inside a post | `post-detail` (P#113) | Pasted link renders as a preview card; tapping it opens leaving-app. |
| P#139 `gist-under18` Anonymous · locked for under 18 | `pulse-compose` (P#131) | Composer for an under-18 account: read-only explanation, button 'Post normally' -> create-menu. |
| P#143 `anon-comments-off` Anonymous · comments switched off (launch setting) | `pulse-detail` (P#130) | Quiet line shown instead of the comment box while switch anonymous_comments is dark (launch). |
| P#146 `anon-states` Anonymous · empty, loading and could not load | `pulse-feed` (P#129) | Empty, loading, failed, and nothing-for-this-department states of the Anonymous feed. |
| P#151 `pulse-hidden` Anonymous · sensitive content hidden | `pulse-feed` (P#129) | A card that is auto-blurred or heavily reported: one-tap reveal. 'See support' -> get-help. |
| P#176 `voice-review` Voice post · after recording | `create-voice` (P#188) | After Stop on create-voice: listen back, retry, add words, Post. |
| P#178 `upload-failed` Upload failed, too long or too big | `create-uploading` (P#190) | Progress card turns into one of three failure notes (failed, too long, too big). 'Save as draft' -> drafts. |
| P#200 `moment-noviewers` My Moment · nobody has viewed it yet | `moments-mine` (P#198) | Empty state of the viewers sheet. |
| P#201 `moment-reply-sent` Moment · reply sent | `moment-reply` (P#196) | After Send. Chip 'Sent to Hauwa - Open chat' -> chat-thread. |
| P#204 `moment-states` Moments · loading, failed and ended | `moments-viewer` (P#195) | Loading ring, tap-to-retry on failure, 'That Moment has ended'. |
| P#213 `clip-comment-box` Clip comments · write a comment | `clips-comments` (P#219) | The same comments sheet with the keyboard open and the text box focused. Door is the comment button on the rail (agent added it). |
| P#214 `clips-tabs-states` Clips · Connected tab, empty and loading | `clips-viewer` (P#207) | Connected tab, its empty state, and loading. |
| P#230 `explore-states` Explore · launch version, empty, loading and fail… | `explore-home` (P#220) | Launch version (Market and Rides tiles removed because their switches are dark), empty, loading, failed. |
| P#241 `drop-states` Daily Drop · played, missed and time ran out | `drop-play` (P#253) | Played, missed (come back tomorrow) and time-out states of the Drop. |
| P#242 `drop-types` Daily Drop · puzzle and hot-take types | `drop-play` (P#253) | Word-puzzle and hot-take Drop types. Same route. |
| P#287 `chat-typing` Chat · typing | `chat-thread` (P#286) | Keyboard open; send replaces mic once text exists. |
| P#304 `msg-not-sent` Message not sent | `chat-thread` (P#286) | Red '!' on a bubble. Tap: Try again or Delete. |
| P#305 `chat-new-msgs` New messages line, ‘Latest’ button and loading ol… | `chat-thread` (P#286) | New-messages line, 'v 12' Latest button and older-messages loading. |
| P#306 `group-mention` Group · mention someone | `chat-group` (P#325) | Keyboard state when typing @ in a group. |
| P#317 `chat-blocked` Blocked chat · cannot write | `chat-thread` (P#286) | Chat with someone you blocked: composer replaced by Unblock. |
| P#321 `chat-empty-fail` New chat with no messages, and chat didn’t load | `chat-thread` (P#286) | New chat with no messages (starters) or the load failed. |
| P#330 `chats-empty` Chats · empty | `chats-list` (P#272) | First-run inbox. CTA -> chat-new. |
| P#339 `campus-offline` Campus · Offline recovery | `campus-today` (P#333) | No network on the Campus tab: cached timetable and notices plus a Sync button. |
| P#342 `timetable-free` Timetable · free day, empty and changed classes | `timetable-day` (P#340) | Free day / no classes yet / changed classes. |
| P#381 `checkin-states` Check-in · no class now, already in, closed, no n… | `checkin-student` (P#380) | No class now / already in / session closed / no network. |
| P#399 `market-nothing` Market · nothing found | `market-home` (P#396) | Search or filter with no result. BEHIND SWITCH marketplace. |
| P#400 `market-loading` Market · loading | `market-home` (P#396) | Skeleton. BEHIND SWITCH marketplace. |
| P#439 `ticket-pay-failed` Pay for a ticket · payment failed | `ticket-pay` (P#438) | Payment failed. BEHIND SWITCH paid_tickets. |
| P#442 `ticket-used` My tickets · a used ticket | `tickets-mine` (P#441) | A used ticket row. BEHIND SWITCH paid_tickets. |
| P#443 `event-cancelled` My tickets · event cancelled | `tickets-mine` (P#441) | Cancelled event row with refund line. BEHIND SWITCH paid_tickets. |
| P#458 `connections-rest` Connections · both lists, remove, search and none… | `profile-followers` (P#475) | Remove, search and empty states of both connection lists. |
| P#472 `plus-failed` GSU Connect Plus · payment failed | `plus-sheet` (P#469) | Payment failed. BEHIND SWITCH gsu_plus. |
| P#532 `su-failed` Sign-up · couldn’t send | `su-invite` (P#045) | Network or server failure on the final submit (the step whose Continue/Skip leads to su-pending). Keep every answer; 'Try again' resubmits. |
| P#557 `state-skeleton-chat` Chats · loading skeleton | `chats-list` (P#272) | Loading skeleton of Chats. |

## VARIANT (13)

| Screen | Parent | How it is reached |
|---|---|---|
| P#070 `home-foryou-anon` For You · anonymous post up close | `home-foryou` (P#069) | An anonymous card inside the feed (max 1 in 6, never on Connections). Tap opens pulse-detail. This frame is a close-up reference of that card, not a route. |
| P#086 `post-multi` Feed · post with several photos | `home-foryou` (P#069) | Feed card with several photos. Tapping a photo -> photo-fullscreen at that index. |
| P#087 `post-video` Feed · video post (poster first) | `home-foryou` (P#069) | Feed video card. Tap = play; tap card body -> post-detail. |
| P#088 `post-voice-text` Feed · voice post and coloured text post | `home-foryou` (P#069) | Voice and coloured-text card looks in the feed. |
| P#089 `post-cards` Feed · event, notice, deal, item, file and shared… | `home-foryou` (P#069) | Event/notice/deal/item/file/shared card family. Each card's one button is already wired (Going->event-detail, Read->notice-detail, Get->deal-detail, View->market-listing, Open->book-detail). |
| P#094 `post-reshared` Feed · a reshared post | `home-foryou` (P#069) | A reshared post in the feed. Top line -> profile-other of the resharer; body -> the original post-detail. |
| P#095 `home-sponsored` Feed · Sponsored deal | `home-foryou` (P#069) | Sponsored card. BEHIND SWITCH sponsored_posts (dark): the whole card, the 'Why am I seeing this?' door and sponsor-why vanish when dark. |
| P#137 `gist-media-feed` Anonymous · photo post and poll post in the feed | `pulse-feed` (P#129) | Photo gist and poll gist card looks. |
| P#140 `anon-staff-view` Anonymous · lecturer, staff and management view | `pulse-feed` (P#129) | Role view: lecturer/staff read but cannot post or react; management sees only totals and themes. |
| P#152 `pulse-voice` Anonymous · voice gist | `pulse-feed` (P#129) | Voice gist card (pitch-shifted audio with waveform). |
| P#202 `moment-video` Video Moment · sound, pause and the 30-second lim… | `moments-viewer` (P#195) | A video Moment: sound, hold-to-pause, 30 s limit bar. |
| P#303 `bubble-types` Bubbles · reply, forwarded, edited and link | `chat-thread` (P#286) | Reply, forwarded, edited and link bubble looks. |
| P#488 `notif-rows-more` Notifications · reply, vouch, reminders, results … | `notifs` (P#486) | More notification row types (reply, vouch, reminders, results, trip). |

## FLAGOFF (4)

| Screen | Parent | How it is reached |
|---|---|---|
| P#144 `anon-comment-menu` Anonymous comment · menu (when comments are on) | `pulse-detail` (P#130) | Only exists when anonymous_comments is ON. Dark at launch. |
| P#147 `anon-off` Anonymous switched off | `explore-home` (P#220) | An admin turned 'confessions' off while someone is inside Anonymous. If the switch is off BEFORE opening, hide the Anonymous tile on explore-home instead. |
| P#336 `call-incoming` Call · incoming, ringing, missed, ended | `chats-list` (P#272) | Incoming call. BEHIND SWITCH voice_calls (dark). Opened by a call push; hide the call-list door when dark. |
| P#564 `feature-off` Feature switched off while you’re using it | - | A switch flipped off while someone is on that feature's screen. Applies to every FLAG screen. |

## PLATFORM (4)

| Screen | Parent | How it is reached |
|---|---|---|
| P#565 `lib-layouts` Layouts · small phones, largest text, tablet and … | - | Small phones (320), largest text, tablet and computer layouts. |
| P#574 `admin-scoped` Faculty, department and school admins · what a sm… | `admin-dashboard` (P#569) | What a faculty/department/school admin sees (smaller scope). Role variant of the same console. |
| P#596 `admin-web` Admin and management on a computer | `admin-dashboard` (P#569) | Computer layout of the console (>= 1024 px). |
| P#641 `android-more` Android · refused permissions, back button, share… | - | Android-only moments: refused permissions with 'Don't ask again', predictive back, system share sheet, photo picker, date/time pickers, flexible update. |

## REFERENCE (7)

| Screen | Parent | How it is reached |
|---|---|---|
| P#555 `state-toasts` Toasts & banners | - | Reference sheet of toasts and banners. Not a route. |
| P#556 `state-empty-saved` Empty states library | - | Empty-state library. Not a route. |
| P#558 `lib-loading` Library · loading skeletons for every list | - | Library: skeletons for every list. |
| P#559 `lib-errors` Library · could not load and offline, shared by e… | - | Library: could-not-load and offline blocks. |
| P#560 `lib-forms` Library · form mistakes and buttons while they wo… | - | Library: form errors and busy buttons. |
| P#561 `lib-confirms` Library · every confirm box | - | Library: every confirm box. |
| P#562 `lib-toasts` Library · short messages with words and icons | - | Library: toast wording and icons. |

## OUTSIDE (3)

| Screen | Parent | How it is reached |
|---|---|---|
| P#566 `outside-emails` Emails · code, reset, approved, not approved, rem… | - | Emails: code, reset, approved, not approved, reminder, message. Sent by Brevo; not app screens. |
| P#567 `outside-website` Website · front page, download, delete account an… | - | gsuconnect.com front page, download, delete-account page, 404. Web only. |
| P#568 `outside-safety-icons` Public safety page, app icon, Android splash and … | - | Public safety page, app icon, Android splash, store pictures. |

## Dead ends (20): no Back and no forward door

| Screen | Exit |
|---|---|
| P#001 `splash` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#196 `moment-reply` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#202 `moment-video` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#204 `moment-states` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#213 `clip-comment-box` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#353 `emergency-student` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#394 `checkin-projector` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#446 `event-scan` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#495 `widget` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#496 `widget-more` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#546 `state-offline` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#549 `state-maintenance` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#555 `state-toasts` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#556 `state-empty-saved` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#563 `update-progress` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#566 `outside-emails` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#567 `outside-website` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#568 `outside-safety-icons` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#596 `admin-web` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
| P#641 `android-more` | No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer. |
