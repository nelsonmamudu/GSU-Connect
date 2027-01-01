/**
 * Local Supabase double for the screenshot tour.
 *
 * The sandbox cannot reach the real Supabase project, so this server answers
 * the same REST / Auth / Storage routes the browser SDK calls, with realistic
 * fixture data. It is only ever run on this machine, by
 * scripts/capture-app-tour.mjs; nothing in it ships with the app.
 *
 *   node qa-harness/mock-supabase.mjs          # :54321
 *   MOCK_PORT=54322 node qa-harness/mock-supabase.mjs
 *   GSU_FIXTURE_NOW=2026-12-28T12:10:05.704Z … # freeze every fixture timestamp
 *                                              #   (what the comparison kit runs
 *                                              #    Home rows against)
 */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.MOCK_PORT || 54321);
/** Whose session the app should boot with. Set by the capture script. */
let persona = process.env.MOCK_PERSONA || 'student';

/* Chapter 05 comments fixture gate (rows 115–121). Declared here so the
   confessions/replies fixtures below can read it at module load. */
const CH05_FIXTURE = process.env.MOCK_CH05_FIXTURE === '1';

/**
 * Fault-injection switches (QA only). All off by default:
 *   MOCK_EMPTY=1          — a student with zero chats/messages (first-open states).
 *   MOCK_SLOW_CHATS_MS=N  — delay GET /rest/v1/chats by N ms (loading skeleton).
 *   MOCK_FAIL_CHATS=1     — GET /rest/v1/chats fails with 500 (error + retry).
 */
const EMPTY_ACCOUNT = process.env.MOCK_EMPTY === '1';
const SLOW_CHATS_MS = Math.max(0, Number(process.env.MOCK_SLOW_CHATS_MS || 0));
const FAIL_CHATS = process.env.MOCK_FAIL_CHATS === '1';

/*
 * GSU_FIXTURE_NOW=<ISO> — freeze every fixture timestamp to one instant.
 *
 * Without it the fixture row is `Date.now()` at module load, so the plate a
 * comparison sheet carries is a photograph of whenever the double last booted:
 * restart it a day later and Home's Today card moves from "TUE 29 DEC" to
 * "WED 30 DEC", "Up next · tomorrow" becomes "Today", and 1.79 million pixels
 * of the chapter-04 sheets change with it. The comparison kit pins this to the
 * anchor the Book's Home rows were built on (2026-12-28T12:10:05.704Z) and
 * installs the same clock in the page, which is what makes a re-capture a
 * re-capture rather than a new reading. Nothing else sets it, so tests and
 * manual runs keep the live clock.
 */
const FIXTURE_NOW = process.env.GSU_FIXTURE_NOW
  ? Date.parse(process.env.GSU_FIXTURE_NOW)
  : Date.now();
if (Number.isNaN(FIXTURE_NOW)) throw new Error(`GSU_FIXTURE_NOW is not an ISO instant: ${process.env.GSU_FIXTURE_NOW}`);

const iso = (minutesAgo) => new Date(FIXTURE_NOW - minutesAgo * 60_000).toISOString();
const day = (daysAhead) => new Date(FIXTURE_NOW + daysAhead * 86_400_000).toISOString();
const dateOnly = (daysAhead) =>
  new Date(FIXTURE_NOW + daysAhead * 86_400_000).toISOString().slice(0, 10);

const departments = [
  { id: 'cs', name: 'Computer Science', faculty: 'Science', duration_years: 4 },
  { id: 'env-mgt', name: 'Environmental Management', faculty: 'Science', duration_years: 4 },
  { id: 'bio', name: 'Biology', faculty: 'Science', duration_years: 4 },
  { id: 'law', name: 'Law', faculty: 'Arts and Social Sciences', duration_years: 5 },
  { id: 'masscom', name: 'Mass Communication', faculty: 'Arts and Social Sciences', duration_years: 4 },
  { id: 'acc', name: 'Accounting', faculty: 'Management Sciences', duration_years: 4 },
  { id: 'med', name: 'Medicine and Surgery', faculty: 'Clinical Sciences', duration_years: 6 },
];

/* ------------------------------------------------------------------ *
 * People
 * ------------------------------------------------------------------ */

function profile(over = {}) {
  return {
    id: 'u-me',
    full_name: 'Amina Bello Musa',
    status: 'approved',
    role: 'student',
    email: 'amina.musa@gsu.edu.ng',
    phone: null,
    matric_no: 'UG25/QAT/9101',
    staff_id: null,
    faculty: 'Science',
    department: 'Environmental Management',
    level: '200',
    grad_year: null,
    photo_url: null,
    avatar_id: null,
    id_card_path: null,
    rejection_reason: null,
    last_seen: iso(0),
    created_at: iso(60 * 24 * 40),
    updated_at: iso(5),
    study_courses: ['ENV 201', 'ENV 203', 'CSC 205', '__spot__:Library, 2nd floor'],
    study_bio: 'Looking for a CSC 205 study partner. Evenings at the library.',
    blocked_users: [],
    is_alumni: false,
    is_exempt: false,
    ...over,
  };
}

const people = [
  profile({ photo_url: '/launch/people-1.jpg', full_name: 'Amina Bello', department: 'Computer Science', level: '200' }),
  profile({ id: 'u-ibrahim', photo_url: '/launch/people-2.jpg', full_name: 'Ibrahim Sani', matric_no: 'UG25/SCI/2210', department: 'Computer Science', level: '200', role: 'class_rep', study_courses: ['CSC 201', 'CSC 205', '__spot__:LT2 reading room'], last_seen: iso(3), email: 'ibrahim.sani@gsu.edu.ng' }),
  profile({ id: 'u-fatima', photo_url: '/launch/people-3.jpg', full_name: 'Fatima Abdullahi', matric_no: 'UG24/LAW/1188', department: 'Law', level: '300', faculty: 'Arts and Social Sciences', last_seen: iso(18), email: 'fatima.a@gsu.edu.ng', study_courses: ['LAW 301', 'LAW 305'], study_bio: 'Moot court practice group, Tuesday evenings.' }),
  profile({ id: 'u-yusuf', photo_url: '/launch/people-4.jpg', full_name: 'Yusuf Adamu', matric_no: 'UG23/ENV/0814', department: 'Environmental Management', level: '400', role: 'student', last_seen: iso(120), study_courses: ['ENV 401', 'ENV 403'] }),
  profile({ id: 'u-halima', photo_url: '/launch/people-5.jpg', full_name: 'Halima Garba', matric_no: 'UG25/MCM/3301', department: 'Mass Communication', level: '100', faculty: 'Arts and Social Sciences', last_seen: iso(40), study_courses: ['GST 201', 'MAC 104'] }),
  profile({ id: 'u-okafor', photo_url: '/launch/people-6.jpg', full_name: 'Dr. Emeka Okafor', matric_no: null, staff_id: 'GSU/STF/1042', department: 'Computer Science', level: 'Staff', role: 'lecturer', study_courses: [], study_bio: 'CSC 205 and CSC 305 lecturer.', last_seen: iso(9), email: 'e.okafor@gsu.edu.ng' }),
  profile({ id: 'u-mshelia', photo_url: '/launch/people-7.jpg', full_name: 'Dr. Grace Mshelia', matric_no: null, staff_id: 'GSU/STF/1150', department: 'Environmental Management', level: 'Staff', role: 'dept_admin', study_courses: [], last_seen: iso(75), email: 'g.mshelia@gsu.edu.ng' }),
  profile({ id: 'u-registry', full_name: 'Registry Office', matric_no: null, staff_id: 'GSU/STF/0001', department: 'Academic Registry', level: 'Staff', role: 'faculty_admin', study_courses: [] }),
  profile({ id: 'u-sadiq', photo_url: '/launch/people-8.jpg', full_name: 'Sadiq Muhammad', matric_no: 'UG25/QAT/9102', department: 'Environmental Management', level: '200', status: 'pending', role: 'student', email: 'sadiq.m@gsu.edu.ng' }),
  profile({ id: 'u-zainab', photo_url: '/launch/people-9.jpg', full_name: 'Zainab Idris', matric_no: 'UG25/MED/4420', department: 'Medicine and Surgery', level: '100', status: 'pending', role: 'student', faculty: 'Clinical Sciences' }),
];

const meFor = () => {
  if (persona === 'founder' || persona === 'admin' || persona === 'reviewer') {
    return profile({ id: 'u-me', full_name: 'Amina Bello Musa', role: 'founder', department: 'Environmental Management', level: '200' });
  }
  if (persona === 'lecturer') {
    return profile({ id: 'u-me', full_name: 'Dr. Emeka Okafor', role: 'lecturer', dbRole: 'lecturer', staff_id: 'GSU/STF/1042', matric_no: null, level: 'Staff', department: 'Computer Science', accountType: 'staff' });
  }
  if (persona === 'pending') return profile({ status: 'pending' });
  if (persona === 'suspended') return profile({ status: 'suspended', rejection_reason: 'Repeated spam reports from multiple students.' });
  if (persona === 'recovery') return profile({});
  if (persona === 'rejected') return profile({ status: 'rejected', rejection_reason: 'The uploaded document does not show a matric number that matches the one entered. Please upload a clearer ID card or admission letter.' });
  return { ...people[0] };
};

/* ------------------------------------------------------------------ *
 * Workspace fixtures
 * ------------------------------------------------------------------ */

const chats = [
  { id: '00000000-0000-4000-8000-0000000000c1', name: '200L Environmental Management', department: 'Environmental Management', level: '200', group_type: 'class', is_group: true, last_message: 'Ibrahim: The lab report template is in the materials tab.', last_message_at: iso(6), created_by: 'u-ibrahim', created_at: iso(60 * 24 * 30) },
  { id: '00000000-0000-4000-8000-0000000000c2', name: 'Science Faculty', department: 'Science', group_type: 'faculty', is_group: true, last_message: 'Dr. Okafor: CSC 205 moves to Lecture Hall B from Monday.', last_message_at: iso(42), created_by: 'u-okafor', created_at: iso(60 * 24 * 90) },
  { id: '00000000-0000-4000-8000-0000000000c3', name: null, group_type: 'dm', is_group: false, last_message: 'See you at the library at 6.', last_message_at: iso(12), created_at: iso(60 * 24 * 10) },
  { id: '00000000-0000-4000-8000-0000000000c4', name: null, group_type: 'dm', is_group: false, last_message: 'Thanks! I will send the notes tonight.', last_message_at: iso(150), created_at: iso(60 * 24 * 4) },
  { id: '00000000-0000-4000-8000-0000000000c5', name: 'CSC 205 Study Group', group_type: 'custom', is_group: true, last_message: 'Halima: Who has the past questions?', last_message_at: iso(60 * 5), created_by: 'u-me', created_at: iso(60 * 24 * 7) },
];

