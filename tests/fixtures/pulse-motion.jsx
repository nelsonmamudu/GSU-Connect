import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/index.css';
import { applyDisplayPrefs } from '../../src/lib/displayPrefs';
import { PulseView } from '../../src/components/shell/PulseView';
import { ToastProvider } from '../../src/components/system/Toast';
import { GlassSheet } from '../../src/components/ui/Glass';

applyDisplayPrefs();

const me = {
  uid: 'fixture-a',
  fullName: 'Amina Bello',
  role: 'student',
  status: 'approved',
  level: '200',
  department: 'Environmental Management',
  blockedUsers: [],
};

const samplePost = {
  id: '00000000-0000-4000-8000-000000000011',
  category: 'General',
  text: 'Study group meets at 4 pm in LT 2.',
  status: 'approved',
  postAs: 'named',
  authorName: 'Ibrahim Sani',
  authorDepartment: 'Environmental Management',
  authorLevel: '200',
  upvoteCount: 3,
  upvotedByMe: false,
  createdAt: new Date().toISOString(),
};

const radarChat = {
  id: 'c-radar',
  name: 'ENV 201 · Environmental Science',
  type: 'department',
  department: 'Environmental Management',
  level: '200',
  radarStatus: 'moved',
  radarCourseCode: 'ENV 201',
  radarVenue: 'New Lecture Theatre 2',
  radarUpdatedAt: { toMillis: () => Date.now() },
};

function Fixture() {
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <main className="p-4">
      <button
        type="button"
        data-testid="open-sheet"
        className="gx-press min-h-[44px] rounded-full px-4"
        onClick={() => setSheetOpen(true)}
      >
        Open sheet
      </button>
      <GlassSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Motion test sheet">
        <div className="p-4">
          <button
            type="button"
            data-testid="close-sheet"
            className="gx-press min-h-[44px] rounded-full px-4"
            onClick={() => setSheetOpen(false)}
          >
            Close sheet
          </button>
        </div>
      </GlassSheet>
      <PulseView
        currentUser={me}
        chats={[radarChat]}
        announcements={[]}
        calendarEvents={[]}
        confessions={[samplePost]}
        approvedUsers={[me]}
        isFounder={false}
        hasMoreConfessions={false}
        loadingMoreConfessions={false}
        onLoadMoreConfessions={() => {}}
        composeIntent={null}
        momentAddNonce={0}
        onOpenChat={() => {}}
        onOpenNotice={() => {}}
        onOpenCalendar={() => {}}
        onExplore={() => {}}
      />
    </main>
  );
}

createRoot(document.getElementById('root')).render(<ToastProvider><Fixture /></ToastProvider>);
