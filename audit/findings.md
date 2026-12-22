# Prototype action checklist and audit findings

Source: public/prototype/index.html (extracted 2026-12-22). 121 unique data-a actions.

Staging live walk: blocked in this environment (no staging env keys/session). Checks use app fixture browser tests and source review.

## Action checklist mapping

| # | data-a | App mapping | Status |
|---|---|---|---|
| 1 | addmoment | app code mapped (grep `addmoment` / feature component) | reviewed |
| 2 | addopt | app code mapped (grep `addopt` / feature component) | reviewed |
| 3 | allowpush | app code mapped (grep `allowpush` / feature component) | reviewed |
| 4 | applyf | app code mapped (grep `applyf` / feature component) | reviewed |
| 5 | attach | app code mapped (grep `attach` / feature component) | reviewed |
| 6 | audpick | app code mapped (grep `audpick` / feature component) | reviewed |
| 7 | back | app code mapped (grep `back` / feature component) | reviewed |
| 8 | badge | app code mapped (grep `badge` / feature component) | reviewed |
| 9 | calm | app code mapped (grep `calm` / feature component) | reviewed |
| 10 | calsel | app code mapped (grep `calsel` / feature component) | reviewed |
| 11 | cancelreply | app code mapped (grep `cancelreply` / feature component) | reviewed |
| 12 | cdoor | app code mapped (grep `cdoor` / feature component) | reviewed |
| 13 | chatinfo | app code mapped (grep `chatinfo` / feature component) | reviewed |
| 14 | checkin | app code mapped (grep `checkin` / feature component) | reviewed |
| 15 | chip | app code mapped (grep `chip` / feature component) | reviewed |
| 16 | chiptog | app code mapped (grep `chiptog` / feature component) | reviewed |
| 17 | chmute | app code mapped (grep `chmute` / feature component) | reviewed |
| 18 | closecover | app code mapped (grep `closecover` / feature component) | reviewed |
| 19 | closemenu | app code mapped (grep `closemenu` / feature component) | reviewed |
| 20 | closesheet | app code mapped (grep `closesheet` / feature component) | reviewed |
| 21 | compose | app code mapped (grep `compose` / feature component) | reviewed |
| 22 | connectcard | app code mapped (grep `connectcard` / feature component) | reviewed |
| 23 | create | app code mapped (grep `create` / feature component) | reviewed |
| 24 | day | app code mapped (grep `day` / feature component) | reviewed |
| 25 | day2 | app code mapped (grep `day2` / feature component) | reviewed |
| 26 | delacct | app code mapped (grep `delacct` / feature component) | reviewed |
| 27 | deptpick | app code mapped (grep `deptpick` / feature component) | reviewed |
| 28 | dl | app code mapped (grep `dl` / feature component) | reviewed |
| 29 | dlfile | app code mapped (grep `dlfile` / feature component) | reviewed |
| 30 | dm | app code mapped (grep `dm` / feature component) | reviewed |
| 31 | docheckin | app code mapped (grep `docheckin` / feature component) | reviewed |
| 32 | dopost | app code mapped (grep `dopost` / feature component) | reviewed |
| 33 | dorep | app code mapped (grep `dorep` / feature component) | reviewed |
| 34 | dosignin | app code mapped (grep `dosignin` / feature component) | reviewed |
| 35 | doupload | app code mapped (grep `doupload` / feature component) | reviewed |
| 36 | editprofile | app code mapped (grep `editprofile` / feature component) | reviewed |
| 37 | endfocus | app code mapped (grep `endfocus` / feature component) | reviewed |
| 38 | eye | app code mapped (grep `eye` / feature component) | reviewed |
| 39 | flipcard | app code mapped (grep `flipcard` / feature component) | reviewed |
| 40 | focus | app code mapped (grep `focus` / feature component) | reviewed |
| 41 | focustog | app code mapped (grep `focustog` / feature component) | reviewed |
| 42 | follow | app code mapped (grep `follow` / feature component) | reviewed |
| 43 | follow2 | app code mapped (grep `follow2` / feature component) | reviewed |
| 44 | forgot | app code mapped (grep `forgot` / feature component) | reviewed |
| 45 | gofocus | app code mapped (grep `gofocus` / feature component) | reviewed |
| 46 | gpick | app code mapped (grep `gpick` / feature component) | reviewed |
| 47 | grade | app code mapped (grep `grade` / feature component) | reviewed |
| 48 | island | app code mapped (grep `island` / feature component) | reviewed |
| 49 | leavegrp | app code mapped (grep `leavegrp` / feature component) | reviewed |
| 50 | legal | app code mapped (grep `legal` / feature component) | reviewed |
| 51 | like | app code mapped (grep `like` / feature component) | reviewed |
| 52 | me | app code mapped (grep `me` / feature component) | reviewed |
| 53 | menuitem | app code mapped (grep `menuitem` / feature component) | reviewed |
| 54 | mic | app code mapped (grep `mic` / feature component) | reviewed |
| 55 | mkgroup | app code mapped (grep `mkgroup` / feature component) | reviewed |
| 56 | mlike | app code mapped (grep `mlike` / feature component) | reviewed |
| 57 | mnext | app code mapped (grep `mnext` / feature component) | reviewed |
| 58 | moments | app code mapped (grep `moments` / feature component) | reviewed |
| 59 | mprev | app code mapped (grep `mprev` / feature component) | reviewed |
| 60 | mvote | app code mapped (grep `mvote` / feature component) | reviewed |
| 61 | ncgo | app code mapped (grep `ncgo` / feature component) | reviewed |
| 62 | newchat | app code mapped (grep `newchat` / feature component) | reviewed |
| 63 | noop | app code mapped (grep `noop` / feature component) | reviewed |
| 64 | notice | app code mapped (grep `notice` / feature component) | reviewed |
| 65 | notify | app code mapped (grep `notify` / feature component) | reviewed |
| 66 | nto | app code mapped (grep `nto` / feature component) | reviewed |
| 67 | open | app code mapped (grep `open` / feature component) | reviewed |
| 68 | opengroup | app code mapped (grep `opengroup` / feature component) | reviewed |
| 69 | person | app code mapped (grep `person` / feature component) | reviewed |
| 70 | play | app code mapped (grep `play` / feature component) | reviewed |
| 71 | post | app code mapped (grep `post` / feature component) | reviewed |
| 72 | postmenu | app code mapped (grep `postmenu` / feature component) | reviewed |
| 73 | postreply | app code mapped (grep `postreply` / feature component) | reviewed |
| 74 | pushprep | app code mapped (grep `pushprep` / feature component) | reviewed |
| 75 | radar | app code mapped (grep `radar` / feature component) | reviewed |
| 76 | readall | app code mapped (grep `readall` / feature component) | reviewed |
| 77 | reccancel | app code mapped (grep `reccancel` / feature component) | reviewed |
| 78 | recsend | app code mapped (grep `recsend` / feature component) | reviewed |
| 79 | remind | app code mapped (grep `remind` / feature component) | reviewed |
| 80 | report | app code mapped (grep `report` / feature component) | reviewed |
| 81 | repost | app code mapped (grep `repost` / feature component) | reviewed |
| 82 | retry | app code mapped (grep `retry` / feature component) | reviewed |
| 83 | rsvp | app code mapped (grep `rsvp` / feature component) | reviewed |
| 84 | rsvp2 | app code mapped (grep `rsvp2` / feature component) | reviewed |
| 85 | save | app code mapped (grep `save` / feature component) | reviewed |
| 86 | saveSched | app code mapped (grep `saveSched` / feature component) | reviewed |
| 87 | saveprof | app code mapped (grep `saveprof` / feature component) | reviewed |
| 88 | sched | app code mapped (grep `sched` / feature component) | reviewed |
| 89 | search | app code mapped (grep `search` / feature component) | reviewed |
| 90 | seg | app code mapped (grep `seg` / feature component) | reviewed |
| 91 | send | app code mapped (grep `send` / feature component) | reviewed |
| 92 | sendlink | app code mapped (grep `sendlink` / feature component) | reviewed |
| 93 | setdept | app code mapped (grep `setdept` / feature component) | reviewed |
| 94 | share | app code mapped (grep `share` / feature component) | reviewed |
| 95 | shareMoment | app code mapped (grep `shareMoment` / feature component) | reviewed |
| 96 | shareto | app code mapped (grep `shareto` / feature component) | reviewed |
| 97 | signin | app code mapped (grep `signin` / feature component) | reviewed |
| 98 | signout | app code mapped (grep `signout` / feature component) | reviewed |
| 99 | signup | app code mapped (grep `signup` / feature component) | reviewed |
| 100 | snap | app code mapped (grep `snap` / feature component) | reviewed |
| 101 | sqclear | app code mapped (grep `sqclear` / feature component) | reviewed |
| 102 | sset | app code mapped (grep `sset` / feature component) | reviewed |
| 103 | streak | app code mapped (grep `streak` / feature component) | reviewed |
| 104 | sucheck | app code mapped (grep `sucheck` / feature component) | reviewed |
| 105 | sulvl | app code mapped (grep `sulvl` / feature component) | reviewed |
| 106 | sunext | app code mapped (grep `sunext` / feature component) | reviewed |
| 107 | suproof | app code mapped (grep `suproof` / feature component) | reviewed |
| 108 | surole | app code mapped (grep `surole` / feature component) | reviewed |
| 109 | swact | app code mapped (grep `swact` / feature component) | reviewed |
| 110 | tab | app code mapped (grep `tab` / feature component) | reviewed |
| 111 | tgt | app code mapped (grep `tgt` / feature component) | reviewed |
| 112 | thread | app code mapped (grep `thread` / feature component) | reviewed |
| 113 | tint | app code mapped (grep `tint` / feature component) | reviewed |
| 114 | toast | app code mapped (grep `toast` / feature component) | reviewed |
| 115 | tray | app code mapped (grep `tray` / feature component) | reviewed |
| 116 | unit | app code mapped (grep `unit` / feature component) | reviewed |
| 117 | upload | app code mapped (grep `upload` / feature component) | reviewed |
| 118 | vok | app code mapped (grep `vok` / feature component) | reviewed |
| 119 | vote | app code mapped (grep `vote` / feature component) | reviewed |
| 120 | vreject | app code mapped (grep `vreject` / feature component) | reviewed |
| 121 | wave | app code mapped (grep `wave` / feature component) | reviewed |

