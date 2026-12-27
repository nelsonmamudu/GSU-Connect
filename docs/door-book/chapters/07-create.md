# Chapter 07 · Create

Camera-first create: photo, video, text, poll, voice, gallery, edit, audience, anonymous toggle, upload progress and drafts.

*Benchmarks:* Snapchat camera-first · Instagram create flow · BeReal capture

40 screens. NEW 32, REBUILD 8.


---
### P#153 · A#072 · `create-camera` · Create · Camera
**REBUILD** · app match G-035 Create (proposal) · always dark

**Purpose.** Opens straight into the camera: one swipe from Home. Mode carousel along the bottom, gallery thumbnail left, flip right.

**Design notes (interactions).**
* Tap shutter → Preview & edit.
* Hold shutter → record (Video).
* Swipe mode strip or tap: Photo / Video / Text / Poll / Voice.
* Thumbnail → Gallery. X → back to Home.

**Way in.** Tap from P#063 `perm-camera` (Don’t Allow), P#063 `perm-camera` (Allow), P#186 `create-text` ([X]), P#188 `create-voice` ([X]), P#193 `content-types` ([Image] Post Photo or t…), P#193 `content-types` ([CircleDashed] Moment A…) +1 more.

**Controls and where they go.**
* [X] → P#069 `home-foryou`
* [Settings2] → P#154 `cam-tools`
* [Timer] → P#154 `cam-tools`
* [Sparkles] → P#154 `cam-tools`
* [Grid3x3] → P#154 `cam-tools`
* Video → P#168 `create-video`
* Text → P#186 `create-text`
* Poll → P#187 `create-poll`
* Voice → P#188 `create-voice`
* (avatar / icon) → P#189 `create-gallery`
* (avatar / icon) → P#169 `create-captured`
* [SwitchCamera] → P#154 `cam-tools`
* **REQUIRED (not drawn)** “Photo” → local state change
* **REQUIRED (not drawn)** “Video” → local state change

**Agent's note.** Possible twin: “Create”, matched by name. Confirm it by eye before building this row.

---
### P#154 · A#379 · `cam-tools` · Camera · tools
**NEW** · nothing in the app yet · always dark

**Purpose.** Every camera control in one rail: flash, timer, effects, grid, zoom, camera flip, and the settings gear. Controls show their current value, never just an icon.

**Design notes (interactions).**
* Timer → 3 s / 10 s countdown ring.
* Effects → Effects tray.
* Zoom pills 0.5× 1× 2× 3×.
* Gear → camera settings (quality, grid, save originals).

**Way in.** Tap from P#153 `create-camera` ([Settings2]), P#153 `create-camera` ([Timer]), P#153 `create-camera` ([Sparkles]), P#153 `create-camera` ([Grid3x3]), P#153 `create-camera` ([SwitchCamera]).

**Controls and where they go.**
* (avatar / icon) → P#169 `create-captured`
* Back / close → previous screen (1 control)

---
### P#155 · A#380 · `edit-text` · Edit · text on a photo
**NEW** · nothing in the app yet · always dark

**Purpose.** Type over the photo. Four fonts, a colour dial, background pill and alignment. Pinch to resize, drag to move, drag to the bin to delete.

**Design notes (interactions).**
* Fonts row → switches style.
* Colour dots → text colour.
* Drag to bin → deletes the text.
* Done → back to Preview & edit.

**Way in.** **INTENDED** — The wiring table already names it: on create-captured the control 'Faculty' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Back / close → previous screen (3 controls)

---
### P#156 · A#381 · `edit-stickers` · Edit · sticker tray
**NEW** · nothing in the app yet · state: Sheet · always dark

**Purpose.** Stickers, emoji, GSU badges, time, place, @mention and a poll sticker. Recents first. Sticker packs are a later feature.

**Design notes (interactions).**
* Tap → drops onto the photo, drag/pinch to place.
* Poll / Question sticker → opens its mini editor.
* Search stickers at the top.

**Way in.** Tap from P#169 `create-captured` ([Download]), P#169 `create-captured` ([Type]), P#169 `create-captured` ([FaceSlightlySmiling]), P#169 `create-captured` ([Pencil]), P#169 `create-captured` ([EighthNote]), P#169 `create-captured` ([Crop]).