const chatMembers = [
  { user_id: 'u-me', chat_id: '00000000-0000-4000-8000-0000000000c1', is_pinned: true, unread_count: 3, joined_at: iso(60 * 24 * 30) },
  { user_id: 'u-me', chat_id: '00000000-0000-4000-8000-0000000000c2', is_pinned: false, unread_count: 1, joined_at: iso(60 * 24 * 90) },
  { user_id: 'u-me', chat_id: '00000000-0000-4000-8000-0000000000c3', is_pinned: false, unread_count: 2, joined_at: iso(60 * 24 * 10) },
  { user_id: 'u-me', chat_id: '00000000-0000-4000-8000-0000000000c4', is_pinned: false, unread_count: 0, joined_at: iso(60 * 24 * 4) },
  { user_id: 'u-me', chat_id: '00000000-0000-4000-8000-0000000000c5', is_pinned: false, unread_count: 0, joined_at: iso(60 * 24 * 7) },
  { user_id: 'u-ibrahim', chat_id: '00000000-0000-4000-8000-0000000000c1', joined_at: iso(60 * 24 * 30) },
  { user_id: 'u-yusuf', chat_id: '00000000-0000-4000-8000-0000000000c1', joined_at: iso(60 * 24 * 30) },
  { user_id: 'u-ibrahim', chat_id: '00000000-0000-4000-8000-0000000000c3', joined_at: iso(60 * 24 * 10) },
  { user_id: 'u-fatima', chat_id: '00000000-0000-4000-8000-0000000000c4', joined_at: iso(60 * 24 * 4) },
  { user_id: 'u-ibrahim', chat_id: '00000000-0000-4000-8000-0000000000c5', joined_at: iso(60 * 24 * 7) },
  { user_id: 'u-halima', chat_id: '00000000-0000-4000-8000-0000000000c5', joined_at: iso(60 * 24 * 7) },
  { user_id: 'u-okafor', chat_id: '00000000-0000-4000-8000-0000000000c2', joined_at: iso(60 * 24 * 90) },
  { user_id: 'u-mshelia', chat_id: '00000000-0000-4000-8000-0000000000c2', joined_at: iso(60 * 24 * 90) },
];

const messages = [
  { id: 'm1', chat_id: '00000000-0000-4000-8000-0000000000c1', sender_id: 'u-ibrahim', content: 'Good morning everyone. Has the lab report template been posted?', created_at: iso(400) },
  { id: 'm2', chat_id: '00000000-0000-4000-8000-0000000000c1', sender_id: 'u-yusuf', content: 'Yes, Dr. Mshelia put it on the notice board yesterday.', created_at: iso(380), reactions: { 'u-ibrahim': '👍', 'u-yusuf': '😂' } },
  { id: 'm3', chat_id: '00000000-0000-4000-8000-0000000000c1', sender_id: 'u-me', sender_name: 'Amina Bello Musa', content: 'Confirmed. I already downloaded it — soil sampling data goes on page 4.', created_at: iso(300) },
  { id: 'm4', chat_id: '00000000-0000-4000-8000-0000000000c1', sender_id: 'u-ibrahim', content: 'The lab report template is in the materials tab.', created_at: iso(6) },
  { id: 'm5', chat_id: '00000000-0000-4000-8000-0000000000c2', sender_id: 'u-okafor', content: 'CSC 205 moves to Lecture Hall B from Monday. The 8am slot is unchanged.', created_at: iso(42) },
  { id: 'm6', chat_id: '00000000-0000-4000-8000-0000000000c3', sender_id: 'u-ibrahim', content: 'Are you coming to the library tonight?', created_at: iso(20) },
  { id: 'm7', chat_id: '00000000-0000-4000-8000-0000000000c3', sender_id: 'u-me', sender_name: 'Amina Bello Musa', content: 'Yes, around 6. I will bring the CSC 205 past questions.', created_at: iso(16) },
  { id: 'm8', chat_id: '00000000-0000-4000-8000-0000000000c3', sender_id: 'u-ibrahim', content: 'See you at the library at 6.', created_at: iso(12) },
  { id: 'm9', chat_id: '00000000-0000-4000-8000-0000000000c4', sender_id: 'u-fatima', content: 'Do you have the environmental law notes from last week?', created_at: iso(170) },
  { id: 'm10', chat_id: '00000000-0000-4000-8000-0000000000c4', sender_id: 'u-me', sender_name: 'Amina Bello Musa', content: 'Sending them now.', created_at: iso(155) },
  { id: 'm11', chat_id: '00000000-0000-4000-8000-0000000000c4', sender_id: 'u-fatima', content: 'Thanks! I will send the notes tonight.', created_at: iso(150) },
  { id: 'm12', chat_id: '00000000-0000-4000-8000-0000000000c5', sender_id: 'u-halima', content: 'Who has the past questions?', created_at: iso(60 * 5) },
];

const announcements = [
  { id: '00000000-0000-4000-8000-0000000000a1', title: 'CSC 205 moves to Lecture Hall B for the rest of the semester', body: 'Starting Monday, all CSC 205 lectures hold in Lecture Hall B, Block C. The 8am slot is unchanged. Bring your course outline to the first session.', scope: 'Science', scope_tier: 'faculty', target_faculty: 'Science', author_id: 'u-okafor', author_name: 'Dr. Emeka Okafor', author_role: 'lecturer', created_at: iso(42), expires_at: day(14), approval_status: 'approved' },
  { id: '00000000-0000-4000-8000-0000000000a2', title: '200L Environmental Management: lab report deadline', body: 'Hard copies of the soil sampling report are due at the department office on Friday by 4pm. Late submissions lose 10 marks.', scope: '200 Level', scope_tier: 'level', target_level: '200', target_department: 'Environmental Management', author_id: 'u-mshelia', author_name: 'Dr. Grace Mshelia', author_role: 'dept_admin', created_at: iso(180), expires_at: day(3), approval_status: 'approved' },
  { id: '00000000-0000-4000-8000-0000000000a3', title: 'Second semester course registration closes Friday', body: 'The portal closes at 11:59pm. Students with outstanding fees should see the bursary before registering.', scope: 'All GSU', scope_tier: 'global', author_id: 'u-registry', author_name: 'Registry Office', author_role: 'faculty_admin', created_at: iso(400), expires_at: day(5), approval_status: 'approved' },
  { id: '00000000-0000-4000-8000-0000000000a4', title: 'Departmental seminar: wetlands and urban drainage', body: 'Guest speaker from the State Ministry of Environment. Attendance counts toward your seminar score.', scope: 'Environmental Management', scope_tier: 'department', target_department: 'Environmental Management', author_id: 'u-mshelia', author_name: 'Dept. of Environmental Management', author_role: 'dept_admin', created_at: iso(1500), expires_at: day(9), approval_status: 'approved' },
  { id: '00000000-0000-4000-8000-0000000000a5', title: 'Library extends opening hours during exams', body: 'The main library now opens 7am to 11pm from Monday to Saturday. Bring your student ID.', scope: 'All GSU', scope_tier: 'global', author_id: 'u-registry', author_name: 'Registry Office', author_role: 'faculty_admin', created_at: iso(2600), expires_at: day(21), approval_status: 'approved' },
];

const events = [
  { id: 'e1', title: 'CSC 205 Lecture', description: 'Lecture Hall B, Block C', department: 'Computer Science', venue: 'Lecture Hall B', start_time: `${dateOnly(1)}T08:00:00`, end_time: `${dateOnly(1)}T10:00:00`, created_by: 'u-okafor' },
  { id: 'e2', title: 'ENV 201 Practical', description: 'Soil sampling field work', department: 'Environmental Management', venue: 'Block D Lab', start_time: `${dateOnly(2)}T10:00:00`, end_time: `${dateOnly(2)}T12:00:00`, created_by: 'u-mshelia' },
  { id: 'e3', title: 'ENV 203 Seminar', description: 'Wetlands and urban drainage', department: 'Environmental Management', venue: 'Main Auditorium', start_time: `${dateOnly(4)}T14:00:00`, end_time: `${dateOnly(4)}T16:00:00`, created_by: 'u-mshelia' },
  { id: 'e4', title: 'CSC 201 Test', description: 'Mid-semester test', department: 'Computer Science', venue: 'Exam Hall 1', start_time: `${dateOnly(6)}T09:00:00`, end_time: `${dateOnly(6)}T11:00:00`, created_by: 'u-okafor' },
];

const resEnvelope = (title, category, fileSizeBytes) =>
  `__GSU_META__:${JSON.stringify({ __gsu: 1, title, category, faculty: 'Science', fileSizeBytes })}`;

const resources = [
  { id: 'r1', uploaded_by: 'u-okafor', title: resEnvelope('CSC 205 Data Structures — past questions 2019–2024', 'Past Questions', 2516582), department: 'Computer Science', level: '200', course_code: 'CSC 205', downloads: 342, file_url: 'https://example.invalid/csc205-past-questions.pdf', created_at: iso(60 * 24 * 12), approval_status: 'approved' },
  { id: 'r2', uploaded_by: 'u-ibrahim', title: resEnvelope('ENV 201 Soil Sampling Lab Report Template', 'Handouts', 1258291), department: 'Environmental Management', level: '200', course_code: 'ENV 201', downloads: 128, file_url: 'https://example.invalid/env201-template.docx', created_at: iso(60 * 24 * 3), approval_status: 'approved' },
  { id: 'r3', uploaded_by: 'u-yusuf', title: resEnvelope('ENV 203 Lecture Notes — Wetlands', 'Lecture Notes', 983040), department: 'Environmental Management', level: '200', course_code: 'ENV 203', downloads: 96, file_url: 'https://example.invalid/env203-wetlands.pdf', created_at: iso(60 * 24 * 20), approval_status: 'approved' },
  { id: 'r4', uploaded_by: 'u-halima', title: resEnvelope('GST 201 Communication Skills past questions', 'Past Questions', 1887436), department: 'General Studies', level: '100', course_code: 'GST 201', downloads: 211, file_url: 'https://example.invalid/gst201.pdf', created_at: iso(60 * 24 * 30), approval_status: 'approved' },
];

/* `updatedAt` is part of the fixture, not of the request: the post body renders
   an "Edited" marker from it, so it has to freeze with everything else. */
const envelope = (category, text) =>
  `__GSU_META__:${JSON.stringify({ __gsu: 1, category, text, updatedAt: new Date(FIXTURE_NOW).toISOString() })}`;

