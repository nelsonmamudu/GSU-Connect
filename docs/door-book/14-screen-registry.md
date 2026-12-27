# 14 · Screen registry: one kind for every screen (all 667)

One row per slug. `kind` is exactly one of **route, sheet, state, variant, gesture, trigger, reference**. `overlay` = yes when the frame is drawn over its parent (sheet, dialog, menu, alert) whatever the kind. Machine-readable: `screen-registry.csv` / `screen-registry.json`.

## The rule (no judgement needed)

1. Doors register says STATE -> `state`; VARIANT -> `variant`; GESTURE -> `gesture`; TRIGGER -> `trigger`; REFERENCE, OUTSIDE or PLATFORM -> `reference`.
2. A frame checked as VARIANT-SET in `16-scenario-check.md` (one component, several looks) -> `variant`; one checked as REFERENCE -> `reference`.
3. Everything else (TAP, TAB, DOOR, INTENDED, LAUNCH, FLAGOFF) is a real destination: `sheet` when its state tag is Sheet, Action sheet, Alert or Confirm, or its title says sheet, menu, picker, dialog, confirm, alert; otherwise `route`.
4. `parent` is the screen it belongs to (state, variant, gesture, trigger, sheet-from-door). Registry test: every route/sheet has a way in; every `parent` exists; every `switch` exists.

## Counts

| kind | screens |
|---|---|
| route | 463 |
| sheet | 79 |
| state | 50 |
| variant | 16 |
| gesture | 11 |
| trigger | 33 |
| reference | 15 |
| **total** | **667** |

Overlay frames (drawn over a parent): 85.


## Chapter 01

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 001 | `splash` | route |  | `-` |  | ios |  |
| 002 | `onb-1` | route |  |  |  | ios |  |
| 003 | `onb-2` | route |  |  |  | ios |  |
| 004 | `onb-3` | route |  |  |  | ios |  |
| 005 | `auth-welcome` | route |  |  |  | ios |  |

## Chapter 02

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 006 | `guest-home` | route |  | `auth-welcome` |  | ios |  |
| 007 | `guest-gate` | sheet | yes |  |  | ios |  |
| 008 | `login-lookup` | trigger |  | `auth-welcome` |  | ios |  |
| 009 | `signin` | route |  |  |  | ios |  |
| 010 | `signin-typing` | state |  | `signin` |  | ios |  |
| 011 | `signin-error` | state |  | `signin` |  | ios |  |
| 012 | `human-check` | trigger |  | `signin` | security_captcha_enabled | ios |  |
| 013 | `signout-system` | trigger |  | `home-foryou` |  | ios |  |
| 014 | `faceid` | route |  |  |  | ios |  |
| 015 | `applock-offer` | route |  |  |  | ios |  |
| 016 | `applock-why` | route |  | `settings-applock` |  | ios |  |
| 017 | `applock-locked` | route |  |  |  | ios |  |
| 018 | `forgot` | route |  |  |  | ios |  |
| 019 | `forgot-sent` | route |  |  |  | ios |  |
| 020 | `pw-new` | trigger |  | `forgot-sent` |  | ios | STATE-MATRIX |
| 021 | `su-role` | route |  |  |  | ios |  |
| 022 | `su-lecturer` | route |  | `su-role` |  | ios |  |
| 023 | `su-staff` | route |  |  |  | ios |  |
| 024 | `su-applicant` | route |  |  |  | ios |  |
| 025 | `su-graduate` | route |  |  |  | ios |  |
| 026 | `su-id` | route |  |  |  | ios |  |
| 027 | `su-id-format` | state |  | `su-id` |  | ios |  |
| 028 | `su-id-exists` | state |  | `su-id` |  | ios |  |
| 029 | `su-details` | route |  |  |  | ios |  |
| 030 | `su-photo-sheet` | sheet | yes | `su-details` |  | ios |  |
| 031 | `su-dept-list` | route |  | `su-details` |  | ios | STATE-MATRIX |
| 032 | `su-level-list` | sheet | yes | `su-details` |  | ios |  |
| 033 | `su-handle-taken` | state |  | `su-details` |  | ios | STATE-MATRIX |
| 034 | `su-email` | route |  |  |  | ios |  |
| 035 | `su-email-code` | route |  |  |  | ios |  |
| 036 | `su-code-wrong` | route |  |  |  | ios |  |
| 037 | `su-code-expired` | route |  |  |  | ios |  |
| 038 | `su-password` | route |  |  |  | ios |  |
| 039 | `su-terms` | route |  |  |  | ios |  |
| 040 | `su-proof` | route |  |  |  | ios |  |
| 041 | `su-proof-camera` | route |  |  |  | ios |  |
| 042 | `su-proof-review` | route |  |  |  | ios |  |
| 043 | `su-vouch-pick` | route |  |  |  | ios |  |
| 044 | `su-under18` | trigger |  | `su-terms` |  | ios |  |
| 045 | `su-invite` | route |  |  |  | ios |  |
| 046 | `su-invite-bad` | state |  | `su-invite` |  | ios | STATE-MATRIX |
| 047 | `su-pending` | route |  |  |  | ios |  |
| 048 | `su-rejected` | route |  |  |  | ios |  |
| 049 | `su-moreinfo` | route |  |  |  | ios |  |
| 050 | `su-edit-waiting` | route |  |  |  | ios |  |
| 051 | `su-approved` | route |  |  |  | ios |  |
| 052 | `su-under16` | trigger |  | `su-terms` |  | ios |  |
| 053 | `su-vouch-wait` | route |  |  |  | ios |  |
| 054 | `su-vouch-declined` | trigger |  | `su-vouch-wait` |  | ios |  |
| 055 | `su-staff-email` | route |  |  |  | ios |  |
| 056 | `su-staff-email-expired` | route |  |  |  | ios |  |
| 529 | `legal-contents` | route |  |  |  | ios |  |
| 530 | `legal-privacy` | route |  |  |  | ios |  |
| 531 | `legal-guidelines` | route |  |  |  | ios |  |
| 532 | `su-failed` | state |  | `su-invite` |  | ios |  |
| 533 | `pw-expired` | trigger |  | `pw-new` |  | ios |  |
| 534 | `pw-done` | route |  |  |  | ios |  |
| 535 | `terms-new` | trigger |  | `splash` |  | ios |  |
| 536 | `recovery-later` | route |  |  |  | ios |  |
| 537 | `acct-expired` | trigger |  | `signin` |  | ios |  |