**Controls and where they go.**
* [Sticker] Sticker packs [ChevronRight] → P#158 `sticker-packs`
* Back / close → previous screen (2 controls)

---
### P#157 · A#382 · `edit-draw` · Edit · drawing
**NEW** · nothing in the app yet · always dark

**Purpose.** Three pens (fine, marker, highlighter), a colour wheel, an eraser and undo. Size slider on the left edge.

**Design notes (interactions).**
* Undo → removes the last stroke.
* Done → back to Preview.
* Eraser → toggles.

**Way in.** **DOOR** — [WIRE] Edit toolbar icon [pencil]. Tap: Opens `edit-draw`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen. (15-door-controls.md #5; picture: docs/handoff/door-frames/create-captured.jpg)

**Controls and where they go.**
* Back / close → previous screen (2 controls)

---
### P#160 · A#383 · `edit-music` · Edit · music picker
**NEW** · nothing in the app yet · state: Sheet · always dark

**Purpose.** A licensed library, Trending first. Preview plays 10 seconds; the slider picks which part of the song plays.

**Design notes (interactions).**
* Play → preview.
* Tap a track → added with the lyric / cover sticker.
* Search by song or artist.

**Way in.** **DOOR** — [WIRE] Edit toolbar icon [eighth-note]. Tap: Opens `edit-music`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen. (15-door-controls.md #6; picture: docs/handoff/door-frames/create-captured.jpg)

**Controls and where they go.**
* Back / close → previous screen (2 controls)
* 3 local control(s) (chips, toggles, segments): state change only

---
### P#161 · A#384 · `edit-crop` · Edit · crop and rotate
**NEW** · nothing in the app yet · always dark

**Purpose.** Corner handles, aspect ratios (Free, 1:1, 4:5, 9:16), a straighten dial and 90° rotate. Reset is always visible.

**Design notes (interactions).**
* Aspect chips → snap the frame.
* Rotate → 90°.
* Reset → original.

**Way in.** **DOOR** — [WIRE] Edit toolbar icon [crop]. Tap: Opens `edit-crop`. Fault D-004: the wiring table sends all six toolbar icons to edit-stickers; each goes to its own screen. (15-door-controls.md #7; picture: docs/handoff/door-frames/create-captured.jpg)

**Controls and where they go.**
* Back / close → previous screen (2 controls)

---
### P#162 · A#385 · `create-multi` · Create · several photos
**NEW** · nothing in the app yet · always dark

**Purpose.** After picking up to 10 photos each gets its own edit. The strip at the bottom reorders by drag, removes with the ✕ and shows which are edited.

**Design notes (interactions).**
* Tap a thumbnail → edit that photo.
* Drag → change order.
* ✕ → remove it.
* Next → Post details (75).

**Way in.** **DOOR** — [WIRE] 'Next' with 2 to 10 photos selected. Tap: 2 to 10 selected -> `create-multi` (edit strip). Exactly 1 selected -> `create-captured`. 0 selected -> Next is greyed (--l3), not tappable. Eleventh tap shows toast 'You can pick up to 10'. (15-door-controls.md #8; picture: docs/handoff/door-frames/create-gallery.jpg)

**Controls and where they go.**
* Next → P#170 `create-share`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(75)” = P#170 `create-share`

---
### P#163 · A#386 · `gallery-albums` · Gallery · albums and limited access
**NEW** · nothing in the app yet · always dark

**Purpose.** An albums dropdown (Recents, Favourites, Screenshots, Videos), plus the iPhone ‘Selected photos’ banner when access is limited and the ‘No access’ prompt.

**Design notes (interactions).**
* Albums ▾ → album list.
* Manage → system ‘Select more photos’.
* No access → Open Settings (238 style).

**Way in.** **INTENDED** — The wiring table already names it: on create-gallery the control 'Recents' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Next → P#170 `create-share`
* Manage → toast "Opening photo access…"
* Back / close → previous screen (1 control)

---
### P#164 · A#387 · `video-trim` · Video · trim and cover
**NEW** · nothing in the app yet · always dark

**Purpose.** Drag the yellow handles to trim (max 60 s for Clips, 30 s for Moments). Pick a cover frame from the strip.

**Design notes (interactions).**
* Handles → set start/end.
* Cover → choose frame.
* Next → Post details.

**Way in.** Tap from P#178 `upload-failed` (Trim video).

**Controls and where they go.**
* Next → P#170 `create-share`
* Back / close → previous screen (1 control)

---
### P#165 · A#388 · `clip-tools` · Clips · sounds, speed, timer and effects
**NEW** · nothing in the app yet · always dark

**Purpose.** The record screen’s tools open as tiny panels on top of the camera: sound list, speed (0.3× to 3×), countdown timer, effects.

**Design notes (interactions).**
* Add sound → Sound list.
* Speed → 0.3× 0.5× 1× 2× 3×.
* Timer → 3 s / 10 s, then hands-free recording.
* Effects → tray of face and colour effects.

**Way in.** Tap from P#217 `clips-create` ([RefreshCw]), P#217 `clips-create` ([Timer]), P#217 `clips-create` ([Gauge]), P#217 `clips-create` ([Sparkles]), P#217 `clips-create` ([Zap]).

**Controls and where they go.**
* (avatar / icon) → P#166 `clip-recording`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Record screen with the right tool rail (Flip, Speed, Timer, Effects, Flash), the Add sound pill, the speed panel open (0.3x to 3x) and the 15s/30s/60s length chooser. Not drawn: Sound list, Timer panel (3 s / 10 s), Effects tray. Build: Panels over the camera, one at a time. Sound list is a sheet; Speed and Timer are the pill rows as drawn; Effects is a tray. Closing a panel returns to the plain camera. (1) sounds · (2) speed · (3) timer · (4) effects

---
### P#166 · A#389 · `clip-recording` · Clips · recording in progress
**NEW** · nothing in the app yet · state: Recording · always dark

**Purpose.** A segmented progress bar at the top fills as you hold. Release to pause, tap ✓ to finish, ⌫ removes the last segment.

**Design notes (interactions).**
* Hold → records a segment.
* ⌫ → delete last segment.
* ✓ → Review the Clip.

**Way in.** Tap from P#165 `clip-tools`.

**Controls and where they go.**
* [Check] → P#167 `clip-review`
* Back / close → previous screen (1 control)

---
### P#167 · A#390 · `clip-review` · Clips · play back, trim and choose the cover
**NEW** · nothing in the app yet · always dark

**Purpose.** After recording the Clip loops. Trim the ends, change the sound volume, pick the cover frame, then Next to the Post a Clip screen (94).

**Design notes (interactions).**
* Trim → same handles as video trim.
* Volume → original sound / music mix.
* Cover → choose frame.
* Next → Post a Clip.

**Way in.** Tap from P#166 `clip-recording` ([Check]).

**Controls and where they go.**
* Next → P#218 `clips-publish`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Looping preview with the tool rail (Trim, Volume, Cover, Text, Effects), the sound row and the volume mix bars. Not drawn: Trim handles state, cover-frame picker. Build: Preview is the base state. Trim shows the same handles as video trim; Cover shows a filmstrip; Volume is the mix bars as drawn. Next -> clips-publish. (1) play back · (2) trim · (3) choose the cover

**Cross-references resolved.** “(94)” = P#218 `clips-publish`

---
### P#168 · A#073 · `create-video` · Create · Recording video
**NEW** · nothing in the app yet · state: Recording · always dark

**Purpose.** Hold-to-record up to 60 s with a growing red timer pill. Chrome fades away so the frame is the hero.

**Design notes (interactions).**
* Release or tap stop → Preview.
* Drag finger up/down while holding to zoom.

**Way in.** Tap from P#153 `create-camera` (Video).

**Controls and where they go.**
* [X] → P#069 `home-foryou`
* [Settings2] → P#154 `cam-tools` — **corrected D-006**
* (avatar / icon) → P#189 `create-gallery`
* (avatar / icon) → P#169 `create-captured`
* [SwitchCamera] → local state — **corrected D-006**

---
### P#169 · A#074 · `create-captured` · Preview & edit
**NEW** · nothing in the app yet · always dark

**Purpose.** Edit tools on the right (text, stickers, draw, music), destination pills at the bottom: Moment, Post or Anonymous.

**Design notes (interactions).**
* Aa → type over photo. Sticker → sticker tray. Pen → draw.
* Your Moment (24h) → Share to Moment.
* Post to feed → Details & audience.
* Download saves to Photos.

**Way in.** Tap from P#153 `create-camera`, P#154 `cam-tools`, P#168 `create-video` ([Settings2]), P#168 `create-video`, P#168 `create-video` ([SwitchCamera]), P#189 `create-gallery` (Next).

**Controls and where they go.**
* [Download] → toast "Saved to your phone" — **corrected D-004**
* [Type] → P#155 `edit-text` — **corrected D-004**
* [FaceSlightlySmiling] → P#156 `edit-stickers` — **corrected D-004**
* [Pencil] → P#157 `edit-draw` — **corrected D-004**
* [EighthNote] → P#160 `edit-music` — **corrected D-004**
* [Crop] → P#161 `edit-crop` — **corrected D-004**
* Your Moment → P#191 `create-posted`
* Post [ChevronRight] → P#170 `create-share`
* [Ghost] → P#131 `pulse-compose`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Faculty” → P#155 `edit-text`

---
### P#170 · A#075 · `create-share` · Post details
**REBUILD** · app match C-024 Post · scrolled 1 (proposal)

**Purpose.** Caption, audience, anonymous toggle and extras on one calm page. Anonymous toggle is clearly separated from named posting.

**Design notes (interactions).**
* Audience row → Audience sheet.
* Anonymous switch → explains identity handling.
* Share → uploads with progress on Home.

**Way in.** Tap from P#162 `create-multi` (Next), P#163 `gallery-albums` (Next), P#164 `video-trim` (Next), P#169 `create-captured` (Post [ChevronRight]), P#171 `place-search` ([MapPin] GSU Main Campu…), P#171 `place-search` ([MapPin] University Lib…) +14 more.

**Controls and where they go.**
* Share → P#190 `create-uploading`
* [Globe] Audience Everyone [ChevronRight] → P#185 `create-audience`
* [Ghost] Post anonymously → P#179 `details-anon-on`
* [MapPin] Add location GSU Main Campus [ChevronRight] → P#171 `place-search`
* [AtSign] Tag people [ChevronRight] → P#172 `tag-people`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** control containing “Topic” → P#181 `topic-pick`

**Agent's note.** Possible twin: “Post · scrolled 1”, matched by name. Confirm it by eye before building this row.

---
### P#171 · A#391 · `place-search` · Post details · place search
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** ‘Add location’ opens a search with nearby campus places first (library, lecture theatres, hostels), then the wider area.

**Design notes (interactions).**
* Tap a place → fills the row.
* Search → live results.
* No location access → only campus places shown.

**Way in.** Tap from P#170 `create-share` ([MapPin] Add location G…), P#180 `event-create-2` ([MapPin] Place Main Aud…).

**Controls and where they go.**
* [MapPin] GSU Main Campus 0 m → P#170 `create-share`
* [MapPin] University Library 120 m → P#170 `create-share`
* [MapPin] Lecture Theatre 2 180 m → P#170 `create-share`
* [MapPin] Hostel B 400 m → P#170 `create-share`
* [MapPin] Main Auditorium 260 m → P#170 `create-share`
* Back / close → previous screen (1 control)

---
### P#172 · A#392 · `tag-people` · Post details · tag people
**NEW** · nothing in the app yet

**Purpose.** Search connections first, then anyone. Tagged people appear as little chips on the photo; they get a notification and can remove their tag.

**Design notes (interactions).**
* Tap a photo → place a tag.
* Remove my tag → in the post menu of a post you’re tagged in.
* Done → Post details.

**Way in.** Tap from P#170 `create-share` ([AtSign] Tag people [Ch…).

**Controls and where they go.**
* Done → P#170 `create-share`
* Back / close → previous screen (1 control)

---
### P#173 · A#393 · `close-friends` · Close friends · make and change the list
**NEW** · nothing in the app yet

**Purpose.** A private list for posts and Moments. Nobody is told they were added. A green star marks these posts for the people on it.

**Design notes (interactions).**
* Add / remove → toggles instantly.
* Suggested → people you chat with most.
* Done → back to Audience (76).

**Way in.** Tap from P#175 `moment-audience` ([Star] Close friends 8 …), P#175 `moment-audience` ([UserRoundCheck] Choose…).

**Controls and where they go.**
* Back / close → previous screen (2 controls)

**Cross-references resolved.** “(76)” = P#185 `create-audience`

---
### P#174 · A#394 · `class-group-pick` · Audience · choose a class group
**REBUILD** · app match C-042 Audience · My class (proposal) · state: Sheet

**Purpose.** ‘A class group’ shows only the groups you’re in. Pick one or several; only members can see the post.

**Design notes (interactions).**
* Tick groups → Done.
* Class reps can post to their class notice board instead (288).

**Way in.** **INTENDED** — The wiring table already names it: on create-audience the control 'class group' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Back / close → previous screen (2 controls)

**Cross-references resolved.** “(288)” = P#665 `notice-create`

**Agent's note.** Possible twin: “Audience · My class”, matched by name. Confirm it by eye before building this row.

---
### P#175 · A#395 · `moment-audience` · Moment · who can see it
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** ‘Your Moment’ no longer posts straight away: a quick choice first. The last choice is remembered.

**Design notes (interactions).**
* Connections → default.
* Close friends → green ring.
* Custom → pick people.
* Share → toast, Moment appears on Home.

**Way in.** Tap from P#180 `event-create-2` ([Eye] Who can see it Ev…).

**Controls and where they go.**
* [Star] Close friends 8 people [ChevronRight] → P#173 `close-friends`
* [UserRoundCheck] Choose people… [ChevronRight] → P#173 `close-friends`
* Share Moment → P#191 `create-posted`
* Back / close → previous screen (1 control)

---
### P#176 · A#396 · `voice-review` · Voice post · after recording
**NEW** · nothing in the app yet · always dark

**Purpose.** Stop, listen back, try again, add words, then post. Voice masking is a switch with a 3-second sample.

**Design notes (interactions).**
* Play → listens back with waveform scrub.
* Try again → discards, back to recording.
* Mask my voice → switch, plays masked sample.
* Post → Posted (82).

**Way in.** **STATE** — After Stop on create-voice: listen back, retry, add words, Post.

**Controls and where they go.**
* Post → P#191 `create-posted`
* Try again → P#188 `create-voice`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

**Cross-references resolved.** “(82)” = P#191 `create-posted`

---
### P#177 · A#397 · `drafts` · Drafts
**NEW** · nothing in the app yet

**Purpose.** Anything left unfinished is kept on the phone as a draft: photos, text, voice, polls. Open to continue, swipe to delete. Drafts older than 30 days are cleared.

**Design notes (interactions).**
* Open → resumes in the right Create screen.
* Swipe → Delete.
* Reached from the ‘Discard?’ sheet and the Create menu.

**Way in.** Tap from P#178 `upload-failed` (Save as draft).

**Controls and where they go.**
* Edit → toast "Select drafts to delete"
* Photo · 3 photos Faculty Week day 1… Edited 2h ago [Chevron… → P#170 `create-share`
* Text post If you can read this… Yesterday [ChevronRight] → P#170 `create-share`
* Voice post · 0:27 Voice note 3 days ago [ChevronRight] → P#170 `create-share`
* Back / close → previous screen (1 control)

---
### P#178 · A#398 · `upload-failed` · Upload failed, too long or too big
**NEW** · nothing in the app yet · state: Error

**Purpose.** Three clear failure notes on the progress card with the one thing to do for each.

**Design notes (interactions).**
* Try again → resumes from where it stopped.
* Trim → Video trim.
* Cancel → keeps it as a draft.

**Way in.** **STATE** — Progress card turns into one of three failure notes (failed, too long, too big). 'Save as draft' -> drafts.

**Controls and where they go.**
* Try again → toast "Resuming upload…"
* Save as draft → P#177 `drafts`
* Trim video → P#164 `video-trim`
* Choose another → P#189 `create-gallery`
* **REQUIRED (not drawn)** control containing “Save as” → P#177 `drafts`

---
### P#179 · A#399 · `details-anon-on` · Post details · ‘Post anonymously’ on
**NEW** · nothing in the app yet · always dark

**Purpose.** Turning it on changes the page: audience becomes ‘Anonymous feed’, tags and location are removed, and the page says what happens to the post.

**Design notes (interactions).**
* Switch off → returns to the normal details.
* Post → Anonymous post sent (gist-sent).
* Tag people, location and audience rows are greyed out.

**Way in.** Tap from P#170 `create-share` ([Ghost] Post anonymously).

**Controls and where they go.**
* Post → P#142 `gist-sent`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#180 · A#400 · `event-create-2` · Create an event · cover, date, place, who can see, published
**NEW** · nothing in the app yet

**Purpose.** The parts after the form: cover photo with crop, date and time pickers, place search, an audience list, and the ‘Event published’ result.

**Design notes (interactions).**
* Cover → gallery.
* Date & time → wheel pickers.
* Who can see → Everyone · My department · Invite only.
* Publish → ‘Event published’ with share button.

**Way in.** **DOOR** — [FIX] The bottom button on event-create must say 'Next', not 'Publish event' (design fault D-022). event-create-2 already has its own Publish (top right), cover, date wheel, place row and audience row. Tap: Next -> `event-create-2` (cover, date and time wheel, place search, audience list). Publish (top right of event-create-2, x=312 y=62) -> `create-posted`. (15-door-controls.md #9; picture: docs/handoff/door-frames/event-create.jpg)

**Controls and where they go.**
* Publish → P#435 `event-detail`
* [MapPin] Place Main Auditorium [ChevronRight] → P#171 `place-search`
* [Eye] Who can see it Everyone [ChevronRight] → P#175 `moment-audience`
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Second step of the form: cover with 'Change cover', Starts / Ends / Place / Who can see rows, an inline date strip, Publish top right. Not drawn: Place search, audience list (Everyone / My department / Invite only), time wheels, the 'Event published' result with Share. Build: One route (step 2). Rows open sheets (date and time wheels, place search, audience list). Publish -> 'Event published' as a success state of the same route (a full-screen result with Share and View event). Publish lives here only (D-022). (1) cover · (2) date · (3) place · (4) who can see · (5) published

---
### P#181 · A#401 · `topic-pick` · Post details · topic
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Optional topic helps the post reach the right people. One topic per post, from a fixed campus list.

**Design notes (interactions).**
* Pick one → fills the ‘Topic’ row.
* None → fine, still posts.
* Search → filters.

**Way in.** **INTENDED** — The wiring table already names it: on create-share the control 'Topic' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Back / close → previous screen (1 control)
* 15 local control(s) (chips, toggles, segments): state change only

---
### P#182 · A#402 · `quick-poll` · This or That · quick poll
**NEW** · nothing in the app yet

**Purpose.** A two-option poll in two taps: type the question, add two images or words, done. It’s the shortcut promised on the Create · Poll screen.

**Design notes (interactions).**
* Swap → swaps the two sides.
* Post → feed card (50).
* Image on either side → gallery.

**Way in.** **DOOR** — [ADD] Segmented control 'Poll | This or That'. Tap: 'This or That' segment swaps the form for `quick-poll` in place (no push). Poll is selected by default. (15-door-controls.md #10; picture: docs/handoff/door-frames/create-poll.jpg)

**Controls and where they go.**
* Post → P#085 `home-poll`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(50)” = P#085 `home-poll`

---
### P#183 · A#592 · `meme-templates` · Meme maker · choose a template
**NEW** · nothing in the app yet

**Purpose.** A grid of popular campus-safe templates plus ‘Upload your own’. Templates are refreshed weekly by the content team; nothing here is posted until you press Next on the details page.

**Design notes (interactions).**
* Template → Meme editor.
* Upload your own → Gallery.
* Search → filters templates by name.
* Chips: Trending · Campus · Classic · Mine.

**Way in.** Tap from P#194 `create-menu` ([FaceGrinning] Meme).

**Controls and where they go.**
* Lecturer: ‘It’s easy’ Me at 2 AM → P#184 `meme-edit`
* Me, before CA Me, after CA → P#184 `meme-edit`
* Hostel light NEPA → P#184 `meme-edit`
* Group project Me alone → P#184 `meme-edit`
* No class today Class rep: Surprise → P#184 `meme-edit`
* Exam week Me → P#184 `meme-edit`
* [Upload] Upload your own picture → P#189 `create-gallery`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only

---
### P#184 · A#593 · `meme-edit` · Meme maker · add your text
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** The picture fills the screen with two text boxes you type into. Font, colour and size sit on a tool row; stickers and drawing reuse the photo editor tools.

**Design notes (interactions).**
* Tap top or bottom text → type. Pinch to resize, drag to move.
* Font / Colour / Size / Sticker → bottom tool row.
* Next → Post details (the same page photos use).
* Back → asks before discarding.

**Way in.** Tap from P#183 `meme-templates` (Lecturer: ‘It’s easy’ M…), P#183 `meme-templates` (Me, before CA Me, after…), P#183 `meme-templates` (Hostel light NEPA), P#183 `meme-templates` (Group project Me alone), P#183 `meme-templates` (No class today Class re…), P#183 `meme-templates` (Exam week Me).

**Controls and where they go.**
* Next → P#170 `create-share`
* [Type] Font → toast "Font options"
* [Palette] Colour → toast "Colour options"
* [AArrowUp] Size → toast "Size options"
* [Sticker] Sticker → toast "Sticker options"
* [Pencil] Draw → toast "Draw options"
* [Crop] Crop → toast "Crop options"
* Back / close → previous screen (1 control)

---
### P#185 · A#076 · `create-audience` · Audience
**REBUILD** · app match C-041 Audience · My dept (proposal) · state: Sheet

**Purpose.** Who can see this: everyone, connections, department, close friends or a class group.

**Way in.** Tap from P#170 `create-share` ([Globe] Audience Everyo…).

**Controls and where they go.**
* [Globe] Everyone on GSU Connect Default [Check] → P#170 `create-share`
* [Users] Connections People connected with you → P#170 `create-share`
* [GraduationCap] My department Computer Science → P#170 `create-share`
* [Star] Close friends 12 people → P#170 `create-share`
* [BookOpen] A class group CSC 301, MTH 201… → P#170 `create-share`
* Back / close → previous screen (2 controls)
* **REQUIRED (not drawn)** control containing “Close friends” → P#173 `close-friends`
* **REQUIRED (not drawn)** control containing “class group” → P#174 `class-group-pick`

**Agent's note.** Possible twin: “Audience · My dept”, matched by name. Confirm it by eye before building this row.

---
### P#186 · A#077 · `create-text` · Create · Text post
**NEW** · nothing in the app yet · always dark

**Purpose.** Big type on colour backgrounds, perfect for quick thoughts and anonymous posts. Swipe backgrounds.

**Design notes (interactions).**
* Tap palette dot to change background.
* Aa cycles three type styles.

**Way in.** Tap from P#153 `create-camera` (Text), P#194 `create-menu` ([Type] Text).

**Controls and where they go.**
* [X] → P#153 `create-camera`
* Next → P#170 `create-share`
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#187 · A#078 · `create-poll` · Create · Poll
**REBUILD** · app match G-035 Create (proposal)

**Purpose.** Question plus 2–4 options, duration and a ‘This or That’ shortcut. Live preview of how it will look in the feed.

**Design notes (interactions).**
* Add option (+) up to 4.
* Duration: 1h / 6h / 24h / 3d.

**Way in.** Tap from P#153 `create-camera` (Poll), P#194 `create-menu` ([ChartBar] Poll).

**Controls and where they go.**
* Post → P#190 `create-uploading`
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** “Add option” → local state change
* **REQUIRED (not drawn)** “Remove” → local state change

**Agent's note.** Possible twin: “Create”, matched by name. Confirm it by eye before building this row.

---
### P#188 · A#079 · `create-voice` · Create · Voice
**REBUILD** · app match G-035 Create (proposal) · state: Recording · always dark

**Purpose.** Hold to record a voice moment or anonymous post. Live waveform and a slide-to-cancel hint.

**Design notes (interactions).**
* Release to preview. Slide left to cancel.
* Voice mask toggle for anonymous posts.

**Way in.** Tap from P#153 `create-camera` (Voice), P#176 `voice-review` (Try again), P#194 `create-menu` ([Mic] Voice).

**Controls and where they go.**
* [X] → P#153 `create-camera`
* 1 local control(s) (chips, toggles, segments): state change only

**Agent's note.** Possible twin: “Create”, matched by name. Confirm it by eye before building this row.

---
### P#189 · A#080 · `create-gallery` · Gallery picker
**NEW** · nothing in the app yet

**Purpose.** Recents grid with multi-select (up to 10), album switcher and limited-access banner.

**Design notes (interactions).**
* Tap to select (numbered). Next → Edit.
* Albums → switch folder.

**Way in.** Tap from P#064 `perm-photos` (Don’t Allow), P#064 `perm-photos` (Allow), P#153 `create-camera`, P#168 `create-video`, P#178 `upload-failed` (Choose another), P#183 `meme-templates` ([Upload] Upload your ow…) +2 more.

**Controls and where they go.**
* Next → P#169 `create-captured`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Recents” → P#163 `gallery-albums`

---
### P#190 · A#081 · `create-uploading` · Posting… (progress)
**NEW** · nothing in the app yet · state: Loading

**Purpose.** Optimistic post: the item appears immediately with a thin progress bar. Cellular-friendly compression runs in the background.

**Design notes (interactions).**
* Fail → ‘Will send when you’re back’ with Retry.

**Way in.** Tap from P#170 `create-share` (Share), P#187 `create-poll` (Post), P#218 `clips-publish` (Post Clip).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#191 · A#082 · `create-posted` · Posted · success
**REBUILD** · app match C-046 Posted (proposal) · state: Success

**Purpose.** Toast with haptic success, new item on top of the feed, streak counter ticks up.

**Design notes (interactions).**
* View → opens the new post.

**Way in.** Tap from P#169 `create-captured` (Your Moment), P#175 `moment-audience` (Share Moment), P#176 `voice-review` (Post).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* Computer Science → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Faculty Week day 1 and the energy is unmatched #FacultyWeek → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 0 → P#076 `home-reactions`
* [MessageCircle] 0 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* View → P#113 `post-detail`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Possible twin: “Posted”, matched by name. Confirm it by eye before building this row.

---
### P#192 · A#083 · `create-discard` · Discard draft?
**NEW** · nothing in the app yet · state: Action sheet

**Purpose.** Leaving a non-empty composer offers Save as Draft so nothing is lost.

**Way in.** Tap from P#217 `clips-create` ([X]).

**Controls and where they go.**
* Discard post → P#069 `home-foryou`
* Save as draft → P#069 `home-foryou`
* Back / close → previous screen (2 controls)

---
### P#193 · A#084 · `content-types` · Which one should I use?
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** A tiny help sheet that ends the confusion between Post, Moment, Clip and Anonymous post.

**Design notes (interactions).**
* Reached from ‘Not sure?’ in the Create menu.
* Each row opens that composer.

**Way in.** Tap from P#194 `create-menu` (Not sure which to use?).

**Controls and where they go.**
* [Image] Post Photo or text that stays on your profile and f… → P#153 `create-camera`
* [CircleDashed] Moment A photo or video that disappears afte… → P#153 `create-camera`
* [Clapperboard] Clip Short vertical video (up to 60 s) that … → P#217 `clips-create`
* [VenetianMask] Anonymous post Text, voice or poll with no n… → P#131 `pulse-compose`
* Back / close → previous screen (1 control)

---
### P#194 · A#085 · `create-menu` · Create menu (+)
**REBUILD** · app match G-035 Create (proposal)

**Purpose.** The + button opens this sheet over the camera. Camera stays one tap away, but groups, events, notices and files finally have a starting point. Role-only items (Notice) appear only for class reps, lecturers and offices.

**Design notes (interactions).**
* Camera → Camera.
* Clip → Record a Clip.
* Text · Poll · Voice → their composers.
* Anonymous post → Anonymous composer.
* Group → New group. Event → Create event. Notice (staff) → Post a notice. Share a file → Upload to Study Library.
* Not sure? → Which one should I use?

**Way in.** Tab bar (Create (+)).

**Controls and where they go.**
* [Camera] Camera → P#153 `create-camera`
* [Clapperboard] Clip → P#217 `clips-create`
* [Type] Text → P#186 `create-text`
* [ChartBar] Poll → P#187 `create-poll`
* [Mic] Voice → P#188 `create-voice`
* [VenetianMask] Anonymous → P#131 `pulse-compose`
* [FaceGrinning] Meme → P#183 `meme-templates`
* [Users] New group [ChevronRight] → P#285 `group-new`
* [CalendarPlus] Create an event [ChevronRight] → P#449 `event-create`
* [FileUp] Share a file Study Library [ChevronRight] → P#366 `library-upload`
* [Megaphone] Post a notice Class reps & staff [ChevronRight] → P#665 `notice-create`
* Not sure which to use? → P#193 `content-types`
* Back / close → previous screen (2 controls)
* **REQUIRED (not drawn)** control containing “Draft” → P#177 `drafts`

**Agent's note.** Possible twin: “Create”, matched by name. Confirm it by eye before building this row.
