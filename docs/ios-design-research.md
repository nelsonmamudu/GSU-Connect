# iOS design research and implementation decisions

**Research pass: 10 December 2026.** This is a primary-source-first pattern review, not a claim of having run every current native app, account experiment or regional rollout. The Temp Final/Refined reference remains GSU Connect’s visual target; other apps inform individual interactions, not a collage of incompatible navigation systems.

## Apple: the governing rules

- **Materials:** Liquid Glass is a floating functional layer for navigation and controls, not the default background of feed posts, files or every content card. Regular glass prioritizes legibility; clear glass is for visually rich media contexts with appropriate contrast treatment. [3](https://developer.apple.com/design/human-interface-guidelines/materials)
- **Motion:** transitions should communicate context, follow gestures, be brief and cancellable, and not become an obligatory spectacle on frequent actions. Motion must be optional. [1](https://developer.apple.com/design/human-interface-guidelines/motion)
- **Physical/optical behavior:** Apple describes lensing, material adaptation and organically responsive touch behavior—not just a static white blur. The WWDC25 page/transcript was inspected; no frame-by-frame native-device measurement was performed. [2](https://developer.apple.com/videos/play/wwdc2025/219/)
- **Adoption:** native frameworks automatically provide many adaptations; custom UI needs explicit testing for accessibility preferences and scroll-edge legibility. [4](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)

**Our decisions:** retain solid content, a restrained green/gold wash, the existing glass navigation/sheets, interrupted gesture-aware push/pop behavior, ≥44 CSS-pixel touch targets, font scaling without layout scaling, and opaque/reduced-motion modes. Do not add a GPU-heavy refraction shader to the scrolling feed or claim that CSS blur is Apple’s native material renderer. This app is React/Vite in a web/native shell, not SwiftUI/UIKit.

## App-by-app pattern ledger

### WhatsApp

Meta’s design-team article explains native familiarity, careful preservation of muscle memory, a selective green palette, neutral content, darker dark mode, chat filters, a refreshed doodle and an expandable attachment tray on iOS. It includes iOS/Android comparison imagery. This is a dated 2024 source, not proof of the latest Liquid Glass rollout. [1](https://www.meta.com/design-at-meta/blog/whatsapp-user-interface-update/)

**Use here:** readable conversations; a quiet floating composer; filters reachable without shrinking controls; attachments disclosed in a tray. Preserve the current faint campus wallpaper until the thread pass makes a deliberate fidelity choice. Do not invent call features or copy permissions from a visual mockup.

### Facebook

Meta’s December 2025 announcement describes a less cluttered feed, standardized photo grids, double-tap photo likes, more accessible creation tools, and clearer replies/audience controls. It also explicitly calls some features tests. [1](https://about.fb.com/news/2025/12/making-it-easier-to-create-discover-and-share-content-on-facebook/)

**Use here:** continuous content-focused Pulse rows, visible audience decisions, coherent inline official/event content. Do not turn every post into floating glass. Preserve real moderation controls.

### X

X’s Help Center documents the iOS repost pop-up, quote flow and highlighted undo state. It distinguishes action semantics rather than prescribing our colors or motion. [1](https://help.x.com/en/using-x/how-to-repost)

**Use here:** concise post-action hierarchy, recognizable reply/repost/like/save/share semantics, reversible states and continuous feed density. Our Final prototype—not this help page—is evidence for the exact full-bleed row layout. Do not claim a particular latest X animation curve from written help.

### Instagram

Meta’s September 2025 mobile announcement describes Stories, media/DM proximity, swipe navigation and an India-only Reels-first experiment. It is not evidence that every iOS account has the same layout. [2](https://about.fb.com/news/2025/09/in-india-instagram-debuts-a-reels-first-experience-for-its-mobile-app/)

**Use here:** media-first Moments, fast share-to-chat, clear viewer exit and continuity back to the feed. Do not replace the campus app’s four task-based roots with a Reels-first layout, and do not add swipe gestures that conflict with edge-back.

### Snapchat

Snap’s September 2024 newsroom article documents its *test* of a camera/chat/watch organization and friend Stories near conversations. The source is historical, not a current-navigation guarantee. [1](https://newsroom.snap.com/sps-2024-simple-snapchat)

**Use here:** immersive Moment capture/viewing, clear progress and dismissal, permission-aware camera entry. Do not copy the historical three-tab experiment or replace functional native upload/camera handling with the reference’s fake preview.

### YouTube

The official October 2024 article describes a resizable/movable mobile miniplayer, finer playback controls, landscape readability and user-controlled sleep timing. These are dated, cross-platform product examples, not a current iOS Liquid Glass specification. [1](https://blog.youtube/news-and-events/youtube-features-and-updates-2024/)

**Use here:** clear play/pause/close, predictable media state, accessible scrubbing and interruption handling in the media pass. Avoid adding autoplay, distracting mini-players or needless player controls to a campus feed just because a video platform has them.

### Telegram

Telegram’s October 2025 official post explicitly describes Liquid Glass for the iOS navigation bar, keyboard and sticker panel, including transparency/refraction. [1](https://telegram.org/blog/comments-in-video-chats-threads-for-bots)

**Use here:** restrained floating chat chrome, grouped actions and continuity between list/thread/info. Do not copy bots, gifts, premium features or unlimited animation into scope. Keep device/performance fallbacks.

### iMessage / Apple Messages

Apple documents double-tap/touch-and-hold Tapbacks, message-attached reactions, a stacked reaction summary and editing/removing only one’s own reactions. The full support page was read. [1](https://support.apple.com/guide/iphone/react-with-tapbacks-iph018d3c336/ios)

**Use here:** reactions remain attached to their message; a contextual menu acts on the selected message, not a detached toolbar under every bubble. Keep visible/keyboard alternatives to hidden gestures and preserve server authorization.

### Threads

The official @threads February 2025 announcement describes creating, sharing and pinning custom feeds and switching between feeds. The search extract was available; direct fetch returned HTTP 403. No exact current native animation or layout is claimed. [2](https://www.threads.com/@threads/post/DFqTvn-xso7?hl=en)

**Use here:** clear selected feed scope, quiet post rows, consistent conversation hierarchy and preserved position on return. Do not implement custom algorithmic feeds or copy an unverified account-specific dropdown.

### TikTok

TikTok’s official support search extract documents feed navigation aids with VoiceOver, captions, text size, standard video playback and motion-related controls. Direct retrieval of the watching-accessibility page returned HTTP 500. Another official accessibility page describes reduced motion, contrast and thumbnail preferences. [1](https://support.tiktok.com/en/using-tiktok/exploring-videos/accessibility-for-watching-videos) [3](https://www.tiktok.com/accessibility/en)

**Use here:** media viewers need explicit playback/exit controls and accessible alternatives to swiping. Keep reduced motion and data-saving preferences meaningful. Do not force full-screen infinite video into ordinary Pulse posts.

### LinkedIn

LinkedIn’s official mobile-navigation search extract describes search, profile/settings access, messaging and bottom task tabs; its screen-reader help documents named controls and back/dismiss navigation. Direct retrieval of the mobile-navigation article returned HTTP 403. These sources do not establish a current Liquid Glass rollout. [1](https://www.linkedin.com/help/linkedin/answer/a528037/navigate-the-linkedin-mobile-app?lang=en) [2](https://www.linkedin.com/help/linkedin/answer/a1439802)

**Use here:** strong identity/role hierarchy for staff, students and official notices; reliable directory → profile → message journeys; explicit accessible control names. Do not make a full LinkedIn-style employment network or alter campus access rules.

## Synthesis for GSU Connect

1. **One shell:** Apple/Final material and motion system; stable Pulse / Chats / Campus / Explore roots.
2. **Different content, shared grammar:** social feed density; readable WhatsApp/iMessage-like chat; restrained official campus typography; immersive media covers.
3. **No imitation theater:** no fake biometric controls, read receipts, location validation, security toggles or success toasts replacing backend operations.
4. **Preserve behavior before copying shape:** drafts, focus return, back stack, safe-area/keyboard handling, errors/retry, role restrictions and reduced-motion paths are acceptance criteria.
5. **Evidence over “latest” assertions:** version/region experiments and historical sources are labeled. Exact iOS build-by-build parity needs native-device recordings; it was not established by this web research.

## Current implementation pass

Implemented continuous signed Pulse rows with inset official/event inserts; one-row keyboard-accessible Chats filters; and progressive disclosure of Library scope/sort controls. Research informs these decisions, while the Temp prototype supplies the visual baseline. Navigation, media, message context menus and the rest of the scenario matrix remain follow-up passes, tracked in `prototype-fidelity-plan.md` and `prototype-screen-coverage.csv`.