## Chapter 03

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 057 | `setup-courses` | route |  |  |  | ios |  |
| 058 | `setup-interests` | route |  |  |  | ios |  |
| 059 | `setup-follow` | route |  |  |  | ios |  |
| 060 | `setup-notifs` | route |  |  |  | ios |  |
| 061 | `setup-done` | route |  |  |  | ios |  |
| 062 | `perm-push` | route |  |  |  | ios |  |
| 063 | `perm-camera` | route |  |  |  | ios |  |
| 064 | `perm-photos` | route |  |  |  | ios |  |
| 065 | `perm-location` | route |  |  |  | ios |  |
| 066 | `add-to-home` | trigger |  | `home-foryou` |  | ios |  |
| 067 | `perm-push-off` | trigger |  | `notifs` |  | ios |  |
| 068 | `perm-denied-set` | trigger |  | `create-voice` |  | ios | VARIANT-SET |

## Chapter 04

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 069 | `home-foryou` | route |  |  |  | ios |  |
| 070 | `home-foryou-anon` | variant |  | `home-foryou` |  | ios |  |
| 071 | `home-following` | route |  |  |  | ios |  |
| 072 | `home-campus` | route |  |  |  | ios |  |
| 073 | `home-loading` | state |  | `home-foryou` |  | ios |  |
| 074 | `home-refresh` | gesture |  | `home-foryou` |  | ios |  |
| 075 | `home-newposts` | state |  | `home-foryou` |  | ios |  |
| 076 | `home-reactions` | sheet | yes |  |  | ios |  |
| 077 | `home-like-burst` | gesture |  | `post-detail` |  | ios |  |
| 078 | `post-menu` | sheet | yes |  |  | ios |  |
| 079 | `share-sheet` | sheet | yes |  |  | ios |  |
| 080 | `report-reasons` | route |  |  |  | ios |  |
| 081 | `report-selfharm` | sheet | yes | `report-reasons` |  | ios |  |
| 082 | `report-done` | route |  |  |  | ios |  |
| 083 | `block-confirm` | sheet | yes |  |  | ios |  |
| 084 | `home-offline` | state |  | `home-foryou` |  | ios |  |
| 085 | `home-poll` | route |  |  |  | ios |  |
| 086 | `post-multi` | variant |  | `home-foryou` |  | ios |  |
| 087 | `post-video` | variant |  | `home-foryou` |  | ios |  |
| 088 | `post-voice-text` | variant |  | `home-foryou` |  | ios | VARIANT-SET |
| 089 | `post-cards` | variant |  | `home-foryou` |  | ios | VARIANT-SET |
| 090 | `poll-before` | state |  | `home-poll` |  | ios |  |
| 091 | `poll-final` | state |  | `home-poll` |  | ios |  |
| 092 | `reshare-sheet` | sheet | yes |  |  | ios |  |
| 093 | `reshare-quote` | route |  |  |  | ios |  |
| 094 | `post-reshared` | variant |  | `home-foryou` |  | ios |  |
| 095 | `home-sponsored` | variant |  | `home-foryou` | sponsored_posts | ios |  |
| 096 | `home-empty-following` | state |  | `home-following` |  | ios |  |
| 097 | `post-own-menu` | sheet | yes |  |  | ios |  |
| 102 | `post-hidden` | route |  |  |  | ios |  |
| 103 | `home-hashtag` | route |  |  |  | ios |  |
| 104 | `home-dept` | route |  |  |  | ios |  |
| 105 | `dept-members` | route |  |  |  | ios | STATE-MATRIX |
| 106 | `dept-menu` | sheet | yes |  |  | ios |  |
| 107 | `today-states` | route |  | `home-foryou` |  | ios | STATE-MATRIX |
| 108 | `feed-exam-mode` | state |  | `home-foryou` |  | ios |  |
| 109 | `feed-ends` | state |  | `home-foryou` |  | ios | STATE-MATRIX |
| 110 | `feed-order` | sheet | yes | `home-foryou` |  | ios |  |
| 111 | `home-pending` | route |  |  |  | ios |  |

## Chapter 05

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 098 | `post-delete-confirm` | sheet | yes |  |  | ios |  |
| 099 | `post-recently-deleted` | route |  |  |  | ios |  |
| 100 | `post-archived` | route |  |  |  | ios |  |
| 101 | `post-states` | route |  |  |  | ios | STATE-MATRIX |
| 112 | `report-details` | route |  |  |  | ios |  |
| 113 | `post-detail` | route |  |  |  | ios |  |
| 114 | `photo-fullscreen` | route |  |  |  | ios |  |
| 115 | `comments-sheet` | sheet | yes |  |  | ios |  |
| 116 | `comment-typing` | route |  |  |  | ios |  |
| 117 | `comment-thread` | route |  |  |  | ios |  |
| 118 | `comment-menu-other` | gesture | yes | `comments-sheet` |  | ios |  |
| 119 | `comment-menu-own` | gesture | yes | `comments-sheet` |  | ios |  |
| 120 | `post-delete-comment` | sheet | yes |  |  | ios |  |
| 121 | `comments-empty` | state |  | `comments-sheet` |  | ios | STATE-MATRIX |
| 122 | `post-held` | trigger |  | `create-uploading` |  | ios |  |
| 123 | `post-removed` | route |  |  |  | ios | ONE |
| 124 | `compose-suggest` | state |  | `create-share` |  | ios |  |
| 125 | `link-preview` | state |  | `post-detail` |  | ios |  |
| 126 | `leaving-app` | sheet | yes |  |  | ios |  |
| 127 | `reactions-list` | sheet | yes |  |  | ios |  |
| 128 | `post-edit` | route |  |  |  | ios |  |

## Chapter 06

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 129 | `pulse-feed` | route |  |  |  | ios |  |
| 130 | `pulse-detail` | route |  |  |  | ios |  |
| 131 | `pulse-compose` | route |  |  |  | ios |  |
| 132 | `gists-mine` | route |  |  |  | ios |  |
| 133 | `gist-menu-other` | sheet | yes | `pulse-feed` |  | ios |  |
| 134 | `gist-menu-own` | sheet | yes | `gists-mine` |  | ios |  |
| 135 | `gist-delete-confirm` | sheet | yes |  |  | ios |  |
| 136 | `gist-attach` | route |  |  |  | ios | STATE-MATRIX |
| 137 | `gist-media-feed` | variant |  | `pulse-feed` |  | ios | VARIANT-SET |
| 138 | `gist-react` | gesture |  | `pulse-feed` |  | ios |  |
| 139 | `gist-under18` | state |  | `pulse-compose` |  | ios |  |
| 140 | `anon-staff-view` | variant |  | `pulse-feed` |  | ios | STATE-MATRIX |
| 141 | `gist-blocked` | trigger |  | `pulse-compose` |  | ios |  |
| 142 | `gist-sent` | route |  |  |  | ios |  |
| 143 | `anon-comments-off` | state |  | `pulse-detail` | anonymous_comments | ios |  |
| 144 | `anon-comment-menu` | sheet | yes | `pulse-detail` | anonymous_comments | ios |  |
| 145 | `anon-near-you` | route |  | `pulse-feed` |  | ios |  |
| 146 | `anon-states` | state |  | `pulse-feed` |  | ios | STATE-MATRIX |
| 147 | `anon-off` | route |  | `explore-home` |  | ios |  |
| 148 | `anon-search` | route |  | `pulse-feed` |  | ios |  |
| 149 | `pulse-explainer` | sheet | yes |  |  | ios |  |
| 150 | `pulse-trending` | route |  |  |  | ios |  |
| 151 | `pulse-hidden` | state |  | `pulse-feed` |  | ios |  |
| 152 | `pulse-voice` | variant |  | `pulse-feed` |  | ios |  |