// Matches migration 20261244: named Pulse posts keep expires_at NULL and carry
// author_department; whispers are anonymous and expire after 7 days.
const confessions = [
  // p1 carries a photo on purpose: it is the fixture for the double-tap-to-like
  // gesture, which only exists on posts that have media to tap.
  { id: 'p1', content: envelope('Lecture Hall', 'CSC 205 past questions (2019–2024) are compiled in one PDF in the repository under Past Questions.'), status: 'approved', post_as: 'named', author_id: 'u-ibrahim', author_name: 'Ibrahim Sani', author_department: 'Computer Science', created_at: iso(35), expires_at: null, media_url: '/post-photo-campus.jpg', media_type: 'image' },
  { id: 'p2', content: envelope('Campus Gist', 'Where should we hold Friday revision for ENV 201?'), status: 'approved', post_as: 'named', author_id: 'u-yusuf', author_name: 'Yusuf Adamu', author_department: 'Environmental Management', created_at: iso(70), expires_at: null, media_url: null, media_type: null,
    poll_question: 'Friday revision venue for ENV 201?', poll_options: ['Main Library, 2nd floor', 'LT2 reading room', 'Online voice call'], poll_ends_at: day(2) },
  { id: 'p3', content: envelope('Shoutout', 'Big thank you to Dr. Mshelia for staying back after practicals to walk us through soil sampling!'), status: 'approved', post_as: 'named', author_id: 'u-me', author_name: 'Amina Bello Musa', author_department: 'Environmental Management', created_at: iso(140), expires_at: null, media_url: null, media_type: null },
  { id: '44444444-4444-4444-8444-444444444444', content: envelope('Lecture Hall', 'Lab report template is up in Materials. Deadline is Friday 4pm — please do not leave it for Thursday night.'), status: 'approved', post_as: 'named', author_id: 'u-ibrahim', author_name: 'Ibrahim Sani', author_department: 'Computer Science', created_at: iso(220), expires_at: null, media_url: null, media_type: null },
  { id: 'w1', content: envelope('Confession', 'The canteen jollof has changed hands. Verdict: better rice, worse stew.'), status: 'approved', post_as: 'anonymous', author_id: 'u-halima', author_name: null, author_department: null, created_at: iso(25), expires_at: day(7) },
  { id: 'w2', content: envelope('Lecture Hall', 'LT2 air conditioning is finally working. Miracles do happen.'), status: 'approved', post_as: 'anonymous', author_id: 'u-ibrahim', author_name: null, author_department: null, created_at: iso(90), expires_at: day(7) },
  /* Rows 92/93/94. A reshare is a confession that carries another one — the shape
     migration 20261344 describes. Yusuf's has no words of his own (a plain reshare, whose
     carries a line of its own so that until rows 93 and 94 draw the reshaped card it still
     reads as an ordinary post rather than a blank one. Neither is the signed-in student's,
     so row 92's sheet opens on Reshare; the capture reaches "Undo reshare" by resharing in
     front of the camera and then undoing it. */
  { id: 'rs1', content: envelope('Lecture Hall', 'Worth reading before the exam, the 2019 paper is in here too.'), status: 'approved', post_as: 'named', author_id: 'u-yusuf', author_name: 'Yusuf Adamu', author_department: 'Environmental Management', created_at: iso(48), expires_at: null, media_url: null, media_type: null, parent_confession_id: 'p1' },
  { id: 'rs2', content: envelope('Lecture Hall', 'Third years, do this before you sit the exam.'), status: 'approved', post_as: 'named', author_id: 'u-halima', author_name: 'Halima Garba', author_department: 'Mass Communication', created_at: iso(31), expires_at: null, media_url: null, media_type: null, parent_confession_id: 'p1' },

  /* Row 94's other half: a reshare whose original is no longer in the table at all. The
     card has to say so, and keep the words the student wrote over it. */
  { id: 'rs3', content: envelope('Lecture Hall', 'Read this before the exam. The original is gone now, and these words are still mine.'), status: 'approved', post_as: 'named', author_id: 'u-blessing', author_name: 'Blessing Okafor', author_department: 'Computer Science', created_at: iso(22), expires_at: null, media_url: null, media_type: null, parent_confession_id: 'p-deleted' },

  /* Row 86's card: Halima's three convocation photos. The frame's own caption, drawn under
     the strip rather than above it — the app puts the words first on every card, and this
     row does not reorder the feed to match one panel. */
  { id: 'g1', content: envelope('Campus Gist', 'Convocation rehearsal, three angles.'), status: 'approved', post_as: 'named', author_id: 'u-halima', author_name: 'Halima Garba', author_department: 'Mass Communication', created_at: iso(19), expires_at: null, media_url: null, media_type: null, parent_confession_id: null },
  { id: 'g2', content: envelope('Campus Gist', 'One photo stays the ordinary card, with no chip and no dots.'), status: 'approved', post_as: 'named', author_id: 'u-ibrahim', author_name: 'Ibrahim Sani', author_department: 'Computer Science', created_at: iso(9), expires_at: null, media_url: null, media_type: null, parent_confession_id: null },
  /* Row 87's card: a video post. Nothing about it plays by itself until the student asks. */
  { id: 'v1', content: envelope('Campus Gist', 'LT2 taps are fixed. Proof, twenty minutes after the plumber left.'), status: 'approved', post_as: 'named', author_id: 'u-fatima', author_name: 'Fatima Bello', author_department: 'Mass Communication', created_at: iso(14), expires_at: null, media_url: null, media_type: null, parent_confession_id: null },

  /* Row 88 (The Door Book, design p.88) — the two looks a post made in Create can carry.
     Both voice notes play `/qa-placeholder-voice.webm`: a recorded speech-shaped tone, no
     voice and no content — a placeholder, not a student's recording. `vc1` is signed, so it
     carries no tag; `vc2` is anonymous, and it is the only card allowed to show 'Voice masked'.
     `tc1` is the panel's own words on the violet card, `tc2`/`tc3` prove the colour is the
     post's and not one hard-coded look. All five sit at the BOTTOM of the feed (iso(400)+) on
     purpose: rows 78/82/83/86/87/92-94 reach their card with .first()/.nth(), and a new card
     above them would move those captures off their subject. */
  { id: 'vc1', content: envelope('Campus Gist', 'Recording this instead of typing it, because I will forget the room.'), status: 'approved', post_as: 'named', author_id: 'u-halima', author_name: 'Halima Garba', author_department: 'Mass Communication', created_at: iso(410), expires_at: null, media_url: '/qa-placeholder-voice.webm', media_type: 'voice', parent_confession_id: null },

  { id: 'tc1', content: envelope('Campus Gist', 'If you can read this, you\u2019re still ahead of your assignments.'), status: 'approved', post_as: 'named', author_id: 'u-yusuf', author_name: 'Yusuf Adamu', author_department: 'Environmental Management', created_at: iso(420), expires_at: null, media_url: null, media_type: null, parent_confession_id: null, text_style: 'violet' },
  { id: 'tc2', content: envelope('Lecture Hall', 'STM 201 moves to LT4 from Monday. Bring the new timetable.'), status: 'approved', post_as: 'named', author_id: 'u-ibrahim', author_name: 'Ibrahim Sani', author_department: 'Computer Science', created_at: iso(430), expires_at: null, media_url: null, media_type: null, parent_confession_id: null, text_style: 'green' },
  { id: 'tc3', content: envelope('Campus Gist', 'Nobody told the security post that convocation was moved.'), status: 'approved', post_as: 'named', author_id: 'u-blessing', author_name: 'Blessing Okafor', author_department: 'Computer Science', created_at: iso(440), expires_at: null, media_url: null, media_type: null, parent_confession_id: null, text_style: 'ink' },
  /* LAST on purpose. `enforceAnonSpacing` (src/lib/feedSpacing.ts, the For You rule from
     `home-foryou`) defers an anonymous post to a window with no other one in it and DROPS it
     when the list runs out first — with w1 and w2 already in the feed, a new whisper placed
     before four more cards never renders. `vc2` is the oldest card in the fixture set, so the
     five signed cards behind it open the legal slot and the 'Voice masked' tag can be drawn. */
  { id: 'vc2', content: envelope('Confession', 'The person who takes the umbrella caps out of LT2, we know it is you.'), status: 'approved', post_as: 'anonymous', author_id: 'u-blessing', author_name: null, author_department: null, created_at: iso(450), expires_at: day(6), media_url: '/qa-placeholder-voice.webm', media_type: 'voice', parent_confession_id: null },
];
if (CH05_FIXTURE) {
  confessions.push(
    { id: '11111111-1111-4111-8111-1111111111c1', content: envelope('Campus Gist', 'Convocation rehearsal was chaotic but I’m so proud of this class. 🎓✨ #GSU2025'), status: 'approved', post_as: 'named', author_id: 'u-me', author_name: 'Amina Bello Musa', author_department: 'Mass Communication', created_at: iso(38), expires_at: null, media_url: '/post-photo-campus.jpg', media_type: 'image' },
    { id: '11111111-1111-4111-8111-1111111111c2', content: envelope('Campus Gist', 'Anyone heading to the convocation rehearsal from Hostel A?'), status: 'approved', post_as: 'named', author_id: 'u-me', author_name: 'Amina Bello Musa', author_department: 'Mass Communication', created_at: iso(9), expires_at: null, media_url: null, media_type: null },
  );
}

/* Row 86 (The Door Book, design p.86) — a post with several photos. `confession_media`
   (migration 20261345) is one row per attachment in order, so a card with three photos has
   three objects; `g1` deliberately carries NO media_url, because the strip is the list of
   attachments and not the post's single picture — the two must not be confused for each
   other on a project that has both. `g2` has exactly one attachment and must stay the
   ordinary card — no chip, no dots, no strip. */
