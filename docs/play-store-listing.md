<!-- Store listing copy for Google Play.
     Last checked: 2 December 2026.

     The three fenced blocks below are the text that goes into Play Console. They
     are marked so tests/android-release.test.mjs can check them against Play's
     character limits (title 30, short description 80, full description 4000). -->

# GSU Connect — Play Store listing

**App:** GSU Connect (`com.gsuconnect.app`)
**Category:** Education
**Tags:** student community, campus, university
**Contact email:** support@gsuconnect.com
**Privacy policy:** https://gsuconnect.com/privacy
**Terms:** https://gsuconnect.com/terms
**Account deletion:** https://gsuconnect.com/delete-account

## App title (30 characters max)

<!-- play:title -->
```
GSU Connect: Campus Community
```

## Short description (80 characters max)

<!-- play:short -->
```
Chats, notices and study materials for Gombe State University students.
```

## Full description (4000 characters max)

<!-- play:full -->
```
GSU Connect is an independent, student-built app for Gombe State University
students.

It brings the parts of campus that usually live in five different group chats
into one place:

• Department and level chats, plus direct messages
• Notices for your school, faculty, department and level
• Gist, for the conversations that are not coursework
• Moments, to share what is happening around you
• A study repository for lecture notes, past questions and handouts
• A marketplace for textbooks, devices and services on campus
• A timetable and calendar, plus a GPA calculator that follows the GSU grading
  scale
• Verified profiles, so you know who you are talking to

Everything is built for a phone on a slow connection: the screens are light,
photos are shrunk before they upload, and the app keeps working when the network
drops for a moment.

WHO CAN JOIN
Current and former Gombe State University students and staff, 18 and over.
Accounts are reviewed before access, so the community stays the campus
community.

YOUR DATA
We do not sell data and there are no advertising trackers. You can download your
data or delete your account from inside the app at any time.

GSU Connect is student-built and independent. It has no official relationship
with, and is not endorsed by, Gombe State University.

Support: support@gsuconnect.com
Privacy: https://gsuconnect.com/privacy
Terms: https://gsuconnect.com/terms
```

## Graphics the listing needs

| Asset | Requirement | Where it comes from |
|---|---|---|
| App icon | 512 × 512 PNG, 32-bit, no alpha | `resources/` (Capacitor assets), export the 512 from the same source |
| Feature graphic | 1024 × 500 PNG or JPG, no transparency | make one from the brand green (`#047857`) and the wordmark |
| Phone screenshots | at least 2, 16:9 or 9:16, 320–3840 px | take fresh ones of Chats, Feed, Campus, Notices and Me signed in to a test account |
| Tablet screenshots | optional | skip until there is a tablet layout |

Screenshots must show the real app, with no device frame, no added text over the
screenshot and no other apps' UI. Take them at a normal phone size and use the
signed-in student view — not the admin panel.

## Release notes (the "What's new" field, 500 characters max)

```
First release. Chats, notices, Gist, Moments, study materials, the marketplace,
a timetable and a GPA calculator — in one app built for a phone on a slow
connection.
```

## Things Play asks for while you set this up

- **App access:** the app requires an account, so give the review team a working
  test account (Play Console → App content → App access). Without it the review
  is rejected as "cannot access".
- **Ads:** no ads.
- **In-app purchases:** none.
- **Content rating questionnaire:** user-generated content and chat; expect
  "Users can interact" and "Shares location" = no, plus a moderation answer
  saying reported content is reviewed and can be removed.
- **Target audience:** 18+ only. Do not opt into "Designed for Families".
- **Data safety:** copy from `files/play-data-safety.md` — every row there is
  written against what the app actually does.
- **News app:** no.
- **Government app:** no.
- **Corona / health:** no.