## Chapter 07

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 153 | `create-camera` | route |  |  |  | ios |  |
| 154 | `cam-tools` | route |  |  |  | ios |  |
| 155 | `edit-text` | route |  | `create-captured` |  | ios |  |
| 156 | `edit-stickers` | sheet | yes |  |  | ios |  |
| 157 | `edit-draw` | route |  | `create-captured` |  | ios |  |
| 160 | `edit-music` | sheet | yes | `create-captured` |  | ios |  |
| 161 | `edit-crop` | route |  | `create-captured` |  | ios |  |
| 162 | `create-multi` | route |  | `create-gallery` |  | ios |  |
| 163 | `gallery-albums` | route |  | `create-gallery` |  | ios |  |
| 164 | `video-trim` | route |  |  |  | ios |  |
| 165 | `clip-tools` | route |  |  |  | ios | STATE-MATRIX |
| 166 | `clip-recording` | route |  |  |  | ios |  |
| 167 | `clip-review` | route |  |  |  | ios | STATE-MATRIX |
| 168 | `create-video` | route |  |  |  | ios |  |
| 169 | `create-captured` | route |  |  |  | ios |  |
| 170 | `create-share` | route |  |  |  | ios |  |
| 171 | `place-search` | sheet | yes |  |  | ios |  |
| 172 | `tag-people` | route |  |  |  | ios |  |
| 173 | `close-friends` | route |  |  |  | ios |  |
| 174 | `class-group-pick` | sheet | yes | `create-audience` |  | ios |  |
| 175 | `moment-audience` | sheet | yes |  |  | ios |  |
| 176 | `voice-review` | state |  | `create-voice` |  | ios |  |
| 177 | `drafts` | route |  |  |  | ios |  |
| 178 | `upload-failed` | state |  | `create-uploading` |  | ios |  |
| 179 | `details-anon-on` | route |  |  |  | ios |  |
| 180 | `event-create-2` | route |  | `event-create` |  | ios | STATE-MATRIX |
| 181 | `topic-pick` | sheet | yes | `create-share` |  | ios |  |
| 182 | `quick-poll` | route |  | `create-poll` |  | ios |  |
| 183 | `meme-templates` | route |  |  |  | ios |  |
| 184 | `meme-edit` | route |  |  |  | ios |  |
| 185 | `create-audience` | sheet | yes |  |  | ios |  |
| 186 | `create-text` | route |  |  |  | ios |  |
| 187 | `create-poll` | route |  |  |  | ios |  |
| 188 | `create-voice` | route |  |  |  | ios |  |
| 189 | `create-gallery` | sheet | yes |  |  | ios |  |
| 190 | `create-uploading` | route |  |  |  | ios |  |
| 191 | `create-posted` | route |  |  |  | ios |  |
| 192 | `create-discard` | sheet | yes |  |  | ios |  |
| 193 | `content-types` | sheet | yes |  |  | ios |  |
| 194 | `create-menu` | sheet | yes |  |  | ios |  |

## Chapter 08

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 195 | `moments-viewer` | route |  |  |  | ios |  |
| 196 | `moment-reply` | route |  |  |  | ios |  |
| 197 | `moment-menu` | sheet | yes |  |  | ios |  |
| 198 | `moments-mine` | route |  |  |  | ios |  |
| 199 | `moment-mine-play` | route |  | `home-foryou` |  | ios |  |
| 200 | `moment-noviewers` | state |  | `moments-mine` |  | ios |  |
| 201 | `moment-reply-sent` | state |  | `moment-reply` |  | ios |  |
| 202 | `moment-video` | variant |  | `moments-viewer` |  | ios | STATE-MATRIX |
| 203 | `moments-history` | route |  | `moments-mine` |  | ios |  |
| 204 | `moment-states` | state |  | `moments-viewer` |  | ios | STATE-MATRIX |
| 205 | `notice-story` | route |  |  |  | ios |  |
| 206 | `notice-react` | gesture |  | `notice-story` |  | ios |  |
| 207 | `clips-viewer` | route |  |  |  | ios |  |
| 208 | `clip-menu` | sheet | yes | `clips-viewer` |  | ios |  |
| 209 | `sound-page` | route |  | `clips-viewer` |  | ios |  |
| 210 | `tip-sheet` | sheet | yes |  | creator_tips | ios |  |
| 211 | `tip-sent` | route |  |  | creator_tips | ios |  |
| 212 | `tip-failed` | route |  |  | creator_tips | ios |  |
| 213 | `clip-comment-box` | state |  | `clips-comments` |  | ios |  |
| 214 | `clips-tabs-states` | state |  | `clips-viewer` |  | ios | STATE-MATRIX |
| 215 | `clips-intro` | route |  |  |  | ios |  |
| 216 | `clips-how` | route |  | `clips-intro` |  | ios |  |
| 217 | `clips-create` | route |  |  |  | ios |  |
| 218 | `clips-publish` | route |  |  |  | ios |  |
| 219 | `clips-comments` | sheet | yes |  |  | ios |  |

## Chapter 09

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 220 | `explore-home` | route |  |  |  | ios |  |
| 221 | `search-focus` | route |  |  |  | ios |  |
| 222 | `search-recent` | route |  |  |  | ios |  |
| 223 | `search-results` | route |  |  |  | ios |  |
| 224 | `search-people-tab` | route |  |  |  | ios | STATE-MATRIX |
| 225 | `explore-filters` | sheet | yes |  |  | ios |  |
| 226 | `reps-lecturers` | route |  | `explore-people` |  | ios |  |
| 227 | `study-partners` | route |  | `explore-home` |  | ios |  |
| 228 | `clubs` | route |  |  |  | ios | SEPARATE |
| 229 | `qr-results` | route |  |  |  | ios | STATE-MATRIX |
| 230 | `explore-states` | state |  | `explore-home` |  | ios | STATE-MATRIX |
| 231 | `course-page` | route |  |  |  | ios |  |
| 232 | `invites-mine` | route |  | `explore-invite` |  | ios | STATE-MATRIX |
| 233 | `search-empty` | route |  |  |  | ios |  |
| 234 | `explore-people` | route |  |  |  | ios |  |
| 235 | `qr-scan` | route |  |  |  | ios |  |
| 236 | `explore-invite` | sheet | yes |  |  | ios |  |

