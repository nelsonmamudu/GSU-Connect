/**
 * Screenshot-only harness: mounts the rebuilt Academics, Notices and Campus
 * screens with fixture data, so the design can be reviewed without an approved
 * account (sign-in needs the deployed captcha). Not part of the app build.
 *
 *   /qa-harness/tabs.html?screen=notices&theme=dark
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import '../src/index.css';
import { MessageSquare, Megaphone, Compass, BookOpen, Plus, User as UserIcon } from 'lucide-react';
import { TabGlide } from '../src/components/ui/Glass';
import { AcademicsView } from '../src/components/AcademicsView';
import { AnnouncementsView } from '../src/components/AnnouncementsView';
import { CampusView } from '../src/components/CampusView';
import { ProfileView } from '../src/components/ProfileView';
import { FeedView } from '../src/components/FeedView';
import { RolesView } from '../src/components/RolesView';
import { ConfessionsView } from '../src/components/ConfessionsView';
import type { Announcement, AppUser, CampusConfession, DepartmentItem } from '../src/types';

const params = new URLSearchParams(window.location.search);
const screen = params.get('screen') || 'notices';

if (params.get('theme') === 'dark') {
  document.documentElement.classList.add('dark');
}

const departments: DepartmentItem[] = [
  { id: 'env-mgt', name: 'Environmental Management', faculty: 'Science', durationYears: 4 },
  { id: 'cs', name: 'Computer Science', faculty: 'Science', durationYears: 4 },
  { id: 'law', name: 'Law', faculty: 'Arts and Social Sciences', durationYears: 5 },
];

const user = {
  uid: 'qa-fixture-uid',
  fullName: 'Amina Bello Musa',
  idNumber: 'UG25/QAT/9101',
  idNumberNormalized: 'UG25QAT9101',
  accountType: 'student',
  faculty: 'Science',
  department: 'Environmental Management',
  level: '200',
  role: 'class_rep',
  email: 'ug25qat9101@gsu.edu.ng',
  status: 'approved',
  studyCourses: ['ENV 201', 'ENV 203', 'CSC 205'],
  studySpot: 'Library, 2nd floor',
  createdAt: null,
  updatedAt: null,
  lastSeen: null,
} as unknown as AppUser;

function stamp(minutesAgo: number) {
  const ms = Date.now() - minutesAgo * 60_000;
  return {
    toDate: () => new Date(ms),
    toMillis: () => ms,
    seconds: Math.floor(ms / 1000),
    nanoseconds: 0,
  } as never;
}

const photo =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f7a52"/><stop offset="1" stop-color="#45b184"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><text x="32" y="180" font-family="sans-serif" font-size="34" fill="#ffffff">Lecture Hall B · Block C</text><text x="32" y="222" font-family="sans-serif" font-size="20" fill="#cfeade">Photo attached to the notice</text></svg>`
  );

const notices: Announcement[] = [
  {
    id: 'n1',
    title: 'CSC 205 moves to Lecture Hall B for the rest of the semester',
    body: 'Starting Monday, all CSC 205 lectures hold in Lecture Hall B, Block C. The 8am slot is unchanged. Bring your course outline to the first session.',
    scope: 'Science',
    audienceKind: 'faculty',
    audienceValue: 'Science',
    authorId: 'fixture-2',
    authorName: 'Dr. E. Okafor',
    authorRole: 'lecturer',
    createdAt: stamp(42),
    expiresAt: stamp(-14 * 24 * 60),
    mediaUrl: photo,
    mediaType: 'image',
  },
  {
    id: 'n2',
    title: '200L Environmental Management: lab report deadline',
    body: 'Hard copies of the soil sampling report are due at the department office on Friday by 4pm. Late submissions lose 10 marks.',
    scope: '200 Level',
    audienceKind: 'level',
    audienceValue: '200',
    // Real rows carry these; the scoped checks read them, not the audience string.
    scopeTier: 'level',
    targetDepartment: 'Environmental Management',
    targetLevel: '200',
    authorId: 'qa-fixture-uid',
    authorName: 'Amina Bello Musa',
    authorRole: 'class_rep',
    createdAt: stamp(180),
    expiresAt: stamp(-30 * 24 * 60),
    mediaUrl: null,
    mediaType: null,
  },
  {
    id: 'n3',
    title: 'Second semester course registration closes Friday',
    body: 'Portal closes at 11:59pm. Students with outstanding fees should see the bursary before registering.',
    scope: 'All GSU',
    audienceKind: 'school',
    audienceValue: null,
    authorId: 'fixture-3',
    authorName: 'Registry Office',
    authorRole: 'faculty_admin',
    createdAt: stamp(400),
    expiresAt: stamp(-60 * 24 * 60),
    mediaUrl: 'https://example.com/registration-timetable.pdf',
    mediaType: 'pdf',
  },
  {
    id: 'n4',
    title: 'Departmental seminar: wetlands and urban drainage',
    body: 'Guest speaker from the State Ministry of Environment. Attendance counts toward your seminar score.',
    scope: 'Environmental Management',
    audienceKind: 'department',
    audienceValue: 'Environmental Management',
    authorId: 'fixture-4',
    authorName: 'Dept. of Environmental Management',
    authorRole: 'dept_admin',
    createdAt: stamp(1500),
    expiresAt: stamp(-14 * 24 * 60),
    mediaUrl: null,
    mediaType: null,
  },
];

const gists: CampusConfession[] = [
  {
    id: 'g1',
    category: 'Campus Gist',
    text: 'LT2 air conditioning is finally working. Miracles do happen.',
    status: 'approved',
    upvoteCount: 120,
    upvotedByMe: false,
    createdAt: stamp(180),
  },
  {
    id: 'g2',
    category: 'Lecture Hall',
    text: 'Does anyone have the CSC 305 slides from last week? The group chat link expired.',
    status: 'approved',
    upvoteCount: 34,
    upvotedByMe: false,
    createdAt: stamp(95),
  },
  {
    id: 'g3',
    category: 'Confession',
    text: 'The canteen jollof has changed hands. Verdict: better rice, worse stew.',
    status: 'approved',
    upvoteCount: 88,
    upvotedByMe: false,
    createdAt: stamp(30),
  },
];

function Placeholder({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-6 text-[13px] text-ink-muted">
      {label}
    </div>
  );
}

function Main() {
  if (screen === 'academics') {
    return (
      <AcademicsView
        currentUser={user}
        resourceCount={38}
        upcomingCount={4}
        gpa={() => <Placeholder label="GPA calculator" />}
        studyPartners={<Placeholder label="Study partners" />}
        repository={<Placeholder label="Past questions" />}
        timetable={<Placeholder label="Timetable" />}
      />
    );
  }

  if (screen === 'profile') {
    return (
      <ProfileView
        currentUser={user}
        theme={params.get('theme') === 'dark' ? 'dark' : 'light'}
        onToggleTheme={() => undefined}
      />
    );
  }

  if (screen === 'gist') {
    // Reported queue, open as the founder; the two reads it makes are stubbed by
    // the capture script so the unmask line has real shape.
    const admin = { ...user, role: 'founder', dbRole: 'founder' } as unknown as AppUser;
    return <ConfessionsView currentUser={admin} confessions={gists} isFounder />;
  }

  if (screen === 'roles') {
    // The Access tab is an admin screen; show it as the founder so the grant
    // control is visible, with one candidate to hand a role to.
    const admin = { ...user, role: 'founder', dbRole: 'founder' } as unknown as AppUser;
    return <RolesView currentUser={admin} candidates={[user]} />;
  }

  if (screen === 'feed') {
    return (
      <FeedView
        currentUser={user}
        announcements={notices}
        confessions={gists}
        onOpenNotices={() => undefined}
        onOpenGist={() => undefined}
      />
    );
  }

  if (screen === 'campus') {
    return (
      <CampusView
        currentUserId={user.uid}
        feed={<Placeholder label="Campus feed" />}
        directory={<Placeholder label="Directory" />}
        onOpenNotices={() => undefined}
        onOpenAcademics={() => undefined}
      />
    );
  }

  return (
    <AnnouncementsView
      currentUser={user}
      announcements={notices}
      departments={departments}
    />
  );
}

function Shell() {
  const tabs = [
    { id: 'feed', label: 'Feed', icon: Megaphone },
    { id: 'chats', label: 'Chats', icon: MessageSquare },
    { id: 'campus', label: 'Campus', icon: Compass },
    { id: 'profile', label: 'Me', icon: UserIcon },
  ];
  // Mirrors App.tsx: four destinations and the create action in column 2.
  const slots: (string | 'create')[] = ['feed', 'chats', 'create', 'campus', 'profile'];
  const idx =
    screen === 'feed' ? 0 : screen === 'chats' ? 1 : screen === 'profile' ? 4 : 3;
  return (
    <div className="min-h-screen app-shell flex flex-col bg-transparent">
      <header className="sticky top-0 z-20 flex px-3 pb-1 pt-2 sm:px-6">
        <div className="gx-capsule flex min-h-14 min-w-0 flex-1 items-center px-3.5">
          <h1 className="text-base font-bold text-ink sm:text-lg capitalize">{screen}</h1>
        </div>
      </header>
      <main className="page-enter mx-auto w-full max-w-6xl flex-1 px-3 py-4 pb-28 sm:px-6">
        <Main />
      </main>
      <nav aria-label="Primary navigation" className="gx-tabbar">
        <TabGlide index={idx} />
        {slots.map((slot) => {
          if (slot === 'create') {
            return (
              <button key="create" type="button" className="gx-tab relative min-w-0 text-on-brand">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-brand shadow-resting">
                  <Plus className="h-5 w-5" />
                </span>
                <span className="text-[12px] leading-none font-semibold">Create</span>
              </button>
            );
          }
          const t = tabs.find((entry) => entry.id === slot)!;
          const Icon = t.icon;
          const active =
            t.id === screen ||
            (t.id === 'campus' && (screen === 'notices' || screen === 'academics'));
          return (
            <button key={t.id} type="button" className={`gx-tab relative min-w-0 ${active ? 'text-brand' : 'text-ink-muted'}`}>
              <Icon className={`h-[21px] w-[21px] ${active ? 'fill-current' : ''}`} />
              <span className="text-[12px] leading-none font-semibold">{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Shell />);
