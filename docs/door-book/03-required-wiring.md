# 03 · Required wiring (rules that never fire in the drawing)

195 of 570 rules. Each line: on this screen, the control whose label contains the text must do what the rule says.

## Navigation (build the tap)

| On screen | Control label contains | Goes to |
|---|---|---|
| P#005 `auth-welcome` | Just looking around | P#006 `guest-home` |
| P#011 `signin-error` | Reset password | P#018 `forgot` |
| P#015 `applock-offer` | Not now | P#069 `home-foryou` |
| P#015 `applock-offer` | Turn on | P#014 `faceid` |
| P#015 `applock-offer` | Why | P#016 `applock-why` |
| P#019 `forgot-sent` | Back to sign in | P#009 `signin` |
| P#021 `su-role` | Lecturer | P#022 `su-lecturer` |
| P#021 `su-role` | Staff | P#023 `su-staff` |
| P#021 `su-role` | Applicant | P#024 `su-applicant` |
| P#029 `su-details` | Photo | P#030 `su-photo-sheet` |
| P#029 `su-details` | Department | P#031 `su-dept-list` |
| P#029 `su-details` | Level | P#032 `su-level-list` |
| P#029 `su-details` | Handle | P#033 `su-handle-taken` |
| P#045 `su-invite` | Apply | P#046 `su-invite-bad` |
| P#046 `su-invite-bad` | Skip | P#047 `su-pending` |
| P#047 `su-pending` | Edit | P#050 `su-edit-waiting` |
| P#057 `setup-courses` | Continue | P#058 `setup-interests` |
| P#069 `home-foryou` | Today | P#107 `today-states` |
| P#078 `post-menu` | Report | P#080 `report-reasons` |
| P#080 `report-reasons` | Self-harm | P#081 `report-selfharm` |
| P#080 `report-reasons` | Suicide | P#081 `report-selfharm` |
| P#104 `home-dept` | Computer Science | P#105 `dept-members` |
| P#129 `pulse-feed` | Near you | P#145 `anon-near-you` |
| P#169 `create-captured` | Faculty | P#155 `edit-text` |
| P#170 `create-share` | Topic | P#181 `topic-pick` |
| P#178 `upload-failed` | Save as | P#177 `drafts` |
| P#185 `create-audience` | Close friends | P#173 `close-friends` |
| P#185 `create-audience` | class group | P#174 `class-group-pick` |
| P#189 `create-gallery` | Recents | P#163 `gallery-albums` |
| P#194 `create-menu` | Draft | P#177 `drafts` |
| P#197 `moment-menu` | Report | P#080 `report-reasons` |
| P#218 `clips-publish` | Post Clip | P#069 `home-foryou` |
| P#220 `explore-home` | Study partners | P#227 `study-partners` |
| P#220 `explore-home` | Clubs | P#228 `clubs` |
| P#222 `search-recent` | Dr. Abdullahi | P#223 `search-results` |
| P#223 `search-results` | People | P#224 `search-people-tab` |
| P#223 `search-results` | Courses | P#231 `course-page` |
| P#223 `search-results` | Places | P#375 `map-places` |
| P#223 `search-results` | Notices | P#350 `notices-search` |
| P#236 `explore-invite` | Campus Connector | P#248 `badge-page` |
| P#237 `clash-hub` | Science | P#238 `clash-voted` |
| P#237 `clash-hub` | Hot take | P#239 `clash-hot-take` |
| P#254 `drop-result` | Share | P#249 `share-pictures` |
| P#256 `streak-detail` | Share | P#249 `share-pictures` |
| P#256 `streak-detail` | Shield | P#245 `streak-lost` |
| P#272 `chats-list` | Unread | P#273 `chats-unread` |
| P#272 `chats-list` | Groups | P#273 `chats-unread` |
| P#272 `chats-list` | Courses | P#273 `chats-unread` |
| P#272 `chats-list` | Requests | P#283 `chat-requests` |
| P#284 `chat-new` | New group | P#307 `group-pick` |
| P#288 `chat-menu` | Forward | P#294 `forward-pick` |
| P#288 `chat-menu` | Delete | P#291 `delete-msg` |
| P#288 `chat-menu` | Reply | P#322 `chat-reply` |
| P#324 `chat-attach` | Poll | P#300 `chat-poll-make` |
| P#324 `chat-attach` | Contact | P#301 `chat-contact-event` |
| P#324 `chat-attach` | Event | P#301 `chat-contact-event` |
| P#324 `chat-attach` | Location | P#299 `send-file-loc` |
| P#324 `chat-attach` | Document | P#299 `send-file-loc` |
| P#324 `chat-attach` | Photos | P#297 `send-photo` |
| P#324 `chat-attach` | Camera | P#297 `send-photo` |
| P#326 `group-info` | Mute | P#312 `mute-times` |
| P#326 `group-info` | Add | P#307 `group-pick` |
| P#328 `chat-call` | Video | P#338 `video-call` |
| P#333 `campus-today` | Class group | P#327 `chat-course` |
| P#339 `campus-offline` | Contact support | P#525 `settings-help` |
| P#340 `timetable-day` | + | P#341 `class-add` |
| P#349 `notices-list` | Study Library | P#364 `library-home` |
| P#355 `notice-detail` | Share | P#351 `notice-actions` |
| P#355 `notice-detail` | Download | P#352 `notice-attachment` |
| P#356 `pq-list` | CSC | P#357 `pq-course` |
| P#356 `pq-list` | upload | P#366 `library-upload` |
| P#360 `gpa-calc` | Add course | P#361 `gpa-add-course` |
| P#360 `gpa-calc` | Cumulative | P#362 `gpa-history` |
| P#360 `gpa-calc` | Goal | P#362 `gpa-history` |
| P#364 `library-home` | CSC | P#378 `library-states` |
| P#364 `library-home` | MTH | P#378 `library-states` |
| P#364 `library-home` | STA | P#378 `library-states` |
| P#364 `library-home` | GST | P#378 `library-states` |
| P#372 `deals-list` | Mama Put | P#626 `deal-detail` |
| P#379 `timetable-exams` | Tap to resolve | P#345 `exam-clash` |
| P#391 `checkin-lecturer-code` | End | P#392 `checkin-end-confirm` |
| P#393 `checkin-roster` | Flagged | P#385 `roster-flagged` |
| P#393 `checkin-roster` | Absent | P#385 `roster-flagged` |
| P#395 `checkin-summary` | Share | P#386 `attendance-export` |
| P#396 `market-home` | ₦ | P#401 `market-listing` |
| P#424 `rides-inbox` | Accept | P#427 `rides-tracking` |
| P#427 `rides-tracking` | Leave trip | P#431 `rides-leave` |
| P#430 `rides-safety` | Report | P#080 `report-reasons` |
| P#432 `rides-rate` | Done | P#069 `home-foryou` |
| P#434 `events-home` | Faculty Week | P#435 `event-detail` |
| P#434 `events-home` | ₦ | P#435 `event-detail` |
| P#435 `event-detail` | Get ticket | P#438 `ticket-pay` |
| P#462 `profile-other` | Amina Bello | P#457 `connect-states` |
| P#464 `profile-edit` | Name | P#522 `account-correct` |
| P#486 `notifs` | Official | P#489 `notif-filters` |
| P#487 `notif-types` | Join | P#325 `chat-group` |
| P#487 `notif-types` | Play now | P#253 `drop-play` |
| P#487 `notif-types` | Why | P#123 `post-removed` |
| P#487 `notif-types` | Appeal | P#520 `appeal-write` |
| P#505 `settings-applock` | Why | P#016 `applock-why` |
| P#510 `settings-appearance` | See-through | P#511 `settings-visual` |
| P#525 `settings-help` | Search | P#526 `help-rest` |
| P#528 `terms-page` | Contents | P#529 `legal-contents` |
| P#588 `admin-flags` | Anonymous comments | P#589 `admin-flag-confirm` |
| P#590 `admin-partners` | Partners | P#595 `admin-partner-tabs` |
| P#590 `admin-partners` | Billing | P#595 `admin-partner-tabs` |
| P#593 `admin-content` | + | P#594 `studio-compose` |
| P#593 `admin-content` | Clash | P#594 `studio-compose` |
| P#593 `admin-content` | Spotlight | P#594 `studio-compose` |
| P#608 `admin-moderation` | tap to reveal | P#584 `admin-report-open` |
| P#624 `office-home` | Lost | P#658 `lostfound-admin` |
| P#624 `office-home` | Notices | P#664 `office-post` |
| P#629 `sponsor-home` | Billing | P#630 `business-billing` |
| P#637 `android-fingerprint` | Cancel | P#009 `signin` |
| P#638 `android-permission` | Don’t allow | P#068 `perm-denied-set` |
| P#638 `android-permission` | Don't allow | P#068 `perm-denied-set` |
| P#639 `android-notifs` | Reply | P#286 `chat-thread` |
| P#642 `lect-home` | CSC 205 | P#654 `my-classes` |
| P#642 `lect-home` | Office hours | P#649 `office-hours` |
| P#644 `classrep-home` | Remove | P#645 `class-moderate` |
| P#644 `classrep-home` | sign-ups | P#646 `classrep-approvals` |
| P#644 `classrep-home` | Post | P#647 `classrep-post` |
| P#665 `notice-create` | Send to | P#656 `notice-audience` |
| P#665 `notice-create` | Expires | P#656 `notice-audience` |
| P#667 `class-poll` | End | P#651 `poll-new` |