## Chapter 10

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 158 | `sticker-packs` | route |  |  | stickers | ios |  |
| 159 | `sticker-pack-detail` | route |  |  | stickers | ios |  |
| 237 | `clash-hub` | route |  |  | campus_clash | ios |  |
| 238 | `clash-voted` | route |  |  | campus_clash | ios |  |
| 239 | `clash-hot-take` | route |  | `clash-hub` | campus_clash | ios |  |
| 240 | `contest-entry` | route |  | `clash-hub` | campus_clash | ios | STATE-MATRIX |
| 241 | `drop-states` | state |  | `drop-play` | daily_drop | ios | STATE-MATRIX |
| 242 | `drop-types` | state |  | `drop-play` | daily_drop | ios | VARIANT-SET |
| 243 | `friends-drop` | route |  | `drop-result` | daily_drop | ios |  |
| 244 | `spotlight-nominate` | route |  |  | spotlight | ios |  |
| 245 | `streak-lost` | route |  |  | streaks_points | ios |  |
| 246 | `streak-milestones` | route |  | `streak-detail` | streaks_points | ios | SEPARATE |
| 247 | `points-page` | route |  | `streak-detail` | streaks_points | ios |  |
| 248 | `badge-page` | route |  | `explore-invite` | streaks_points | ios |  |
| 249 | `share-pictures` | route |  |  | streaks_points | ios |  |
| 250 | `clash-leaderboard` | route |  |  | campus_clash | ios |  |
| 251 | `clash-photo` | route |  |  | campus_clash | ios |  |
| 252 | `drop-intro` | route |  |  | daily_drop | ios |  |
| 253 | `drop-play` | route |  |  | daily_drop | ios |  |
| 254 | `drop-result` | route |  |  | daily_drop | ios |  |
| 255 | `spotlight` | route |  |  | spotlight | ios |  |
| 256 | `streak-detail` | route |  |  | streaks_points | ios |  |
| 257 | `streak-milestone` | route |  |  | streaks_points | ios |  |
| 258 | `wrapped-1` | route |  |  | wrapped | ios |  |
| 259 | `wrapped-2` | route |  |  | wrapped | ios |  |
| 260 | `wrapped-3` | route |  |  | wrapped | ios |  |
| 261 | `wrapped-4` | route |  |  | wrapped | ios |  |
| 262 | `wrapped-5` | route |  |  | wrapped | ios |  |
| 263 | `wrapped-not-ready` | trigger |  | `profile-me` | wrapped | ios |  |
| 264 | `live-room` | route |  |  | live_rooms | ios |  |
| 265 | `live-list` | route |  |  | live_rooms | ios |  |
| 266 | `live-start` | route |  |  | live_rooms | ios |  |
| 267 | `live-host` | route |  |  | live_rooms | ios |  |
| 268 | `live-speak-allowed` | route |  |  | live_rooms | ios |  |
| 269 | `live-ended` | route |  |  | live_rooms | ios |  |
| 270 | `live-minibar` | route |  |  | live_rooms | ios |  |
| 271 | `live-menu` | sheet | yes |  | live_rooms | ios |  |

## Chapter 11

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 272 | `chats-list` | route |  |  |  | ios |  |
| 273 | `chats-unread` | route |  | `chats-list` |  | ios | STATE-MATRIX |
| 274 | `chats-archived` | route |  | `chats-list` |  | ios |  |
| 275 | `chat-swipe-actions` | gesture |  | `chats-list` |  | ios |  |
| 276 | `chats-search` | route |  |  |  | ios |  |
| 277 | `request-open` | route |  |  |  | ios |  |
| 278 | `chat-info` | route |  |  |  | ios |  |
| 279 | `chat-search-in` | route |  |  |  | ios |  |
| 280 | `chat-media` | route |  |  |  | ios | STATE-MATRIX |
| 281 | `starred` | route |  |  |  | ios |  |
| 282 | `chats-swipe` | route |  |  |  | ios |  |
| 283 | `chat-requests` | route |  |  |  | ios |  |
| 284 | `chat-new` | sheet | yes |  |  | ios |  |
| 285 | `group-new` | route |  |  |  | ios |  |
| 286 | `chat-thread` | route |  |  |  | ios |  |
| 287 | `chat-typing` | state |  | `chat-thread` |  | ios |  |
| 288 | `chat-menu` | sheet | yes |  |  | ios |  |
| 289 | `msg-menu-mine` | gesture | yes | `chat-thread` |  | ios |  |
| 290 | `msg-menu-other` | gesture | yes | `chat-thread` |  | ios |  |
| 291 | `delete-msg` | sheet | yes |  |  | ios |  |
| 292 | `msg-deleted` | route |  |  |  | ios |  |
| 293 | `msg-info` | route |  |  |  | ios |  |
| 294 | `forward-pick` | route |  |  |  | ios |  |
| 295 | `reactions-all` | gesture | yes | `chat-thread` |  | ios |  |
| 296 | `emoji-keyboard` | route |  | `chat-thread` |  | ios |  |
| 297 | `send-photo` | route |  | `chat-attach` |  | ios |  |
| 298 | `photo-viewer` | route |  |  |  | ios |  |
| 299 | `send-file-loc` | route |  | `chat-attach` |  | ios |  |
| 300 | `chat-poll-make` | sheet | yes | `chat-attach` |  | ios |  |
| 301 | `chat-contact-event` | route |  | `chat-attach` |  | ios |  |
| 302 | `voice-locked` | gesture |  | `chat-thread` |  | ios | STATE-MATRIX |
| 303 | `bubble-types` | variant |  | `chat-thread` |  | ios | VARIANT-SET |
| 304 | `msg-not-sent` | state |  | `chat-thread` |  | ios |  |
| 305 | `chat-new-msgs` | state |  | `chat-thread` |  | ios | STATE-MATRIX |
| 306 | `group-mention` | state |  | `chat-group` |  | ios |  |
| 307 | `group-pick` | route |  |  |  | ios |  |
| 308 | `group-setup` | route |  |  |  | ios | ONE |
| 309 | `class-group-new` | route |  |  |  | ios |  |
| 310 | `group-info-edit` | sheet | yes |  |  | ios | STATE-MATRIX |
| 311 | `group-member-menu` | sheet | yes |  |  | ios |  |
| 312 | `mute-times` | sheet | yes |  |  | ios |  |
| 313 | `leave-group` | sheet | yes |  |  | ios |  |
| 314 | `join-class-room` | route |  |  |  | ios |  |
| 315 | `official-channel` | route |  |  |  | ios |  |
| 316 | `class-chat-extras` | route |  | `chat-course` |  | ios | SEPARATE |
| 317 | `chat-blocked` | state |  | `chat-thread` |  | ios |  |
| 318 | `cant-message` | trigger |  | `chat-new` |  | ios |  |
| 319 | `chat-report` | route |  |  |  | ios |  |
| 320 | `chat-privacy` | route |  |  |  | ios |  |
| 321 | `chat-empty-fail` | state |  | `chat-thread` |  | ios | STATE-MATRIX |
| 322 | `chat-reply` | route |  |  |  | ios |  |
| 323 | `chat-voice` | route |  |  |  | ios |  |
| 324 | `chat-attach` | sheet | yes |  |  | ios |  |
| 325 | `chat-group` | route |  |  |  | ios |  |
| 326 | `group-info` | route |  |  |  | ios |  |
| 327 | `chat-course` | route |  |  |  | ios |  |
| 328 | `chat-call` | route |  |  |  | ios |  |
| 329 | `chat-delete` | sheet | yes |  |  | ios |  |
| 330 | `chats-empty` | state |  | `chats-list` |  | ios |  |
| 331 | `anon-chat-start` | sheet | yes |  | anonymous_chat | ios |  |
| 332 | `anon-chat-thread` | route |  |  | anonymous_chat | ios |  |
| 336 | `call-incoming` | route |  | `chats-list` | voice_calls | ios | SEPARATE |
| 337 | `call-list` | route |  |  | voice_calls | ios | ONE |
| 338 | `video-call` | route |  | `chat-call` | voice_calls | ios |  |