const confessionMedia = [
  { id: 'cm1', confession_id: 'g1', url: '/post-photo-campus.jpg', poster_url: null, kind: 'image', position: 0, duration_seconds: null, transcript: null, alt_text: 'Students revising on the lawn before convocation' },
  { id: 'cm2', confession_id: 'g1', url: '/post-photo-campus-2.jpg', poster_url: null, kind: 'image', position: 1, duration_seconds: null, transcript: null, alt_text: 'The same group from the side, notebooks open' },
  { id: 'cm3', confession_id: 'g1', url: '/post-photo-campus-3.jpg', poster_url: null, kind: 'image', position: 2, duration_seconds: null, transcript: null, alt_text: 'The clearing they were sitting in' },
  { id: 'cm4', confession_id: 'g2', url: '/post-photo-campus.jpg', poster_url: null, kind: 'image', position: 0, duration_seconds: null, transcript: null, alt_text: 'One photo, no strip' },
  /* Row 87: a video attachment. `duration_seconds` is what the media table stores, and the
     card prints it on the poster before the file's own metadata arrives. The clip and the
     voice note are generated placeholders (see public/qa-placeholder-*.webm) — no student
     media is in this repository. */
  { id: 'cm5', confession_id: 'v1', url: '/qa-placeholder-clip.webm', poster_url: '/qa-placeholder-poster.jpg', kind: 'video', position: 0, duration_seconds: 3, transcript: null, alt_text: 'The fountain outside the library, running again' },
  /* Row 88: the same placeholder voice note attached through the media table, which is the
     shape production guarantees (20261345 backfilled a row for every existing media_url).
     `duration_seconds` is what the band prints at rest, because at rest nothing is loaded —
     row 87 measured that `preload="metadata"` streams the whole file. 19 is the length the
     placeholder actually is, and the length the panel's note prints. */
  { id: 'cm6', confession_id: 'vc1', url: '/qa-placeholder-voice.webm', poster_url: null, kind: 'audio', position: 0, duration_seconds: 19, transcript: 'Recording this instead of typing it, because I will forget the room.', alt_text: null },
  { id: 'cm7', confession_id: 'vc2', url: '/qa-placeholder-voice.webm', poster_url: null, kind: 'audio', position: 0, duration_seconds: 19, transcript: null, alt_text: null },
];


const confessionUpvotes = [
  { confession_id: 'p1', user_id: 'u-fatima' },
  { confession_id: 'p1', user_id: 'u-yusuf' },
  { confession_id: 'p3', user_id: 'u-ibrahim' },
  { confession_id: 'w1', user_id: 'u-yusuf' },
];

const pollVotes = [
  { post_id: 'p2', user_id: 'u-ibrahim', option_index: 0 },
  { post_id: 'p2', user_id: 'u-fatima', option_index: 0 },
  { post_id: 'p2', user_id: 'u-halima', option_index: 1 },
];

const statuses = [
  { id: 's1', user_id: 'u-ibrahim', content: 'Library till 9pm. Come and study.', bg_color: '#0b6343', created_at: iso(120), expires_at: day(1), viewed_by: [] },
  { id: 's2', user_id: 'u-fatima', content: 'Moot court this Friday.', bg_color: '#1d4ed8', created_at: iso(200), expires_at: day(1), viewed_by: [] },
];

const momentsList = [
  /* DEC-06 (Door Book): the student's own live Moment is what the head ring of the rail
     opens, and `fetchMoments` is newest-first — without a row authored by the signed-in
     account there is no own moment to open and the row cannot be shown at all. */
  { id: 'mom-0', author_id: 'u-me', media_url: `http://127.0.0.1:${PORT}/__moment/mock-moment-2.webm`, poster_url: null, duration_seconds: 6, created_at: iso(8), expires_at: day(1) },
  { id: 'mom-1', author_id: 'u-ibrahim', media_url: `http://127.0.0.1:${PORT}/__moment/mock-moment-1.webm`, poster_url: null, duration_seconds: 6, created_at: iso(20), expires_at: day(1) },
  { id: 'mom-2', author_id: 'u-fatima', media_url: `http://127.0.0.1:${PORT}/__moment/mock-moment-2.webm`, poster_url: null, duration_seconds: 6, created_at: iso(65), expires_at: day(1) },
  /* The design's rail carries four classmates beside your own ring (69–73). */
  { id: 'mom-3', author_id: 'u-yusuf', media_url: `http://127.0.0.1:${PORT}/__moment/mock-moment-1.webm`, poster_url: null, duration_seconds: 6, created_at: iso(95), expires_at: day(1) },
  { id: 'mom-4', author_id: 'u-halima', media_url: `http://127.0.0.1:${PORT}/__moment/mock-moment-2.webm`, poster_url: null, duration_seconds: 6, created_at: iso(140), expires_at: day(1) },
  { id: 'mom-5', author_id: 'u-zainab', media_url: `http://127.0.0.1:${PORT}/__moment/mock-moment-1.webm`, poster_url: null, duration_seconds: 6, created_at: iso(180), expires_at: day(1) },
];

const appSettings = [
  { key: 'allowed_email_domain', value: 'gsu.edu.ng' },
  { key: 'current_session_end_year', value: '2027' },
  { key: 'graduation_class_year', value: '2026' },
  { key: 'policy_version', value: '2026-12-01' },
];

const notifications = [
  { id: 'nt1', user_id: 'u-me', kind: 'notice', title: 'New notice: CSC 205 moves to Lecture Hall B', body: 'Dr. Emeka Okafor posted a notice for Science faculty.', link: '?notice=00000000-0000-4000-8000-0000000000a1', read_at: null, created_at: iso(42) },
  { id: 'nt2', user_id: 'u-me', kind: 'chat', title: 'Ibrahim Sani sent a message', body: 'See you at the library at 6.', link: '?chat=00000000-0000-4000-8000-0000000000c3', read_at: null, created_at: iso(12) },
  { id: 'nt3', user_id: 'u-me', kind: 'chat', title: '3 new messages in 200L Environmental Management', body: 'The lab report template is in the materials tab.', link: '?chat=00000000-0000-4000-8000-0000000000c1', read_at: null, created_at: iso(6) },
  { id: 'nt4', user_id: 'u-me', kind: 'system', title: 'Your account is approved', body: 'Welcome to GSU Connect. Find your classmates in Campus.', link: 'campus', read_at: iso(60 * 24 * 30), created_at: iso(60 * 24 * 31) },
];

const reports = [
  { id: 'rp1', chat_id: '00000000-0000-4000-8000-0000000000c2', message_id: 'm5', message_text: 'Someone posted a link to a fake exam timetable.', reported_user_id: 'u-yusuf', reporter_id: 'u-halima', reason: 'misinformation', details: 'The link asks for matric numbers.', status: 'open', created_at: iso(90), updated_at: iso(90) },
];

/* ------------------------------------------------------------------ *
 * Query helpers — a very small PostgREST imitation
 * ------------------------------------------------------------------ */

const TABLE = {
  profiles: () => [meFor(), ...people.filter((p) => p.id !== 'u-me')],
  public_profiles: () => {
    const me = meFor();
    const list = [me, ...people.filter((p) => p.id !== 'u-me')];
    // The public view hides contact details; the app only needs identity fields.
    return list.map(({ email, phone, ...rest }) => rest);
  },
  entry_review_queue: () => people.filter((p) => p.status === 'pending'),
  chats: () => (EMPTY_ACCOUNT ? [] : chats),
  chat_members: () => (EMPTY_ACCOUNT ? [] : chatMembers),
  messages: () => (EMPTY_ACCOUNT ? [] : messages),
  announcements: () => announcements,
  events: () => events,
  resources: () => resources,
  confessions: () => confessions,
  deals: () => deals,
  confession_media: () => confessionMedia,
  statuses: () => statuses.filter((s) => new Date(s.expires_at) > new Date()),
  notifications: () => notifications.filter((n) => n.user_id === 'u-me'),
  message_reports: () => reports,
  marketplace_listings: () => [],
  rides_errands: () => [],
  moments: () => momentsList,
  calls: () => [],
  role_grants: () => [],
  account_recovery: () => [],
  gpa_states: () => [],
  app_settings: () => appSettings,
  departments: () => departments,
  chat_invites: () => [],
  confession_upvotes: () => confessionUpvotes.filter((v) => v.user_id === 'u-me'),
  poll_votes: () => pollVotes.filter((v) => v.user_id === 'u-me'),
  entry_config: () => [{ graduation_class_year: 2026, session_end_year: 2027 }],
  entry_changes: () => [],
};