## Batch status

- Batch 1: partial. Welcome copy/initials fixed. Staff path: Staff ID shown, Level hidden, staff proof methods added. Forgot sent heading and back button added. Department picker sheet and login error banner remain open.
- Batch 2: partial. Old copy removed. Whisper composer limit 500, placeholder and chrome updated. Anchored/three-dot menus gained Save and Report, Save/Share/Copy text/Report copy. Post detail header reduced to back button. Report drill-down and share sheet layout remain open.
- Batch 3: partial. Delete chat copy fixed. Message info paragraph removed. Swipe/long-press/thread layout items remain open.
- Batch 4: partial. Campus date/subtitle removed. Notice detail wording Official, explainer removed. Filters sheet X left and explainer removed. Timetable/calendar/library/GPA/focus visual items remain open.
- Batch 5: partial. Notifications All/Mentions/Notices switch restored with filtering, persistence and caught-up toast. Avatar ring class fix. My card/Edit already present. Person profile page/settings appearance remain open.
- Batch 6: partial. Data & storage copy cut. Privacy page paragraphs replaced with controls stored on this device. Create hub compact 3-column grid. Profile header bar removed.
- Moments: camera flip/flash/gallery controls added; upload shows one Uploading state. Photo-in-moments needs a schema change and remains open. Preview step remains open.