## Chapter 12

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 333 | `campus-today` | route |  |  |  | ios |  |
| 334 | `class-radar` | route |  |  |  | ios |  |
| 335 | `class-radar-post` | sheet | yes |  |  | ios |  |
| 339 | `campus-offline` | state |  | `campus-today` |  | ios |  |
| 340 | `timetable-day` | route |  |  |  | ios |  |
| 341 | `class-add` | sheet | yes |  |  | ios | STATE-MATRIX |
| 342 | `timetable-free` | state |  | `timetable-day` |  | ios | STATE-MATRIX |
| 343 | `calendar-month` | route |  |  |  | ios | ONE |
| 344 | `deadline-detail` | route |  |  |  | ios |  |
| 345 | `exam-clash` | route |  | `timetable-exams` |  | ios |  |
| 346 | `timetable-week` | route |  |  |  | ios |  |
| 347 | `class-detail` | route |  |  |  | ios |  |
| 348 | `class-page-menu` | sheet | yes | `class-detail` |  | ios | SEPARATE |
| 349 | `notices-list` | route |  |  |  | ios |  |
| 350 | `notices-search` | route |  | `search-results` |  | ios | STATE-MATRIX |
| 351 | `notice-actions` | sheet | yes | `notice-detail` |  | ios |  |
| 352 | `notice-attachment` | route |  |  |  | ios |  |
| 353 | `emergency-student` | trigger |  | `splash` |  | ios |  |
| 354 | `my-submissions` | route |  |  |  | ios | STATE-MATRIX |
| 355 | `notice-detail` | route |  |  |  | ios |  |
| 356 | `pq-list` | route |  |  |  | ios |  |
| 357 | `pq-course` | route |  |  |  | ios |  |
| 358 | `pq-answers` | route |  | `pq-detail` |  | ios | STATE-MATRIX |
| 359 | `pq-detail` | route |  |  |  | ios |  |
| 360 | `gpa-calc` | route |  |  |  | ios |  |
| 361 | `gpa-add-course` | route |  | `gpa-calc` |  | ios |  |
| 362 | `gpa-history` | route |  |  |  | ios | STATE-MATRIX |
| 363 | `gpa-result` | route |  |  |  | ios |  |
| 364 | `library-home` | route |  |  |  | ios |  |
| 365 | `book-detail` | route |  |  |  | ios |  |
| 366 | `library-upload` | route |  |  |  | ios |  |
| 367 | `library-upload-done` | route |  |  |  | ios |  |
| 368 | `library-mine` | route |  |  |  | ios |  |
| 369 | `offline-files` | route |  | `library-mine` |  | ios | STATE-MATRIX |
| 370 | `focus-timer` | route |  |  |  | ios |  |
| 371 | `focus-states` | route |  |  |  | ios | STATE-MATRIX |
| 372 | `deals-list` | route |  |  |  | ios |  |
| 373 | `deal-states` | route |  |  |  | ios |  |
| 374 | `campus-map` | route |  |  |  | ios |  |
| 375 | `map-places` | route |  | `search-results` |  | ios | STATE-MATRIX |
| 376 | `office-student` | route |  |  |  | ios |  |
| 377 | `office-student-page` | route |  |  |  | ios | SEPARATE |
| 378 | `library-states` | route |  |  |  | ios | STATE-MATRIX |
| 379 | `timetable-exams` | route |  |  |  | ios |  |

## Chapter 13

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 380 | `checkin-student` | route |  |  |  | ios |  |
| 381 | `checkin-states` | state |  | `checkin-student` |  | ios | SEPARATE |
| 382 | `checkin-why` | route |  |  |  | ios |  |
| 383 | `attendance-mine` | route |  |  |  | ios |  |
| 384 | `lect-class-pick` | route |  |  |  | ios |  |
| 385 | `roster-flagged` | route |  | `checkin-roster` |  | ios |  |
| 386 | `attendance-export` | route |  |  |  | ios | SEPARATE |
| 387 | `checkin-success` | route |  |  |  | ios |  |
| 388 | `checkin-wrong` | route |  |  |  | ios |  |
| 389 | `checkin-gps` | route |  |  |  | ios |  |
| 390 | `checkin-lecturer-start` | route |  |  |  | ios |  |
| 391 | `checkin-lecturer-code` | route |  |  |  | ios |  |
| 392 | `checkin-end-confirm` | sheet | yes | `checkin-lecturer-code` |  | ios |  |
| 393 | `checkin-roster` | route |  |  |  | ios |  |
| 394 | `checkin-projector` | route |  |  |  | ios |  |
| 395 | `checkin-summary` | route |  |  |  | ios |  |

