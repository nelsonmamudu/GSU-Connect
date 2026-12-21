/**
 * Single place to edit every link, number, email and switch used by the landing page.
 * The PDF report (GSU-Connect-Upgrade-Report.pdf) explains each value.
 */
export const EMAILS = {
  support: 'support@gsuconnect.com',
  founder: 'founder@mail.gsuconnect.com',
  legal: 'legal@mail.gsuconnect.com',
  privacy: 'privacy@mail.gsuconnect.com',
  security: 'security@mail.gsuconnect.com',
} as const;

export const SITE = {
  name: 'GSU Connect',
  /** Where this landing page lives (used for the QR code on desktop). */
  landingUrl: 'https://gsuconnect.com/download',
  /**
   * The web app's front door. The proxy lets desktop UAs through on this
   * query, so "Open web app" and "Sign in" land straight in the app.
   * Only offered to desktop visitors: phones always get this page and reach
   * the app through the installed APK or the Home Screen app.
   */
  webAppUrl: 'https://gsuconnect.com/?app=web',
  /** Moving alias that always serves the newest signed APK. */
  apkUrl: 'https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/gsu-connect.apk',
  releasesApi: 'https://api.github.com/repos/nelsonmamudu/GSU-Connect/releases?per_page=10',
  releasesPage: 'https://github.com/nelsonmamudu/GSU-Connect/releases',
  /** Shown if GitHub can't be reached (rate limit, offline...). Update on each release. */
  fallback: { version: '1.0.17', sizeMb: 11, minAndroid: '7.0' },
  supportEmail: EMAILS.support,
  privacyUrl: 'https://gsuconnect.com/privacy',
  termsUrl: 'https://gsuconnect.com/terms',
  deleteUrl: 'https://gsuconnect.com/delete-account',
  github: 'https://github.com/nelsonmamudu/GSU-Connect',
} as const;

/**
 * Copyright year in the footer. A config constant (not `new Date()` in render)
 * so the prerendered HTML is stable: the same value ships in the server markup
 * and after hydration. Bump it when the year changes.
 */
export const COPYRIGHT_YEAR = 2026;

/**
 * While true, every sample image carries a small "Sample image #n" tag that
 * matches the numbering in the PDF report. Set to false before launch.
 */
export const SHOW_PLACEHOLDER_TAGS = false;

/**
 * Every sample image on the page, and what to replace it with.
 * The tags on the images and the "Image notes" panel both read from this list.
 * To swap one, overwrite the file in src/assets/ with a new one of the same name.
 */
export const PLACEHOLDERS: Array<{
  n: number;
  where: string;
  file: string;
  find: string;
  ratio: string;
  anchor: string;
}> = [
  {
    n: 1,
    where: 'Built on campus (large polaroid)',
    file: 'placeholder-community.jpg',
    find: 'A candid photo of 3 to 5 real GSU students laughing or chatting together, ideally with someone holding a phone. Natural light, not posed.',
    ratio: 'Portrait 4:5, at least 1000 × 1250 px',
    anchor: 'community',
  },
  {
    n: 2,
    where: 'Built on campus (small polaroid)',
    file: 'placeholder-students.jpg',
    find: 'One student smiling at the camera while using their phone, somewhere recognisable at GSU (steps, a corridor, under a tree).',
    ratio: 'Square 1:1, at least 900 × 900 px',
    anchor: 'community',
  },
  {
    n: 3,
    where: 'A day on campus, 13:30 (study library)',
    file: 'campus-papers.jpg',
    find: 'A real photo of past questions or lecture handouts on a desk in the GSU library or a lecture hall. Pen, calculator and a bit of mess make it feel true.',
    ratio: 'Landscape 16:9, at least 1600 × 900 px',
    anchor: 'features',
  },
  {
    n: 5,
    where: 'Final call to action (full-width backdrop)',
    file: 'sample-campus.jpg',
    find: 'A wide golden-hour shot of the GSU campus with students walking: a main walkway, faculty building or the gate. It sits behind a dark green tint.',
    ratio: 'Landscape 16:9, at least 2000 × 1125 px',
    anchor: 'join',
  },
];