/** Supports the subset of PostgREST filters the app actually sends. */
function applyQuery(rows, url) {
  let out = [...rows];
  for (const [rawKey, rawValue] of url.searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset', 'apikey', 'on_conflict'].includes(rawKey)) continue;
    const [op, ...rest] = rawValue.split('.');
    const value = rest.join('.');
    const eq = (row) => String(row[rawKey] ?? '');
    if (op === 'eq') out = out.filter((r) => eq(r) === value);
    else if (op === 'neq') out = out.filter((r) => eq(r) !== value);
    else if (op === 'in') {
      const list = value.replace(/^\(|\)$/g, '').split(',').map((v) => v.replace(/^"|"$/g, ''));
      out = out.filter((r) => list.includes(eq(r)));
    } else if (op === 'is') {
      if (value === 'null') out = out.filter((r) => r[rawKey] === null || r[rawKey] === undefined);
      else out = out.filter((r) => r[rawKey] === true);
    } else if (op === 'not') {
      /* `parent_confession_id=not.is.null` is how the reshare read asks for the reshares
         only, so it has to mean what PostgREST means: negating the operator after it. */
      const [sub, ...rest] = value.split('.');
      const v = rest.join('.');
      if (sub === 'is') {
        out = out.filter((r) => (v === 'null'
          ? r[rawKey] !== null && r[rawKey] !== undefined
          : r[rawKey] !== (v === 'true')));
      } else if (sub === 'eq') out = out.filter((r) => String(r[rawKey] ?? '') !== v);
      else if (sub === 'neq') out = out.filter((r) => String(r[rawKey] ?? '') === v);
    } else if (op === 'gt') out = out.filter((r) => eq(r) > value);
    else if (op === 'gte') out = out.filter((r) => eq(r) >= value);
    else if (op === 'lt') out = out.filter((r) => eq(r) < value);
    else if (op === 'ilike' || op === 'like') {
      const needle = value.replace(/%/g, '').toLowerCase();
      out = out.filter((r) => eq(r).toLowerCase().includes(needle));
    } else if (op === 'or') {
      // Handles nested operators such as or(expires_at.is.null,expires_at.gt.<iso>).
      const inner = value.replace(/^\(|\)$/g, '');
      const groups = inner.split(/\),and\(|\),or\(/).map((g) => g.replace(/^and\(|^or\(|[()]$/g, ''));
      const matchClause = (r, c) => {
        const [col, o, ...v] = c.split('.');
        const raw = v.join('.');
        const val = raw.replace(/%/g, '').toLowerCase();
        if (o === 'is') return raw === 'null' ? r[col] === null || r[col] === undefined : r[col] === (raw === 'true');
        if (o === 'not') return raw === 'null' ? r[col] !== null && r[col] !== undefined : true;
        if (o === 'gt') return r[col] != null && String(r[col]) > raw;
        if (o === 'gte') return r[col] != null && String(r[col]) >= raw;
        if (o === 'lt') return r[col] != null && String(r[col]) < raw;
        if (o === 'ilike' || o === 'like') return String(r[col] ?? '').toLowerCase().includes(val);
        if (o === 'eq') return String(r[col] ?? '') === raw;
        return false;
      };
      out = out.filter((r) =>
        groups.some((g) => g.split(',').every((c) => matchClause(r, c)))
      );
    }
  }
  const order = url.searchParams.get('order');
  if (order) {
    const [col, dir] = order.split('.');
    out.sort((a, b) => {
      const av = a[col] ?? '';
      const bv = b[col] ?? '';
      return (av < bv ? -1 : av > bv ? 1 : 0) * (dir === 'desc' ? -1 : 1);
    });
  }
  const limit = url.searchParams.get('limit');
  if (limit) out = out.slice(0, Number(limit));
  return out;
}

const noticeAckCounts = {
  '00000000-0000-4000-8000-0000000000a1': { count: 14, mine: false },
  '00000000-0000-4000-8000-0000000000a2': { count: 9, mine: false },
  '00000000-0000-4000-8000-0000000000a3': { count: 27, mine: true },
  '00000000-0000-4000-8000-0000000000a4': { count: 6, mine: false },
  '00000000-0000-4000-8000-0000000000a5': { count: 18, mine: true },
};

/* Row 089 (design p.89 and its page p.626) · the partner deal. The app reads `public.deals`
   ordered `valid_until.asc` with `limit=20`, and applyQuery honours all three, so the fixture
   carries exactly the columns DEAL_SELECT names — which are 20261349's columns, not a second
   spelling of them. The words are the design's own: p.89 draws "Jollof Thursday · 15% off" over
   "Sponsored · Mama Put Kitchen", and p.626 writes "300 m", "open until 9 PM" and "Behind the
   Main Gate". 20261349's select policy is `status = 'live' and valid_until > now()`, which this row
   satisfies: a fixture that did not would be invisible to the app, and an absent card in a capture
   reads as an unimplemented row rather than an unlisted deal. */
const deals = [
  { id: 'd1', partner: 'Mama Put Kitchen', partner_slug: 'mama-put-kitchen', partner_verified: true,
    title: 'Jollof Thursday · 15% off', category: 'food', discount: '15% off',
    blurb: 'Thursday only, dine-in or takeaway. Show the code at the counter.',
    terms: 'One use per student.', image_url: '/post-photo-campus-2.jpg', hours: 'open until 9 PM',
    distance_m: 300, location_text: 'Behind the Main Gate',
    maps_url: 'https://maps.google.com/?q=Behind+the+Main+Gate',
    qr_root: 'gsuconnect://deal/mama-put-kitchen', valid_until: dealValidUntil(),
    status: 'live', created_at: iso(60 * 24 * 3) },
];
/* `sponsored_posts` is dark at launch, so the feed must not read `deals` at all while the switch
   is off. The switch is answered from here rather than hard-coded, and the capture step turns it
   back off before it leaves the row, so no other row's plate grows a card. */
let sponsoredOn = process.env.MOCK_SPONSORED === '1';
/* p.626 writes "Valid until Friday, 8 PM", so the fixture expires on a Friday at 20:00 local, and
   it is the NEXT Friday rather than two days out because the screen says "tomorrow" inside a day —
   the plate's sentence has to survive being captured on any weekday. The row still satisfies
   20261349's `valid_until > now()`, which is what makes it readable at all. */
function dealValidUntil() {
  const end = new Date();
  end.setHours(20, 0, 0, 0);
  end.setDate(end.getDate() + ((5 - end.getDay() + 7) % 7 || 7));
  return end.toISOString();
}
/* The design's own digits, p.626: "4821 3907", split 4+4 like the migration returns them. */
const DEAL_CODES = ['4821 3907', '2075 6148'];
let dealClaim = null;
let dealIssue = 0;

const notificationPrefs = { push_enabled: false, notices: true, chats: true, moderation: true, quiet_hours_start: null, quiet_hours_end: null };

const rpcResults = {
  entry_config: { graduationClassYear: 2026, sessionEndYear: 2027, sessionLabel: '2026/2027' },
  session_end_year: 2027,
  graduation_class_year: 2026,
  list_departments: departments.map((d) => ({ id: d.id, name: d.name, faculty: d.faculty, durationYears: d.duration_years })),
  identifier_available: true,
  resolve_login: null,
  get_my_account_status: { status: 'active', is_alumni: false, is_exempt: false, verify_deadline: null },
  active_app_session: true,
  check_own_entry: null,
  elevated_workspace_access: ['founder', 'admin'].includes(persona),
  founder_account: ['founder', 'admin'].includes(persona) ? 'u-me' : null,
  my_staff_vouches: [],
  my_recovery_status: null,
  my_notification_preferences: () => ({ ...notificationPrefs }),
  notifications_unread_count: 3,
  notifications_page: notifications,
  notice_ack_state: null,
  notice_acknowledgers: [],
  staff_vouch_candidates: [],
  search_people: people.slice(1, 6),
  start_dm: '00000000-0000-4000-8000-0000000000c3',
  review_signup: null,
  set_role: null,
  confirm_review_level: null,
  record_funnel_events: null,
  register_push_device: null,
  /* The real function answers with every switch. The app falls back to the registry default for
     any key it does not see (loadFeatureFlags copies only the keys present), so this can name the
     one a run needs: row 089's captures are taken with MOCK_SPONSORED=1, because `sponsored_posts`
     is dark at launch and the feed does not even read deals while it is. */
  feature_flags_public: () => (sponsoredOn ? { sponsored_posts: true } : {}),
  toggle_message_star: null,
  toggle_message_reaction: null,
  toggle_confession_upvote: null,
  submit_anonymous_comment: null,
  set_recovery_email: null,
  set_notification_preferences: null,
  revoke_role_grant: null,
  review_scoped_item: null,
  review_proof_path: null,
  review_confession: null,
  review_anonymous_comment: null,
  reveal_confession_author: null,
  reveal_anonymous_comment_author: null,
  resubmit_signup: null,
  request_staff_vouch: null,
  report_confession: null,
  /* 20261349 public.deal_code: eight digits split 4+4, one fixed 60-second window, and the code
     in hand comes back until it expires. A mock that minted a new number per call would hide the
     exact bug the migration exists to prevent — a code that changes while the caterer is looking
     at it. report_deal returns nothing at all, which is what the SECURITY DEFINER does. */
  /* A window, not a fresh number per call: 20261349 rotates a claim only once its own
     expires_at has passed, and a mock that minted a new code on every request would let the
     app repaint the digits under the countdown and still look correct. */
  deal_code: () => {
    const now = Date.now();
    if (!dealClaim || new Date(dealClaim.expires_at).getTime() <= now) {
      dealClaim = {
        code: DEAL_CODES[dealIssue++ % DEAL_CODES.length],
        expires_at: new Date(now + 60_000).toISOString(),
      };
    }
    return [{
      deal_id: 'd1', code: dealClaim.code, expires_at: dealClaim.expires_at,
      qr_value: `gsuconnect://deal/mama-put-kitchen?code=${dealClaim.code.replace(' ', '')}`,
    }];
  },
  report_deal: null,
  report_anonymous_comment: null,
  open_view_once_message: null,
  nudge_pending_signup: null,
  vote_on_poll: null,
  verify_alumni_account: null,
  update_own_pending_details: null,
};

// Phase 4 (20261245): signed post replies + likes, event RSVPs, personal schedule.
const postReplies = [
  { id: '11111111-1111-4111-8111-111111111111', post_id: 'p1', user_id: 'u-yusuf', author_name: 'Yusuf Adamu', author_role: 'student', author_department: 'Environmental Management', body: 'Thanks Ibrahim — this saved me before the quiz.', created_at: iso(20) },
  { id: '22222222-2222-4222-8222-222222222222', post_id: 'p1', user_id: 'u-fatima', author_name: 'Fatima Bello', author_role: 'class_rep', author_department: 'Computer Science', body: 'Chapter 4 questions are very close to last year’s paper.', created_at: iso(8) },
];
const postReplyLikes = [
  { reply_id: '11111111-1111-4111-8111-111111111111', user_id: 'u-fatima' },
  { reply_id: '11111111-1111-4111-8111-111111111111', user_id: 'u-me' },
];

/* Chapter 05 · Posts & Comments (rows 115–121) fixture. Env-gated so no other
   chapter's captures or browser suite see an extra named post. `base_likes`
   carries the historical like count the design prints; new likes are still
   written to postReplyLikes and added on top. */
const ch05Reply = (id, post_id, user_id, author_name, body, minutesAgo, base_likes = 0, parent_id = null) => ({
  id, post_id, user_id, author_name, author_role: 'student', author_department: 'Mass Communication',
  body, created_at: iso(minutesAgo), base_likes, parent_id, edited_at: null,
});
const ch05Replies = CH05_FIXTURE ? [
  ch05Reply('c-ch05-1', '11111111-1111-4111-8111-1111111111c1', 'u-ibrahim', 'Sani', 'Congratulations Amina!! Mass Comm we move 🔥', 12, 48),
  ch05Reply('c-ch05-1-r1', '11111111-1111-4111-8111-1111111111c1', 'u-me', 'Amina', 'Thank you Sani 🥹 see you at the party', 8, 0, 'c-ch05-1'),
  ch05Reply('c-ch05-1-r2', '11111111-1111-4111-8111-1111111111c1', 'u-zainab', 'Zainab', 'Wait is there a party??', 8, 0, 'c-ch05-1'),
  ch05Reply('c-ch05-1-r3', '11111111-1111-4111-8111-1111111111c1', 'u-ibrahim', 'Sani', 'Saturday, Faculty hall. DM me', 8, 0, 'c-ch05-1'),
  ch05Reply('c-ch05-2', '11111111-1111-4111-8111-1111111111c1', 'u-zainab', 'Zainab', 'The group photo goes crazy', 20, 21),
  ch05Reply('c-ch05-2-r1', '11111111-1111-4111-8111-1111111111c1', 'u-me', 'Amina', 'Right?? We rehearsed that angle all week', 14, 0, 'c-ch05-2'),
  ch05Reply('c-ch05-2-r2', '11111111-1111-4111-8111-1111111111c1', 'u-halima', 'Halima', 'The lighting was perfect though', 11, 0, 'c-ch05-2'),
  ch05Reply('c-ch05-2-r3', '11111111-1111-4111-8111-1111111111c1', 'u-zainab', 'Zainab', 'Sending you the photo now', 9, 0, 'c-ch05-2'),
  ch05Reply('c-ch05-3', '11111111-1111-4111-8111-1111111111c1', 'u-halima', 'Chidi', 'Where did you get that gown fitted? 😂', 31, 9),
  ch05Reply('c-ch05-3-r1', '11111111-1111-4111-8111-1111111111c1', 'u-me', 'Amina', 'The little tailor behind the motor park', 25, 0, 'c-ch05-3'),
  ch05Reply('c-ch05-3-r2', '11111111-1111-4111-8111-1111111111c1', 'u-halima', 'Chidi', 'Saving that for next time, thanks!', 22, 0, 'c-ch05-3'),
  ch05Reply('c-ch05-3-r3', '11111111-1111-4111-8111-1111111111c1', 'u-ibrahim', 'Sani', 'Add me too please', 19, 0, 'c-ch05-3'),
  ch05Reply('c-ch05-4', '11111111-1111-4111-8111-1111111111c1', 'u-fatima', 'Blessing', 'Proud of you ❤️', 40, 4),
  ch05Reply('c-ch05-4-r1', '11111111-1111-4111-8111-1111111111c1', 'u-me', 'Amina', 'Thank you Blessing!', 35, 0, 'c-ch05-4'),
  ch05Reply('c-ch05-4-r2', '11111111-1111-4111-8111-1111111111c1', 'u-ibrahim', 'Sani', 'Well deserved', 30, 0, 'c-ch05-4'),
  ch05Reply('c-ch05-4-r3', '11111111-1111-4111-8111-1111111111c1', 'u-fatima', 'Blessing', 'See you at the party!', 26, 0, 'c-ch05-4'),
  /* Our own comment, 2 minutes old: genuinely inside the 15-minute edit window
     for row 119 and deletable for row 120. */
  ch05Reply('c-ch05-5', '11111111-1111-4111-8111-1111111111c1', 'u-me', 'Amina', 'Thank you everyone!! ❤️', 2, 0),
] : [];
if (CH05_FIXTURE) postReplies.push(...ch05Replies);
const eventRsvps = [];
const personalSchedule = [
  { id: '33333333-3333-4333-8333-333333333333', user_id: 'u-me', title: 'ENV 203 Revision block', course_code: 'ENV 203', kind: 'class', entry_date: dateOnly(1), start_time: '16:00', end_time: '17:30', venue: 'Main Library' },
];

/** Mutations the UI performs during a tour: keep them in memory. */
/* 20261347: `named_author_id` is a stored generated column — the author's key on
   a post published named, NULL on a whisper. The double mirrors it on read rather
   than storing it, so no fixture can drift from the rule: an anonymous row keeps
   its author_id (the live table's does too) and ships nothing. */
const namedAuthorId = (c) => (c && c.post_as === 'named' ? c.author_id ?? null : null);

const NO_NAMED_AUTHOR = process.env.MOCK_NO_NAMED_AUTHOR === '1';

const ARRAY_TABLES = { messages, chats, chatMembers, announcements, events, resources, confessions, reports, notifications, people, profiles: people, public_profiles: people, confessionUpvotes, pollVotes, postReplies, postReplyLikes, eventRsvps, personalSchedule };
// handleMutation is called with the snake_case REST table name; the in-memory
// stores are camelCase variables, so bridge the two or writes to multiword
// tables silently no-op (e.g. chat_members PATCH never landed).
const SNAKE_CASE_TABLES = {
  chat_members: chatMembers,
  post_replies: postReplies,
  poll_votes: pollVotes,
  confession_upvotes: confessionUpvotes,
  post_reply_likes: postReplyLikes,
  event_rsvps: eventRsvps,
  personal_schedule: personalSchedule,
};
const tableStore = (table) => ARRAY_TABLES[table] ?? SNAKE_CASE_TABLES[table];

/**
 * Mirrors migration 20261343's `confessions_owner_column_guard()`.
 *
 * The double has no roles per row and no auth.uid(), so the persona stands in
 * for the moderator check and every other writer is treated as the post's
 * author — which is the only writer the app's own menu offers. The point of
 * putting this here rather than letting PATCH write anything is that row 97's
 * capture then proves the rule as well as the control: an owner write that the
 * migration would refuse fails in the harness too.
 */
/* `text_style` is deliberately NOT in the list. Row 088's card colour is written when the post
   is made and never edited afterwards — a restyle button would let a post that is already
   quoted elsewhere change colour under the quote. So an author PATCH naming it hits the refusal
   below, which is what 20261348's comment says the app does not need to re-check. */
const OWNER_COLUMNS = ['pinned_at', 'archived_at', 'comments_locked', 'poll_results_rule',
  'deleted_at', 'deleted_by', 'updated_at'];
function guardConfessionPatch(patch, targets) {
  if (['founder', 'admin'].includes(persona)) return null;
  const rows = [...(targets || [])];
  for (const key of Object.keys(patch)) {
    if (key === 'status' || key === 'content') continue;
    if (!OWNER_COLUMNS.includes(key)) {
      return `confessions: an author may change only pin, archive, comments, poll-results, delete, and the post body for 24 hours (${key})`;
    }
  }
  for (const row of rows) {
    // The row policy, not just the column list: 20261343's policy is
    // `author_id = auth.uid()`, and the double's only signed identity is u-me.
    // A write to somebody else's post is filtered to zero rows in production,
    // so it has to fail here too or row 97 proves nothing about ownership.
    if (row.author_id && row.author_id !== 'u-me') {
      return 'confessions: this post belongs to another student (row policy)';
    }
    if (patch.status !== undefined && patch.status !== row.status) {
      return 'confessions: an author may not change a post status';
    }
    /* 20261343's trigger OVERWRITES deleted_by with auth.uid() on every change to
       deleted_at — the column is a record, not a claim the client gets to make.
       The double has one signed identity, so it stamps u-me and clears it on a
       restore. Whatever a caller put in deleted_by is dropped, which is exactly
       what the trigger does. */
    if (patch.deleted_at !== undefined && patch.deleted_at !== row.deleted_at) {
      row.deleted_by = patch.deleted_at ? 'u-me' : null;
      delete patch.deleted_by;
    }
    if (patch.content !== undefined && patch.content !== row.content) {
      const age = Date.now() - Date.parse(String(row.created_at || ''));
      if (!Number.isFinite(age) || age > 24 * 60 * 60 * 1000) {
        return 'confessions: an author may edit a post only for 24 hours after writing it';
      }
    }
  }
  return null;
}

function handleMutation(table, body, method, url) {
  const rows = body ? (Array.isArray(body) ? body : [body]) : [];
  const store = tableStore(table);
  if (method === 'PATCH' || method === 'PUT') {
    if (!store) return [];
    const patch = rows[0] ?? {};
    if (table === 'confessions') {
      const rejection = guardConfessionPatch(patch, applyQuery(store, url));
      // The caller turns this sentinel into a 42501, so a capture that tries to
      // write a column the migration refuses sees the same answer here.
      if (rejection) return { __mockError: rejection };
    }
    const targets = new Set(applyQuery(store, url));
    const patched = [];
    for (const row of store) if (targets.has(row)) { Object.assign(row, patch); patched.push(row); }
    return patched;
  }
  if (method === 'DELETE') {
    if (!store) return null;
    const targets = new Set(applyQuery(store, url));
    for (let i = store.length - 1; i >= 0; i--) if (targets.has(store[i])) store.splice(i, 1);
    return null;
  }
  if (table === 'confessions') {
    // The database derives author_id from the session in a BEFORE INSERT
    // trigger (20261244), and the client never sends it. Do the same, or the
    // writer's own post is invisible to my_confessions and the app cannot tell
    // an owner menu from a reader menu.
    const row = {
      created_at: new Date().toISOString(),
      author_id: 'u-me',
      pinned_at: null,
      archived_at: null,
      comments_locked: false,
      deleted_at: null,
      deleted_by: null,
      parent_confession_id: null,
      ...rows[0],
    };
    confessions.unshift(row);
    return row;
  }
  if (table === 'announcements' || table === 'events' || table === 'resources') {
    const row = { id: `${table}-${Date.now()}`, created_at: new Date().toISOString(), ...rows[0] };
    store.unshift(row);
    return row;
  }
  if (table === 'messages') {
    const row = { id: `m-${Date.now()}`, created_at: new Date().toISOString(), ...rows[0] };
    messages.push(row);
    return row;
  }
  if (table === 'chats') {
    const row = { id: `c-${Date.now()}`, created_at: new Date().toISOString(), ...rows[0] };
    chats.unshift(row);
    return row;
  }
  // Generic insert/upsert for any mapped store: previously every table not
  // named above returned its body without persisting it.
  if (store) {
    const row = { created_at: new Date().toISOString(), ...rows[0] };
    if (table === 'chat_members') {
      const key = `${row.user_id}::${row.chat_id}`;
      const existing = store.find((r) => `${r.user_id}::${r.chat_id}` === key);
      if (existing) { Object.assign(existing, row); return existing; }
      delete row.id;
      store.push(row);
      return row;
    }
    if (!row.id) row.id = `${table}-${Date.now()}`;
    store.unshift(row);
    return row;
  }
  return rows[0] ?? null;
}

/* ------------------------------------------------------------------ *
 * HTTP
 * ------------------------------------------------------------------ */

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-expose-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
};

function json(res, status, body) {
  res.writeHead(status, { ...CORS, 'content-type': 'application/json' });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

/** Feedback left by the last local sign-up attempt (see capture script). */
let signupFeedback = null;

const INITIAL_SNAPSHOT = JSON.parse(JSON.stringify(ARRAY_TABLES));

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    return res.end();
  }

  let raw = '';
  for await (const chunk of req) raw += chunk;
  let body = null;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    body = null;
  }

  const path = url.pathname;

  if (path === '/__reset') {
    const seen = new Set();
    for (const [key, rows] of Object.entries(INITIAL_SNAPSHOT)) {
      const target = ARRAY_TABLES[key];
      if (!target || seen.has(target)) continue;
      seen.add(target);
      // Deep-clone: sharing row objects let a PATCH/RPC in one run mutate
      // INITIAL_SNAPSHOT and leak read receipts into later QA runs.
      target.splice(0, target.length, ...JSON.parse(JSON.stringify(rows)));
    }
    persona = 'student';
    Object.assign(noticeAckCounts, {
      '00000000-0000-4000-8000-0000000000a1': { count: 14, mine: false },
      '00000000-0000-4000-8000-0000000000a2': { count: 9, mine: false },
      '00000000-0000-4000-8000-0000000000a3': { count: 27, mine: true },
      '00000000-0000-4000-8000-0000000000a4': { count: 6, mine: false },
      '00000000-0000-4000-8000-0000000000a5': { count: 18, mine: true },
    });
    return json(res, 200, { ok: true });
  }

  /* Row 089 · the capture step needs both halves of the switch in one process: the tile with
     `sponsored_posts` on, and the feed without it after. Turning the switch is a server decision,
     so it is switched here rather than by editing the fixture in flight. */
  if (path === '/__sponsored') {
    sponsoredOn = body?.on === true;
    return json(res, 200, { sponsored_posts: sponsoredOn });
  }

  // Persona switch, used by the capture script between runs.
  if (path === '/__persona') {
    if (body?.persona) persona = body.persona;
    return json(res, 200, { persona });
  }

  // Local stand-in for the sign-up function's completion feedback.
  if (path === '/__signup-feedback') {
    signupFeedback = body || null;
    return json(res, 200, { ok: true });
  }

  if (path.startsWith('/__moment/')) {
    const fname = path.replace('/__moment/', '').replace(/[^a-zA-Z0-9._-]/g, '');
    if (!['mock-moment-1.webm', 'mock-moment-2.webm'].includes(fname)) {
      res.writeHead(404); res.end('not found'); return;
    }
    const buf = readFileSync(join(__dir, fname));
    const range = req.headers.range;
    if (range) {
      const [s, e] = range.replace(/bytes=/, '').split('-');
      const start = parseInt(s, 10) || 0;
      const end = e ? parseInt(e, 10) : buf.length - 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${buf.length}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': 'video/webm',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(buf.subarray(start, end + 1));
    } else {
      res.writeHead(200, {
        'Content-Length': buf.length,
        'Content-Type': 'video/webm',
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(buf);
    }
    return;
  }

  /* ---- Auth ---- */
  if (path === '/auth/v1/token') {
    // Real Supabase rejects a wrong password; the double must too, or the
    // wrong-credentials screen can never be exercised. Anything except the
    // fixture password gets the GoTrue error shape the SDK maps to copy.
    if (body && typeof body.password === 'string' && body.password !== 'Campus123') {
      return json(res, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    }
    const email = body?.email || 'amina.musa@gsu.edu.ng';
    return json(res, 200, {
      access_token: 'local-access-token',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: 'local-refresh-token',
      user: {
        id: 'u-me',
        aud: 'authenticated',
        role: 'authenticated',
        email,
        email_confirmed_at: iso(60 * 24 * 40),
        phone: '',
        confirmed_at: iso(60 * 24 * 40),
        last_sign_in_at: iso(1),
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: {},
        identities: [],
        created_at: iso(60 * 24 * 40),
        updated_at: iso(1),
      },
    });
  }
  if (path === '/auth/v1/user') {
    return json(res, 200, {
      id: 'u-me',
      aud: 'authenticated',
      role: 'authenticated',
      email: persona === 'lecturer' ? 'e.okafor@gsu.edu.ng' : 'amina.musa@gsu.edu.ng',
      confirmed_at: iso(60 * 24 * 40),
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
      created_at: iso(60 * 24 * 40),
    });
  }
  if (path === '/auth/v1/logout') return json(res, 204);
  if (path === '/auth/v1/recover') return json(res, 200, {});
  if (path === '/auth/v1/signup') {
    const email = body?.email || 'ug25qat9101@gsuconnect.app';
    return json(res, 200, {
      access_token: 'local-access-token',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: 'local-refresh-token',
      user: {
        id: 'u-me',
        email,
        aud: 'authenticated',
        role: 'authenticated',
        email_confirmed_at: new Date().toISOString(),
        confirmed_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: body?.data || {},
        identities: [],
      },
    });
  }
  if (path.startsWith('/auth/v1/')) return json(res, 200, {});

  /* ---- Storage ---- */
  if (path.startsWith('/storage/v1/')) {
    if (path.includes('/object/sign')) return json(res, 200, { signedURL: '/object/sign/fixture?token=qa', token: 'qa' });
    return json(res, 200, { Key: path });
  }

  /* ---- Edge functions ---- */
  if (path.startsWith('/functions/v1/')) return json(res, 200, { ok: true });

  /* ---- REST ---- */
  if (path.startsWith('/rest/v1/')) {
    const rest = path.slice('/rest/v1/'.length);
    if (rest.startsWith('rpc/')) {
      const name = rest.slice(4);
      // Mirrors public.toggle_message_reaction: reactions is a uid -> emoji map
      // and a repeat tap removes the entry. Without this the app's optimistic
      // state and the mocked row disagreed, and the pill rendered a raw id.
      if (name === 'toggle_message_reaction') {
        const messageId = body?.p_message_id;
        const emoji = body?.p_emoji;
        const row = messages.find((m) => m.id === messageId);
        if (!row) return json(res, 404, { message: 'Message not found' });
        const current = row.reactions && typeof row.reactions === 'object' ? row.reactions : {};
        const next = { ...current };
        if (next['u-me'] === emoji) delete next['u-me'];
        else next['u-me'] = emoji;
        row.reactions = next;
        return json(res, 200, next);
      }
      if (name === 'toggle_confession_upvote') {
        const cid = body?.p_confession_id;
        const idx = confessionUpvotes.findIndex((v) => v.confession_id === cid && v.user_id === 'u-me');
        if (idx >= 0) confessionUpvotes.splice(idx, 1);
        else confessionUpvotes.push({ confession_id: cid, user_id: 'u-me' });
        return json(res, 200, [{
          upvoted: idx < 0,
          upvote_count: confessionUpvotes.filter((v) => v.confession_id === cid).length,
        }]);
      }
      if (name === 'get_confession_upvote_counts') {
        const ids = body?.p_confession_ids ?? [];
        return json(res, 200, ids.map((id) => ({
          confession_id: id,
          upvote_count: confessionUpvotes.filter((v) => v.confession_id === id).length,
        })));
      }
      if (name === 'vote_on_post_poll') {
        const pid = body?.p_post_id;
        const opt = Number(body?.p_option_index);
        const mine = pollVotes.find((v) => v.post_id === pid && v.user_id === 'u-me');
        if (mine) mine.option_index = opt;
        else pollVotes.push({ post_id: pid, user_id: 'u-me', option_index: opt });
        const post = confessions.find((c) => c.id === pid);
        const n = post?.poll_options?.length ?? 0;
        return json(res, 200, Array.from({ length: n }, (_, option_index) => ({
          option_index,
          vote_count: pollVotes.filter((v) => v.post_id === pid && v.option_index === option_index).length,
        })));
      }
      if (name === 'get_post_poll_results') {
        const ids = body?.p_post_ids ?? [];
        const out = [];
        for (const pid of ids) {
          const post = confessions.find((c) => c.id === pid);
          const n = post?.poll_options?.length ?? 0;
          for (let option_index = 0; option_index < n; option_index++) {
            out.push({ post_id: pid, option_index, vote_count: pollVotes.filter((v) => v.post_id === pid && v.option_index === option_index).length });
          }
        }
        return json(res, 200, out);
      }
      if (name === 'post_reply_counts') {
        const ids = body?.p_posts ?? [];
        return json(res, 200, ids.map((id) => ({
          post_id: id,
          reply_count: postReplies.filter((r) => r.post_id === id).length,
        })));
      }
      if (name === 'list_post_replies') {
        const pid = body?.p_post;
        const post = confessions.find((c) => c.id === pid);
        if (!post || post.post_as !== 'named') return json(res, 403, { message: 'Replies are only available on named posts.' });
        const rows = postReplies
          .filter((r) => r.post_id === pid && r.parent_id == null)
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map((r) => {
            const reply_likes = postReplyLikes.filter((l) => l.reply_id === r.id);
            const children = postReplies.filter((c) => c.parent_id === r.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
            return {
              id: r.id,
              body: r.body,
              created_at: r.created_at,
              author_id: r.user_id,
              author_name: r.author_name,
              author_role: r.author_role || 'student',
              author_department: r.author_department || null,
              like_count: (r.base_likes ?? 0) + reply_likes.length,
              liked_by_me: reply_likes.some((l) => l.user_id === 'u-me'),
              mine: r.user_id === 'u-me',
              edited_at: r.edited_at ?? null,
              parent_id: r.parent_id ?? null,
              replies: children.map((c) => {
                const likes = postReplyLikes.filter((l) => l.reply_id === c.id);
                return {
                  id: c.id, body: c.body, created_at: c.created_at, author_id: c.user_id,
                  author_name: c.author_name, author_role: c.author_role || 'student',
                  author_department: c.author_department || null,
                  like_count: (c.base_likes ?? 0) + likes.length,
                  liked_by_me: likes.some((l) => l.user_id === 'u-me'),
                  mine: c.user_id === 'u-me',
                  edited_at: c.edited_at ?? null,
                  parent_id: c.parent_id ?? null,
                  replies: [],
                };
              }),
            };
          });
        return json(res, 200, rows);
      }
      if (name === 'submit_post_reply') {
        const pid = body?.p_post;
        const text = String(body?.p_body ?? '').trim();
        const post = confessions.find((c) => c.id === pid);
        // 20261343 section 3: the flag is checked on the insert path only, so an
        // archived post still reads its replies and a locked post keeps the
        // replies it already has while refusing new ones.
        if (post?.comments_locked) return json(res, 403, { message: 'Comments are off on this post', code: '42501' });
        if (!post || post.post_as !== 'named' || text.length < 1 || text.length > 500) {
          return json(res, 400, { message: 'Reply must be 1–500 characters on a named post.' });
        }
        const me = meFor();
        const id = crypto.randomUUID();
        postReplies.push({
          id,
          post_id: pid,
          user_id: 'u-me',
          author_name: me.full_name,
          author_role: me.role || 'student',
          author_department: me.department || null,
          body: text,
          created_at: new Date().toISOString(),
          parent_id: body?.p_parent ?? null,
          base_likes: 0,
          edited_at: null,
        });
        return json(res, 200, id);
      }
      if (name === 'toggle_post_reply_like') {
        const rid = body?.p_reply;
        const idx = postReplyLikes.findIndex((l) => l.reply_id === rid && l.user_id === 'u-me');
        if (idx >= 0) postReplyLikes.splice(idx, 1);
        else postReplyLikes.push({ reply_id: rid, user_id: 'u-me' });
        return json(res, 200, [{
          liked: idx < 0,
          like_count: postReplyLikes.filter((l) => l.reply_id === rid).length,
        }]);
      }
      /* Chapter 05 mock-only contracts for the comment write path (rows 118–120).
         The live Postgres migrations (20261245, 20261318) and `src/services/campusPhase4.ts`
         carry no edit/delete/report/block RPC for post replies, so these exist in this
         double alone and the chapter keeps them on PGlite replay. A capture that needs
         one of them only ever runs against this file. */
      if (name === 'update_post_reply') {
        const rid = body?.p_reply;
        const text = String(body?.p_body ?? '').trim();
        const row = postReplies.find((r) => r.id === rid && r.user_id === 'u-me');
        if (!row) return json(res, 404, { message: 'Reply not found.' });
        if (text.length < 1 || text.length > 500) {
          return json(res, 400, { message: 'Reply must be 1–500 characters.' });
        }
        row.body = text;
        row.edited_at = new Date().toISOString();
        return json(res, 200, { id: row.id, body: row.body, edited_at: row.edited_at });
      }
      if (name === 'delete_post_reply') {
        const rid = body?.p_reply;
        const before = postReplies.length;
        const row = postReplies.find((r) => r.id === rid && r.user_id === 'u-me');
        if (!row) return json(res, 404, { message: 'Reply not found.' });
        const keep = postReplies.filter((r) => r.parent_id !== rid && r.id !== rid);
        const removed = postReplies.length - keep.length;
        postReplies.length = 0;
        postReplies.push(...keep);
        return json(res, 200, { id: rid, removed });
      }
      if (name === 'report_post_reply') {
        const rid = body?.p_reply;
        const row = postReplies.find((r) => r.id === rid);
        if (!row) return json(res, 404, { message: 'Reply not found.' });
        if (!reports.some((x) => x.kind === 'post_reply' && x.reply_id === rid)) {
          reports.push({
            id: 'rp' + (reports.length + 1), kind: 'post_reply', reply_id: rid, reporter_id: 'u-me',
            reported_user_id: row.user_id, reason: String(body?.p_reason ?? 'spam'),
            details: String(body?.p_details ?? ''), status: 'open', created_at: new Date().toISOString(),
          });
        }
        return json(res, 200, { id: reports[reports.length - 1].id });
      }
      if (name === 'block_user') {
        const uid = body?.p_user;
        if (uid) {
          const prof = people.find((p) => p.id === uid);
          if (prof && !prof.blocked_users.includes('u-me')) prof.blocked_users.push('u-me');
        }
        return json(res, 200, { user_id: uid, blocked: true });
      }
      /* Mirrors public.my_confessions() as migration 20261244 defines it: the
         caller's own rows, columns in the same order, plus the three owner flags
         20261343 adds. This is the only place the app learns which feed posts it
         owns — a reader gets no author id, only `named_author_id` (20261347), the
         key the row itself hands out when it was published as named. */
      if (name === 'my_confessions') {
        return json(res, 200, confessions
          .filter((c) => c.author_id === 'u-me')
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
          .map((c) => ({
            id: c.id,
            content: c.content,
            status: c.status,
            created_at: c.created_at,
            post_as: c.post_as ?? null,
            author_name: c.author_name ?? null,
            author_department: c.author_department ?? null,
            named_author_id: namedAuthorId(c),
            media_url: c.media_url ?? null,
            media_type: c.media_type ?? null,
            expires_at: c.expires_at ?? null,
            poll_question: c.poll_question ?? null,
            poll_options: c.poll_options ?? null,
            poll_ends_at: c.poll_ends_at ?? null,
            pinned_at: c.pinned_at ?? null,
            archived_at: c.archived_at ?? null,
            comments_locked: c.comments_locked ?? false,
            deleted_at: c.deleted_at ?? null,
            deleted_by: c.deleted_by ?? null,
          })));
      }
      if (name === 'my_event_rsvps') {
        return json(res, 200, eventRsvps.filter((r) => r.user_id === 'u-me').map((r) => ({ event_id: r.event_id })));
      }
      if (name === 'event_rsvp_counts') {
        const ids = body?.p_events ?? [];
        return json(res, 200, ids.map((id) => ({
          event_id: id,
          going_count: eventRsvps.filter((r) => r.event_id === id).length,
        })));
      }
      if (name === 'toggle_event_rsvp') {
        const eid = body?.p_event;
        const idx = eventRsvps.findIndex((r) => r.event_id === eid && r.user_id === 'u-me');
        if (idx >= 0) eventRsvps.splice(idx, 1);
        else eventRsvps.push({ event_id: eid, user_id: 'u-me' });
        return json(res, 200, idx < 0);
      }
      if (name === 'list_personal_schedule') {
        return json(res, 200, personalSchedule.filter((r) => r.user_id === 'u-me'));
      }
      if (name === 'add_personal_schedule_entry') {
        const title = String(body?.p_title ?? '').trim();
        if (title.length < 2 || title.length > 140) return json(res, 400, { message: 'Title must be 2–140 characters.' });
        const id = crypto.randomUUID();
        personalSchedule.push({
          id,
          user_id: 'u-me',
          title,
          course_code: String(body?.p_course_code ?? '').trim(),
          kind: body?.p_kind || 'class',
          entry_date: body?.p_date,
          start_time: body?.p_start_time,
          end_time: body?.p_end_time || null,
          venue: String(body?.p_venue ?? '').trim(),
        });
        return json(res, 200, id);
      }
      if (name === 'delete_personal_schedule_entry') {
        const idx = personalSchedule.findIndex((r) => r.id === body?.p_id && r.user_id === 'u-me');
        if (idx >= 0) personalSchedule.splice(idx, 1);
        return json(res, 200, null);
      }
      if (name === 'check_own_entry') return json(res, 200, meFor());
      if (name === 'elevated_workspace_access') {
        return json(res, 200, ['founder', 'admin'].includes(persona));
      }
      if (name === 'founder_account') {
        return json(res, 200, ['founder', 'admin'].includes(persona) ? 'u-me' : null);
      }
      if (name === 'my_notification_preferences') return json(res, 200, { ...notificationPrefs });
      if (name === 'set_notification_preferences') {
        if (body?.p_push_enabled !== null && body?.p_push_enabled !== undefined) notificationPrefs.push_enabled = body.p_push_enabled;
        if (body?.p_notices !== null && body?.p_notices !== undefined) notificationPrefs.notices = body.p_notices;
        if (body?.p_chats !== null && body?.p_chats !== undefined) notificationPrefs.chats = body.p_chats;
        if (body?.p_moderation !== null && body?.p_moderation !== undefined) notificationPrefs.moderation = body.p_moderation;
        if (body?.p_clear_quiet_hours) { notificationPrefs.quiet_hours_start = null; notificationPrefs.quiet_hours_end = null; }
        else {
          if (body?.p_quiet_hours_start !== undefined) notificationPrefs.quiet_hours_start = body.p_quiet_hours_start;
          if (body?.p_quiet_hours_end !== undefined) notificationPrefs.quiet_hours_end = body.p_quiet_hours_end;
        }
        return json(res, 200, { ...notificationPrefs });
      }
      if (name === 'mark_notifications_read') {
        let changed = 0;
        for (const n of notifications) {
          if (!n.read_at && (!body?.p_ids || body.p_ids.includes(n.id))) {
            n.read_at = new Date().toISOString();
            changed += 1;
          }
        }
        return json(res, 200, changed);
      }
      if (name === 'notifications_unread_count') {
        return json(res, 200, notifications.filter((n) => !n.read_at).length);
      }
      if (name === 'notice_ack_state') {
        const ids = Array.isArray(body?.p_notices) ? body.p_notices : [];
        return json(res, 200, ids.map((id) => {
          const entry = noticeAckCounts[id] || { count: 0, mine: false };
          return { notice_id: id, acknowledged_count: entry.count, acknowledged_by_me: entry.mine };
        }));
      }
      if (name === 'acknowledge_notice') {
        const id = body?.p_notice;
        if (id) {
          const entry = noticeAckCounts[id] || { count: 0, mine: false };
          if (!entry.mine) { entry.mine = true; entry.count += 1; }
          noticeAckCounts[id] = entry;
          return json(res, 200, entry.count);
        }
        return json(res, 200, 0);
      }
      if (name === 'notifications_page') {
        return json(res, 200, notifications.filter((n) => n.user_id === 'u-me'));
      }
      if (name in rpcResults) return json(res, 200, typeof rpcResults[name] === 'function' ? rpcResults[name](body) : rpcResults[name]);
      return json(res, 200, null);
    }
    const table = rest;
    const source = TABLE[table];
    if (!source) return json(res, 200, []);
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (table === 'chats') {
        if (FAIL_CHATS) return json(res, 500, { message: 'injected chat load failure (MOCK_FAIL_CHATS)' });
        if (SLOW_CHATS_MS > 0) await new Promise((resolve) => setTimeout(resolve, SLOW_CHATS_MS));
      }
      /* 20261343 adds `and c.deleted_at is null` AHEAD of the three branches of
         can_read_confession(), which is what `confessions read` runs on, so a GET on
         this table returns no soft-deleted post for anyone — including the author,
         whose own feed is a feed and who must not keep seeing a post they deleted.
         The author's read of their own rows is the my_confessions RPC above, which
         does return deleted rows: Recently deleted (row 99) is the one screen that
         has to see them. */
      /* MOCK_NO_NAMED_AUTHOR simulates the project before 20261347 is applied:
         PostgREST answers a select that names a missing column with 42703, which is
         what the feed's fallback in supabaseService is written against. */
      if (table === 'confessions' && NO_NAMED_AUTHOR && String(url.searchParams.get('select') || '').includes('named_author_id')) {
        return json(res, 400, {
          code: '42703',
          message: 'column confessions.named_author_id does not exist',
          details: null, hint: null,
        });
      }
      if (table === 'confessions') {
        return json(res, 200, applyQuery(
          source()
            .filter((c) => !c.deleted_at)
            .map((c) => (NO_NAMED_AUTHOR ? { ...c } : { ...c, named_author_id: namedAuthorId(c) })),
          url
        ));
      }
      return json(res, 200, applyQuery(source(), url));
    }
    const single = (req.headers.accept || '').includes('vnd.pgrst.object');
    const result = handleMutation(table, body, req.method, url);
    if (result && result.__mockError) {
      // PostgREST renders a raised 42501 as HTTP 403 with the SQLSTATE in the
      // body, which is what supabase-js hands back as error.code.
      return json(res, 403, { message: result.__mockError, code: '42501', hint: 'mirrors 20261343' });
    }
    return json(res, req.method === 'POST' ? 201 : 200, single ? result : Array.isArray(result) ? result : [result].filter(Boolean));
  }

  /* ---- Realtime ---- */
  if (path.startsWith('/realtime/')) return json(res, 200, {});

  json(res, 404, { message: `mock: no route for ${req.method} ${path}` });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(
    `[mock-supabase] listening on http://127.0.0.1:${PORT} (persona: ${persona}, empty: ${EMPTY_ACCOUNT ? 'on' : 'off'}, slowChats: ${SLOW_CHATS_MS}ms, failChats: ${FAIL_CHATS ? 'on' : 'off'}, fixtureNow: ${new Date(FIXTURE_NOW).toISOString()})`
  );
});