## Chapter 14

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 396 | `market-home` | route |  |  | marketplace | ios |  |
| 397 | `market-search` | route |  |  | marketplace | ios |  |
| 398 | `market-category` | route |  |  | marketplace | ios |  |
| 399 | `market-nothing` | state |  | `market-home` | marketplace | ios |  |
| 400 | `market-loading` | state |  | `market-home` | marketplace | ios |  |
| 401 | `market-listing` | route |  |  | marketplace | ios |  |
| 402 | `seller-page` | route |  |  | marketplace | ios |  |
| 403 | `market-report-item` | sheet | yes |  | marketplace | ios |  |
| 404 | `market-saved` | route |  |  | marketplace | ios |  |
| 405 | `market-sell` | route |  |  | marketplace | ios |  |
| 406 | `market-waiting` | route |  |  | marketplace | ios |  |
| 407 | `market-live` | route |  |  | marketplace | ios |  |
| 408 | `market-refused` | trigger |  | `market-sell` | marketplace | ios |  |
| 409 | `market-mine` | route |  |  | marketplace | ios |  |
| 410 | `market-edit` | route |  |  | marketplace | ios |  |
| 411 | `market-sold-sheet` | sheet | yes |  | marketplace | ios |  |
| 412 | `market-remove-confirm` | sheet | yes |  | marketplace | ios |  |
| 413 | `market-boost` | route |  |  | marketplace | ios |  |
| 414 | `market-cant-18` | trigger |  | `market-home` | marketplace | ios |  |
| 415 | `market-cant-unverified` | trigger |  | `market-home` | marketplace | ios |  |
| 416 | `rides-home` | route |  |  | rides | ios |  |
| 417 | `rides-where` | route |  |  | rides | ios |  |
| 418 | `rides-nobody` | route |  |  | rides | ios |  |
| 419 | `rides-accepted` | trigger |  | `rides-requested` | rides | ios |  |
| 420 | `rides-arrived` | trigger |  | `rides-tracking` | rides | ios |  |
| 421 | `rides-pay` | route |  |  | rides | ios |  |
| 422 | `rides-offer` | route |  |  | rides | ios |  |
| 423 | `rides-published` | route |  |  | rides | ios |  |
| 424 | `rides-inbox` | route |  |  | rides | ios |  |
| 425 | `rides-request` | route |  |  | rides | ios |  |
| 426 | `rides-requested` | route |  |  | rides | ios |  |
| 427 | `rides-tracking` | route |  |  | rides | ios |  |
| 428 | `rides-chat` | route |  |  | rides | ios |  |
| 429 | `rides-split` | sheet | yes |  | rides | ios |  |
| 430 | `rides-safety` | sheet | yes |  | rides | ios |  |
| 431 | `rides-leave` | sheet | yes |  | rides | ios |  |
| 432 | `rides-rate` | route |  |  | rides | ios |  |
| 433 | `rides-empty` | route |  |  | rides | ios |  |
| 434 | `events-home` | route |  |  |  | ios |  |
| 435 | `event-detail` | route |  |  |  | ios |  |
| 436 | `event-going` | route |  |  |  | ios |  |
| 437 | `event-ticket` | route |  |  |  | ios |  |
| 438 | `ticket-pay` | sheet | yes |  | paid_tickets | ios |  |
| 439 | `ticket-pay-failed` | state |  | `ticket-pay` | paid_tickets | ios |  |
| 440 | `ticket-refund` | route |  |  | paid_tickets | ios |  |
| 441 | `tickets-mine` | route |  |  | paid_tickets | ios |  |
| 442 | `ticket-used` | state |  | `tickets-mine` | paid_tickets | ios |  |
| 443 | `event-cancelled` | state |  | `tickets-mine` | paid_tickets | ios |  |
| 444 | `event-owner` | route |  |  |  | ios |  |
| 445 | `event-guests` | route |  |  |  | ios |  |
| 446 | `event-scan` | route |  |  |  | ios |  |
| 447 | `event-edit` | route |  |  |  | ios |  |
| 448 | `event-cancel-confirm` | sheet | yes |  |  | ios |  |
| 449 | `event-create` | route |  |  |  | ios |  |

## Chapter 15

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 450 | `profile-me` | route |  |  |  | ios |  |
| 451 | `profile-clips` | route |  |  |  | ios |  |
| 452 | `profile-moments-tab` | route |  |  |  | ios |  |
| 453 | `profile-photo-sheet` | sheet | yes |  |  | ios |  |
| 454 | `profile-about` | route |  |  |  | ios |  |
| 455 | `edit-profile-more` | route |  | `profile-edit` |  | ios | SEPARATE |
| 456 | `person-menu` | sheet | yes |  |  | ios |  |
| 457 | `connect-states` | variant |  |  |  | ios | VARIANT-SET |
| 458 | `connections-rest` | state |  | `profile-followers` |  | ios | STATE-MATRIX |
| 459 | `profile-roles` | variant |  |  |  | ios | VARIANT-SET |
| 460 | `profile-missing` | trigger |  | `profile-other` |  | ios | STATE-MATRIX |
| 461 | `saved-collections` | route |  | `profile-saved` |  | ios | STATE-MATRIX |
| 462 | `profile-other` | route |  |  |  | ios |  |
| 463 | `profile-private` | route |  |  |  | ios |  |
| 464 | `profile-edit` | route |  |  |  | ios |  |
| 465 | `profile-badges` | route |  |  |  | ios |  |
| 466 | `profile-themes` | route |  |  |  | ios |  |
| 467 | `theme-preview` | route |  |  |  | ios |  |
| 468 | `profile-frames` | route |  |  |  | ios |  |
| 469 | `plus-sheet` | sheet | yes |  | gsu_plus | ios |  |
| 470 | `plus-pay` | sheet | yes |  | gsu_plus | ios |  |
| 471 | `plus-paid` | route |  |  | gsu_plus | ios |  |
| 472 | `plus-failed` | state |  | `plus-sheet` | gsu_plus | ios |  |
| 473 | `plus-manage` | route |  |  | gsu_plus | ios |  |
| 474 | `plus-cancel` | route |  |  | gsu_plus | ios |  |
| 475 | `profile-followers` | route |  |  |  | ios |  |
| 476 | `profile-qr` | route |  |  |  | ios |  |
| 477 | `profile-qr-back` | route |  |  |  | ios |  |
| 478 | `connect-card-reset` | route |  |  |  | ios |  |
| 479 | `connect-reset-confirm` | sheet | yes |  |  | ios |  |
| 480 | `card-scanned` | route |  |  |  | ios |  |
| 481 | `card-styles` | route |  |  |  | ios |  |
| 482 | `card-wallet` | sheet | yes |  |  | ios |  |
| 483 | `profile-lecturer` | route |  |  |  | ios |  |
| 484 | `profile-saved` | route |  |  |  | ios |  |
| 485 | `profile-requests` | route |  |  |  | ios |  |

