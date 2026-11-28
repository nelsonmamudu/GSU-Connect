# GSU Connect — Phase 1 Mobile UI Shell

Mobile-first academic and campus communication app shell for **Gombe State University (GSU)**, Tudun Wada Campus.

**Pilot Cohort:** Faculty of Science · Department of Computer Science (`300L`).

## Tech Stack
- **Next.js 15 (App Router)**
- **TypeScript**
- **Tailwind CSS**
- **Lucide Icons**

## Phase 1 Features Included
1. **Mobile-First App Shell & Desktop Preview Toolbar**
   - Designed for `390px–430px` primary mobile experience, centered cleanly on desktop with an optional **Phone Bezel Frame** toggle and **Focus Mode ("Class in session")** simulation.
   - 5-tab bottom navigation: **Home**, **Academics**, **Campus**, **Inbox**, **Me** (also accessible directly via `/`, `/academics`, `/campus`, `/inbox`, `/me`).
2. **Home Tab (GSU / Faculty of Science / Computer Science)**
   - Audience/scope filter chips (`All`, `Official`, `Comp Sci`, `300L`, `Clubs`) with live counts.
   - Pinned **Official Notice** memo cards with interactive **Acknowledge** button and cohort read-rate progress bar.
   - Student, Course Rep, and Lecturer feed cards with **Kudos** / **Helpful** reactions, expandable replies, and anonymized **Report** modal.
3. **Academics Hub**
   - Course switcher (`CSC 311`, `CSC 303`, `CSC 305`, `CSC 309`) with syllabus/CA progress bar and attendance badge.
   - Dedicated sub-tabs for **Updates**, **Materials** (offline save state), **Tasks** (interactive completion), and **Q&A**.
4. **Campus & Inbox**
   - Verified GSU spaces/clubs (`NACOS`, `GDG GSU`, `FASSA`, `SheCodes Savannah`) and campus events/SIWES briefings with Focus Mode distraction dimming.
   - Categorized **Inbox** (`Official`, `Course`, `Direct`, `Unread`) with unread indicators and quick read toggles.
5. **Me & Scoped Notice Composer**
   - Verified GSU Student Digital ID (`Faculty of Science · Computer Science · 300L`), Quiet Hours & Matric privacy toggles, and an interactive **Notice Composer** drawer/modal for scoped roles (`Course Rep`, `HOD`, `Management`).

## Local Development

```bash
npm install
npm run dev
```
