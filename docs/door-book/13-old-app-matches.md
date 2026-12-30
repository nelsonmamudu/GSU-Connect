# 13 · The 99 old-app matches as readable data

Slug -> old app screen -> image file. Files: `old-app/<code>.webp` (400x867; the 780x1690 version is the URL column). Same data: `old-app-matches.csv` / `.json`.

## How each was checked

* **Names**: all 99 codes and titles were compared with the side-by-side catalogue (`data.json`): 0 mismatches.
* **Grade**: EXACT = same title and job; SHARED = the old app had one screen for several new screens (the new ones are new states or variants of it); CLOSE = similar job, different title; WEAK = the old screen was opened and does not really show this; NONE = the old app has nothing like it (the row should read 'nothing in the app yet').
* **By eye**: rows with `by eye = yes` had the new frame and the old screenshot put side by side. The other rows were checked by title only. Spot-check them by opening the file.

Result: EXACT 59, CLOSE 19, SHARED 9, NONE 8, WEAK 4; looked at by eye: 99.

| P# | slug | old code | old screen | grade | by eye | file | note |
|---|---|---|---|---|---|---|---|
| 113 | `post-detail` | C-024 | Post · scrolled 1 | SHARED | yes | old-app/C-024.webp | old Post screen = this post with its replies (scrolled); the new frame is the top of the post |
| 128 | `post-edit` | C-040 (was C-024) | New post | CLOSE | yes | old-app/C-040.webp | was C-024 (a post with replies: wrong). The old app has no edit screen; nearest is the New post composer |
| 132 | `gists-mine` | C-054 (was C-024) | My posts · empty | EXACT | yes | old-app/C-054.webp | was C-024 (wrong). The old 'My posts' screen is the list of your anonymous posts (cards with counts) |
| 133 | `gist-menu-other` | C-025 | Post menu | CLOSE | yes | old-app/C-025.webp | old has a small post menu (Share, Copy link); the new anonymous menu is a bottom sheet with more rows |
| 134 | `gist-menu-own` | C-025 | Post menu | CLOSE | yes | old-app/C-025.webp | old post menu; the new own-post sheet has Copy link and Delete only |
| 153 | `create-camera` | C-062 (was G-035) | Moment camera | CLOSE | yes | old-app/C-062.webp | was G-035 (the Create menu: wrong). The only old camera is the Moment camera |
| 170 | `create-share` | C-040 (was C-024) | New post | CLOSE | yes | old-app/C-040.webp | was C-024 (wrong). Nearest is the old New post composer |
| 174 | `class-group-pick` | C-042 | Audience · My class | CLOSE | yes | old-app/C-042.webp | old shows the composer with the My class tab; the new frame is the class list sheet |
| 185 | `create-audience` | C-041 | Audience · My dept | EXACT | yes | old-app/C-041.webp | same 'Who can see this?' sheet |
| 187 | `create-poll` | C-047 (was G-035) | New poll | EXACT | yes | old-app/C-047.webp | was G-035 (the Create menu). Old has a New poll screen |
| 188 | `create-voice` |  (was G-035) |  | NONE | yes |  | was G-035 (the Create menu, which only lists Voice). The old app has no voice composer |
| 191 | `create-posted` | C-046 | Posted | EXACT | yes | old-app/C-046.webp | same 'Posted' banner on Home |
| 194 | `create-menu` | G-035 | Create | EXACT | yes | old-app/G-035.webp | same Create menu (new one has more tiles) |
| 195 | `moments-viewer` | C-056 | Moment viewer | EXACT | yes | old-app/C-056.webp | same story viewer |
| 198 | `moments-mine` | C-056 | Moment viewer | SHARED | yes | old-app/C-056.webp | same old story viewer; the 'Viewed by' sheet is new |
| 201 | `moment-reply-sent` | C-061 | Moment reply sent | CLOSE | yes | old-app/C-061.webp | title matches; the old frame shows the story viewer with the reply bar; the 'Sent to ... Open chat' pill is new |
| 209 | `sound-page` |  (was C-057) |  | NONE | yes |  | was C-057 'Sound on' (a story with sound). The old app has no sound page |
| 218 | `clips-publish` | C-064 (was C-024) | Review the clip | WEAK | yes | old-app/C-064.webp | was C-024 (wrong). Nearest is the old 'Your moment' review (Retake / Share to Moments); it has no caption, topics or audience |
| 220 | `explore-home` | G-001 | Explore · People | CLOSE | yes | old-app/G-001.webp | old is Explore with a People list; the new frame is a hub with tiles |
| 223 | `search-results` | G-025 | Search results | EXACT | yes | old-app/G-025.webp | same grouped results |
| 225 | `explore-filters` | G-010 | Filters | EXACT | yes | old-app/G-010.webp | same Filters sheet |
| 233 | `search-empty` | G-026 (was G-025) | Search · nothing found | EXACT | yes | old-app/G-026.webp | was G-025 (results). Old has a 'nothing found' screen |
| 234 | `explore-people` | G-002 | People · scrolled 1 | CLOSE | yes | old-app/G-002.webp | old is a list; the new frame is a grid of cards |
| 273 | `chats-unread` | D-003 | Filter · Unread | EXACT | yes | old-app/D-003.webp | same title and job |
| 274 | `chats-archived` | D-015 | Archived chats | EXACT | yes | old-app/D-015.webp | same title and job |
| 275 | `chat-swipe-actions` | D-008 | Swipe right on a chat | EXACT | yes | old-app/D-008.webp | same title and job |
| 278 | `chat-info` | E-008 | Person info | EXACT | yes | old-app/E-008.webp | same title and job |
| 279 | `chat-search-in` | E-022 | Search inside this chat | EXACT | yes | old-app/E-022.webp | same title and job |
| 280 | `chat-media` | E-003 | File in a chat | WEAK | yes | old-app/E-003.webp | the old frame is a file bubble in a thread; the old app has no media gallery |
| 281 | `starred` | D-046 | Starred | EXACT | yes | old-app/D-046.webp | same title and job |
| 283 | `chat-requests` |  (was D-056) |  | NONE | yes |  | was D-056 (a message bubble). The old app has no message requests |
| 284 | `chat-new` | D-022 | New chat | EXACT | yes | old-app/D-022.webp | same title and job |
| 285 | `group-new` | D-026 | New group | CLOSE | yes | old-app/D-026.webp | old puts the name and the people on one screen; the new design splits name and rules from picking people |
| 287 | `chat-typing` | D-035 | Typing | EXACT | yes | old-app/D-035.webp | same title and job |
| 289 | `msg-menu-mine` | D-039 | Menu on the newest message | EXACT | yes | old-app/D-039.webp | same title and job |
| 291 | `delete-msg` | D-054 | Delete for me | EXACT | yes | old-app/D-054.webp | same title and job |
| 293 | `msg-info` | D-050 | Message info | EXACT | yes | old-app/D-050.webp | same title and job |
| 295 | `reactions-all` | D-042 | All reactions | EXACT | yes | old-app/D-042.webp | same title and job |
| 297 | `send-photo` | D-076 | Send photo | EXACT | yes | old-app/D-076.webp | same title and job |
| 298 | `photo-viewer` | E-006 (was E-005) | View-once open | CLOSE | yes | old-app/E-006.webp | was E-005 (a view-once bubble in the thread). Old has an opened view-once screen |
| 299 | `send-file-loc` | E-003 | File in a chat | CLOSE | yes | old-app/E-003.webp | old shows a file bubble; the new frame adds a map card |
| 302 | `voice-locked` | D-087 | Voice note playing | CLOSE | yes | old-app/D-087.webp | old shows playing only; the locked and listen-first states are new |
| 304 | `msg-not-sent` |  (was D-036) |  | NONE | yes |  | was D-036 'Sent' (a normal sent message). The old app has no failed-send state |
| 307 | `group-pick` | D-026 | New group | EXACT | yes | old-app/D-026.webp | the old New group screen is a people picker, like this |
| 309 | `class-group-new` | D-026 | New group | CLOSE | yes | old-app/D-026.webp | old New group; the course field, invite link and write switches are new |
| 313 | `leave-group` | E-035 | Leave group · confirm | EXACT | yes | old-app/E-035.webp | same title and job |
| 317 | `chat-blocked` | E-018 | Blocked chat | EXACT | yes | old-app/E-018.webp | same title and job |
| 319 | `chat-report` | D-051 | Report message | EXACT | yes | old-app/D-051.webp | same title and job |
| 322 | `chat-reply` | D-063 | Swipe to reply · mid-swipe | EXACT | yes | old-app/D-063.webp | same title and job |
| 324 | `chat-attach` | D-068 | Attach menu | EXACT | yes | old-app/D-068.webp | same title and job |
| 326 | `group-info` | E-030 | Group info | EXACT | yes | old-app/E-030.webp | same title and job |
| 333 | `campus-today` | F-001 | Campus | EXACT | yes | old-app/F-001.webp | same hub; the new one has a tile grid and a hero card |
| 340 | `timetable-day` | F-012 | Timetable | SHARED | yes | old-app/F-012.webp | old Timetable (empty day); day, week and exams are views of it |
| 346 | `timetable-week` | F-012 | Timetable | SHARED | yes | old-app/F-012.webp | old Timetable (empty day); day, week and exams are views of it |
| 349 | `notices-list` | F-028 | Notice Board | EXACT | yes | old-app/F-028.webp | same title and job |
| 355 | `notice-detail` | F-038 | Notice detail | EXACT | yes | old-app/F-038.webp | same title and job |
| 356 | `pq-list` | F-046 | Library · Past questions | EXACT | yes | old-app/F-046.webp | same title and job |
| 360 | `gpa-calc` | F-057 | GPA calculator | EXACT | yes | old-app/F-057.webp | same title and job |
| 364 | `library-home` | F-045 | Library | EXACT | yes | old-app/F-045.webp | same title and job |
| 367 | `library-upload-done` | F-056 | After upload | EXACT | yes | old-app/F-056.webp | same title and job |
| 368 | `library-mine` | H-019 (was F-051) | My files | EXACT | yes | old-app/H-019.webp | was F-051 (a file preview sheet). Old has a My files screen |
| 379 | `timetable-exams` | F-012 | Timetable | SHARED | yes | old-app/F-012.webp | old Timetable (empty day); day, week and exams are views of it |
| 450 | `profile-me` | H-002 | Your profile | EXACT | yes | old-app/H-002.webp | same title and job |
| 462 | `profile-other` | G-018 (was H-002) | Full profile · Posts | CLOSE | yes | old-app/G-018.webp | was H-002 (your own profile). Old has a full profile of another person |
| 463 | `profile-private` |  (was H-002) |  | NONE | yes |  | was H-002 (your own profile). The old app has no private-account profile |
| 464 | `profile-edit` | H-010 | Edit profile | EXACT | yes | old-app/H-010.webp | same title and job |
| 468 | `profile-frames` |  (was H-002) |  | NONE | yes |  | was H-002 (profile without frames). The old app has no frame picker |
| 477 | `profile-qr-back` | H-008 | My card · back | EXACT | yes | old-app/H-008.webp | same title and job |
| 480 | `card-scanned` |  (was H-007) |  | NONE | yes |  | was H-007 (your own card). The old app has nothing for scanning someone's card |
| 481 | `card-styles` | H-007 | My card | WEAK | yes | old-app/H-007.webp | old shows the card; it has no style picker |
| 483 | `profile-lecturer` |  (was H-002) |  | NONE | yes |  | was H-002 (a student profile). The old app has no lecturer profile |
| 484 | `profile-saved` | H-017 (was H-006) | Saved | CLOSE | yes | old-app/H-017.webp | was H-006 (a Posts sheet). Old has a Saved screen (starred messages); the new one has four collections |
| 486 | `notifs` | G-030 | Notifications | EXACT | yes | old-app/G-030.webp | same title and job |
| 491 | `notifs-empty` | J-030 (was G-030) | Notifications · nothing yet | EXACT | yes | old-app/J-030.webp | was G-030 (the full list). Old has 'Notifications - nothing yet' |
| 498 | `settings-home` | H-021 | Settings | EXACT | yes | old-app/H-021.webp | same title and job |
| 499 | `settings-account` | H-023 | Account security | CLOSE | yes | old-app/H-023.webp | old is Account security (recovery email, password); the new Account page lists matric, email, devices |
| 503 | `download-data-states` | H-052 | Download my data | SHARED | yes | old-app/H-052.webp | old Data & storage page holds the download; the new 'preparing / ready' states are new |
| 507 | `settings-notifs` | H-034 | Notification settings | EXACT | yes | old-app/H-034.webp | same title and job |
| 509 | `settings-quiet` | H-036 | Quiet hours on | CLOSE | yes | old-app/H-036.webp | old shows quiet hours as a section of the notification settings |
| 510 | `settings-appearance` | H-038 | Appearance | EXACT | yes | old-app/H-038.webp | same title and job |
| 515 | `settings-download-data` | H-052 | Download my data | SHARED | yes | old-app/H-052.webp | old Data & storage page holds the download |
| 527 | `settings-about` | H-057 | About | EXACT | yes | old-app/H-057.webp | same title and job |
| 530 | `legal-privacy` | A-004 | Privacy Policy | EXACT | yes | old-app/A-004.webp | old shows the policy text in a sheet |
| 539 | `delete-account` | H-053 | Delete account | EXACT | yes | old-app/H-053.webp | same title and job |
| 541 | `delete-scheduled` | H-054 (was H-053) | Delete account · confirmed | WEAK | yes | old-app/H-054.webp | was H-053 (the confirm screen). The old frame is the typed confirmation dialog; the old app has no 'deletion scheduled' screen |
| 542 | `settings-sheet-lang` | H-047 | Language | EXACT | yes | old-app/H-047.webp | same title and job |
| 543 | `settings-password` | H-026 | Change password | EXACT | yes | old-app/H-026.webp | same title and job |
| 557 | `state-skeleton-chat` | J-032 | Chats · loading | EXACT | yes | old-app/J-032.webp | same title and job |
| 570 | `admin-users` | I-011 | Admin · Roles & Users | EXACT | yes | old-app/I-011.webp | same title and job |
| 576 | `admin-roles` | I-013 | Admin · Access | EXACT | yes | old-app/I-013.webp | same title and job |
| 588 | `admin-flags` | I-018 | Admin · Features | EXACT | yes | old-app/I-018.webp | same title and job |
| 589 | `admin-flag-confirm` | I-018 | Admin · Features | SHARED | yes | old-app/I-018.webp | old has the Features list only; the confirm dialog is new |
| 600 | `admin-departments` | I-016 | Admin · Departments | EXACT | yes | old-app/I-016.webp | same title and job |
| 601 | `admin-groups` | I-015 | Admin · Groups | EXACT | yes | old-app/I-015.webp | same title and job |
| 602 | `admin-group-open` | I-015 | Admin · Groups | SHARED | yes | old-app/I-015.webp | old has the Groups list only; the group page is new |
| 611 | `admin-audit` | I-019 | Admin · Audit log | EXACT | yes | old-app/I-019.webp | same title and job |
| 642 | `lect-home` | I-035 | Campus for a lecturer | CLOSE | yes | old-app/I-035.webp | same job (a lecturer's Campus) but the old frame is the student Campus with a lecturer greeting; the new one is a Teaching dashboard |
| 646 | `classrep-approvals` | I-040 | Class rep · sign-ups | EXACT | yes | old-app/I-040.webp | same title and job |
| 665 | `notice-create` | I-031 | Post a notice | EXACT | yes | old-app/I-031.webp | same title and job |