## Sheet targets (D-008): implement as state/filter on the owning screen, not a route

| On screen | Control | Target sheet |
|---|---|---|
| `post-own-menu` | Turn off comments | `post-states` |
| `clash-hub` | Science | `clash-voted` |
| `chats-list` | Unread | `chats-unread` |
| `chats-list` | Groups | `chats-unread` |
| `chats-list` | Courses | `chats-unread` |
| `library-home` | CSC | `library-states` |
| `library-home` | MTH | `library-states` |
| `library-home` | STA | `library-states` |
| `library-home` | GST | `library-states` |
| `focus-timer` | Pause | `focus-states` |
| `focus-timer` | Study with a friend | `focus-states` |
| `deal-detail` | [Bookmark] | `deal-states` |
| `deal-detail` | [Clock] Valid until Friday, 8 PM | `deal-states` |
| `profile-other` | Connect | `connect-states` |
| `profile-other` | Amina Bello | `connect-states` |
| `settings-download-data` | Format ZIP · JSON + media | `download-data-states` |
| `settings-download-data` | Ready in Up to 24 hours | `download-data-states` |
| `home-foryou` | Today | `today-states` |

## Toast used as a placeholder for an undesigned screen (D-018)

| On screen | Control | Toast |
|---|---|---|
| `forgot-sent` | Open Mail | Opening your mail app… |
| `campus-map` | Go | Opening directions… |
| `market-sell` | Add | Choose a photo… |
| `state-camera-denied` | Open Settings | Opening phone Settings… |
| `drafts` | Edit | Select drafts to delete |
| `moments-history` | Select | Select Moments |
| `chat-info` | Edit | Edit contact |
| `chat-notifs-one` | Notification sound | Choose a sound |
| `office-student-page` | Your open | Opening your request… |
| `profile-photo-sheet` | [FaceSlightlySmiling] Ready-made pic | Choose a picture |
| `profile-photo-sheet` | [CaseUpper] Use my initials | Choose a picture |
| `admin-dept-open` | [BookOpen] CSC 301 · Operating Syste | Opening… |
| `admin-dept-open` | [BookOpen] CSC 205 · Data Structures | Opening… |
| `admin-report-open` | Account history 1 strike [ChevronRig | Opening… |
| `admin-report-open` | Earlier reports 2 dismissed [Chevron | Opening… |
| `admin-keywords` | [MessageSquareExclamationPoint] Bloc | Opening the list… |
| `admin-keywords` | [UserX] Protected names 31 [ChevronR | Opening the list… |
| `admin-keywords` | [Link] Blocked links 23 [ChevronRigh | Opening the list… |

## Wiring faults corrected (D-004 to D-007, D-009)

| Screen | Was | Now |
|---|---|---|
| `create-captured` | Download/Type/Smiley/Pencil/Music/Crop -> edit-stickers | Type->edit-text, Smiley->edit-stickers, Pencil->edit-draw, Music->edit-music, Crop->edit-crop, Download->toast 'Saved to your phone' |
| `photo-fullscreen` | [Download] -> toast 'Liked' | toast 'Saved to your phone' |
| `create-video` | [Settings2],[SwitchCamera] -> create-captured | Settings2->cam-tools; SwitchCamera flips in place |
| `home-foryou` | Today -> today-states | Today -> campus-today |
| `clips-publish` | Post Clip -> home-foryou | Post Clip -> clips-viewer + toast 'Posted' |