## Chapter 16

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 486 | `notifs` | route |  |  |  | ios |  |
| 487 | `notif-types` | route |  |  |  | ios |  |
| 488 | `notif-rows-more` | variant |  | `notifs` |  | ios | VARIANT-SET |
| 489 | `notif-filters` | route |  | `notifs` |  | ios |  |
| 490 | `vouch-request` | route |  |  |  | ios |  |
| 491 | `notifs-empty` | route |  |  |  | ios |  |
| 492 | `lockscreen` | route |  |  |  | ios |  |
| 493 | `lockscreen-actions` | route |  |  |  | ios |  |
| 494 | `lock-snoozed` | route |  |  |  | ios |  |
| 495 | `widget` | route |  |  |  | ios |  |
| 496 | `widget-more` | route |  |  |  | ios |  |
| 497 | `widget-gallery` | route |  |  |  | ios |  |

## Chapter 17

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 498 | `settings-home` | route |  |  |  | ios |  |
| 499 | `settings-account` | route |  |  |  | ios |  |
| 500 | `settings-devices` | route |  |  |  | ios | STATE-MATRIX |
| 501 | `twostep-setup` | route |  |  |  | ios |  |
| 502 | `data-saver-choices` | route |  |  |  | ios | ONE |
| 503 | `download-data-states` | route |  |  |  | ios |  |
| 504 | `settings-privacy` | route |  |  |  | ios |  |
| 505 | `settings-applock` | route |  |  |  | ios |  |
| 506 | `settings-anon-feed` | sheet | yes |  |  | ios |  |
| 507 | `settings-notifs` | route |  |  |  | ios |  |
| 508 | `settings-notifs-chats` | route |  |  |  | ios |  |
| 509 | `settings-quiet` | route |  |  |  | ios |  |
| 510 | `settings-appearance` | route |  |  |  | ios |  |
| 511 | `settings-visual` | route |  |  |  | ios | ONE |
| 512 | `settings-data` | route |  |  |  | ios |  |
| 513 | `settings-blocked` | route |  |  |  | ios |  |
| 514 | `settings-muted` | route |  |  |  | ios |  |
| 515 | `settings-download-data` | route |  |  |  | ios |  |
| 516 | `settings-safety` | route |  |  |  | ios |  |
| 517 | `moderation-how` | route |  |  |  | ios | ONE |
| 518 | `my-reports` | route |  |  |  | ios | STATE-MATRIX |
| 519 | `my-strikes` | route |  |  |  | ios |  |
| 520 | `appeal-write` | route |  |  |  | ios | STATE-MATRIX |
| 521 | `verify-request` | route |  |  |  | ios | STATE-MATRIX |
| 522 | `account-correct` | route |  |  |  | ios |  |
| 523 | `settings-mistakes` | reference |  |  |  | ios | REFERENCE |
| 524 | `get-help` | route |  |  |  | ios |  |
| 525 | `settings-help` | route |  |  |  | ios |  |
| 526 | `help-rest` | route |  |  |  | ios | SEPARATE |
| 527 | `settings-about` | route |  |  |  | ios |  |
| 528 | `terms-page` | route |  |  |  | ios |  |
| 538 | `signout-alert` | sheet | yes |  |  | ios |  |
| 539 | `delete-account` | route |  |  |  | ios |  |
| 540 | `delete-account-rest` | route |  |  |  | ios | ONE |
| 541 | `delete-scheduled` | route |  |  |  | ios |  |
| 542 | `settings-sheet-lang` | sheet | yes |  |  | ios |  |
| 543 | `settings-password` | route |  |  |  | ios |  |
| 544 | `settings-verify` | route |  |  |  | ios |  |
| 545 | `chat-notifs-one` | route |  |  |  | ios |  |

## Chapter 18

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 546 | `state-offline` | trigger |  | `splash` |  | ios |  |
| 547 | `state-error` | trigger |  | `splash` |  | ios |  |
| 548 | `state-slow` | trigger |  | `splash` |  | ios |  |
| 549 | `state-maintenance` | trigger |  | `splash` |  | ios |  |
| 550 | `state-update` | trigger |  | `splash` |  | ios |  |
| 551 | `state-blocked` | trigger |  | `signin` |  | ios |  |
| 552 | `state-ratelimit` | trigger |  | `signin` |  | ios |  |
| 553 | `state-camera-denied` | trigger |  | `create-camera` |  | ios |  |
| 554 | `state-404` | trigger |  | `login-lookup` |  | ios |  |
| 555 | `state-toasts` | reference |  | `-` |  | ios | REFERENCE |
| 556 | `state-empty-saved` | reference |  | `-` |  | ios | REFERENCE |
| 557 | `state-skeleton-chat` | state |  | `chats-list` |  | ios |  |
| 558 | `lib-loading` | reference |  | `-` |  | ios | REFERENCE |
| 559 | `lib-errors` | reference |  | `-` |  | ios | REFERENCE |
| 560 | `lib-forms` | reference |  | `-` |  | ios | REFERENCE |
| 561 | `lib-confirms` | reference | yes | `-` |  | ios | REFERENCE |
| 562 | `lib-toasts` | reference |  | `-` |  | ios | REFERENCE |
| 563 | `update-progress` | variant |  |  |  | android | VARIANT-SET |
| 564 | `feature-off` | route |  | `-` |  | ios |  |
| 565 | `lib-layouts` | reference |  | `-` |  | ios | REFERENCE |
| 566 | `outside-emails` | reference |  | `-` |  | ios | SEPARATE |
| 567 | `outside-website` | reference |  | `-` |  | ios | SEPARATE |
| 568 | `outside-safety-icons` | reference |  | `-` |  | ios | SEPARATE |

## Chapter 19

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 569 | `admin-dashboard` | route |  |  |  | ios |  |
| 570 | `admin-users` | route |  |  |  | ios |  |
| 571 | `admin-user-detail` | route |  |  |  | ios |  |
| 572 | `admin-user-actions` | route |  |  |  | ios | STATE-MATRIX |
| 573 | `admin-grant-access` | route |  |  |  | ios |  |
| 574 | `admin-scoped` | reference |  | `admin-dashboard` |  | ios |  |
| 575 | `admin-dept-open` | route |  |  |  | ios | STATE-MATRIX |
| 576 | `admin-roles` | route |  |  |  | ios |  |
| 577 | `admin-approvals` | route |  |  |  | ios |  |
| 578 | `admin-signups` | route |  |  |  | ios |  |
| 579 | `admin-signup-filter` | sheet | yes |  |  | ios |  |
| 580 | `admin-signup-remind` | sheet | yes |  |  | ios |  |
| 581 | `admin-approval-detail` | route |  |  |  | ios |  |
| 582 | `admin-reject-reasons` | sheet | yes |  |  | ios |  |
| 583 | `admin-proof-open` | route |  |  |  | ios |  |
| 584 | `admin-report-open` | route |  |  |  | ios | STATE-MATRIX |
| 585 | `admin-anon-second` | route |  |  |  | ios |  |
| 586 | `admin-appeal-open` | route |  |  |  | ios |  |
| 587 | `admin-file-review` | route |  |  |  | ios |  |
| 588 | `admin-flags` | route |  |  |  | ios |  |
| 589 | `admin-flag-confirm` | sheet | yes |  |  | ios | STATE-MATRIX |
| 590 | `admin-partners` | route |  |  | partner_portal | ios |  |
| 591 | `admin-ad-review` | route |  |  | partner_portal | ios |  |
| 592 | `admin-library` | route |  |  |  | ios |  |
| 593 | `admin-content` | route |  |  |  | ios |  |
| 594 | `studio-compose` | route |  |  |  | ios |  |
| 595 | `admin-partner-tabs` | route |  |  |  | ios | SEPARATE |
| 596 | `admin-web` | reference |  | `admin-dashboard` |  | ios |  |
| 597 | `support-open` | route |  |  |  | ios | STATE-MATRIX |
| 598 | `admin-anon-reveal` | route |  |  |  | ios |  |
| 599 | `admin-appeals` | route |  |  |  | ios |  |
| 600 | `admin-departments` | route |  |  |  | ios |  |
| 601 | `admin-groups` | route |  |  |  | ios |  |
| 602 | `admin-group-open` | route |  |  |  | ios |  |
| 603 | `admin-invites` | route |  |  |  | ios |  |
| 604 | `admin-support` | route |  |  |  | ios |  |
| 605 | `admin-health` | route |  |  |  | ios |  |
| 606 | `admin-security` | route |  |  |  | ios |  |
| 607 | `admin-twostep-signin` | route |  |  |  | ios |  |
| 608 | `admin-moderation` | route |  |  |  | ios |  |
| 609 | `admin-comments` | route |  |  |  | ios |  |
| 610 | `admin-comment-open` | route |  |  |  | ios |  |
| 611 | `admin-audit` | route |  |  |  | ios |  |
| 612 | `admin-audit-detail` | route |  | `admin-audit` |  | ios |  |
| 613 | `admin-data-requests` | route |  |  |  | ios | ONE |
| 614 | `admin-keywords` | route |  |  |  | ios | ONE |
| 615 | `admin-campaigns` | route |  |  |  | ios |  |
| 616 | `admin-schools` | route |  |  |  | ios |  |
| 617 | `mgmt-insights` | route |  |  |  | ios |  |
| 618 | `mgmt-attendance` | route |  |  |  | ios |  |
| 619 | `mgmt-channel` | route |  |  |  | ios |  |
| 620 | `mgmt-channel-sent` | route |  |  |  | ios |  |
| 621 | `mgmt-broadcast` | route |  |  |  | ios |  |
| 622 | `mod-home` | route |  |  |  | ios |  |
| 623 | `lect-questions` | route |  |  |  | ios |  |
| 624 | `office-home` | route |  |  |  | ios |  |

## Chapter 20

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 642 | `lect-home` | route |  |  |  | ios |  |
| 643 | `role-tools` | route |  |  |  | ios |  |
| 644 | `classrep-home` | route |  |  |  | ios |  |
| 645 | `class-moderate` | route |  | `classrep-home` |  | ios |  |
| 646 | `classrep-approvals` | route |  | `classrep-home` |  | ios |  |
| 647 | `classrep-post` | route |  | `classrep-home` |  | ios |  |
| 648 | `ambassador-codes` | route |  |  |  | ios |  |
| 649 | `office-hours` | route |  |  |  | ios |  |
| 650 | `lect-answer` | route |  |  |  | ios | ONE |
| 651 | `poll-new` | route |  | `class-poll` |  | ios |  |
| 652 | `lect-mark-correct` | route |  |  |  | ios |  |
| 653 | `lect-file-verify` | route |  |  |  | ios |  |
| 654 | `my-classes` | route |  |  |  | ios |  |
| 655 | `announce-sent` | route |  |  |  | ios |  |
| 656 | `notice-audience` | route |  |  |  | ios |  |
| 657 | `office-request-open` | route |  |  |  | ios | ONE |
| 658 | `lostfound-admin` | route |  | `office-home` |  | ios | SEPARATE |
| 659 | `mgmt-survey` | route |  |  |  | ios |  |
| 660 | `mgmt-concern` | route |  |  |  | ios |  |
| 661 | `emergency-compose` | route |  |  |  | ios | SEPARATE |
| 662 | `mod-report-open` | route |  |  |  | ios | STATE-MATRIX |
| 663 | `lect-ask` | route |  |  |  | ios |  |
| 664 | `office-post` | route |  |  |  | ios |  |
| 665 | `notice-create` | route |  |  |  | ios |  |
| 666 | `office-readcounts` | route |  |  |  | ios |  |
| 667 | `class-poll` | route |  |  |  | ios |  |

## Chapter 21

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 625 | `sponsor-why` | sheet | yes |  | sponsored_posts | ios |  |
| 626 | `deal-detail` | route |  |  |  | ios |  |
| 627 | `sponsor-onboard` | route |  |  | partner_portal | ios |  |
| 628 | `sponsor-submitted` | route |  |  | partner_portal | ios |  |
| 629 | `sponsor-home` | route |  |  | sponsored_posts | ios |  |
| 630 | `business-billing` | route |  |  | partner_portal | ios | STATE-MATRIX |
| 631 | `sponsor-create` | route |  |  | partner_portal | ios |  |
| 632 | `sponsor-preview` | route |  |  | partner_portal | ios |  |
| 633 | `sponsor-pay` | route |  |  | partner_portal | ios |  |
| 634 | `sponsor-paid` | route |  |  | partner_portal | ios |  |
| 635 | `sponsor-results` | route |  |  | partner_portal | ios |  |
| 636 | `sponsor-redeem` | route |  |  | partner_portal | ios |  |

## Chapter 22

| P# | slug | kind | overlay | parent | switch | platform | multi-scenario |
|---|---|---|---|---|---|---|---|
| 637 | `android-fingerprint` | route |  |  |  | android |  |
| 638 | `android-permission` | sheet | yes |  |  | android |  |
| 639 | `android-notifs` | route |  |  |  | android |  |
| 640 | `android-update` | route |  |  |  | android |  |
| 641 | `android-more` | reference |  | `-` |  | android | SEPARATE |
