import React, { useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Download,
  FileText,
  GraduationCap,
  MapPin,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  Pause,
  PenLine,
  Play,
  Plus,
  Search,
  Share,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Users,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import {
  Avatar,
  Verified,
  Tap,
  Nav,
  LargeTitle,
  Rows,
  Group,
  Row,
  Badge,
  Btn,
  Foot,
  Chips,
  Chip,
  Seg,
  Progress,
  Toggle,
  Field,
  Sheet,
  WarningTriangle,
  type Api,
} from './Campus12Base';
import { Page, L2, INK, FILL, CARD, SEP, ACC, RED, BLUE, ORANGE, GREEN, GOLD, INDIGO } from './Campus12ScreensA';
import { DsCloudUpload } from './system/icons';

/* ---------------- 356 · Past questions list ---------------- */

function PqList({ api }: { api: Api }) {
  const [chip, setChip] = useState('My courses');
  const all: [string, string, string, boolean, string][] = [
    ['CSC 301', 'Operating Systems', '12 papers', true, 'My courses'],
    ['MTH 201', 'Linear Algebra II', '9 papers', true, 'My courses'],
    ['GST 212', 'Entrepreneurship', '7 papers', false, '200L'],
    ['PHY 102', 'General Physics II', '15 papers', false, '300L'],
  ];
  const list = chip === 'My courses' ? all : all.filter((r) => r[3] || r[4] === chip);
  return (
    <Page tab>
      <Nav
        title="Past questions"
        onBack={api.back}
        right={
          <button type="button" className="c12-circle hit-44" style={{ background: 'none', width: 44, height: 44, color: ACC }} aria-label="Upload a paper" onClick={() => api.go('library-upload')}>
            <Upload size={22} aria-hidden="true" />
          </button>
        }
      />
      <Tap onClick={() => api.act('Search past questions')} style={{ margin: '0 16px', width: 'calc(100% - 32px)', height: 40, alignItems: 'center', gap: 8, borderRadius: 14, background: FILL, padding: '0 12px', fontSize: 17, color: L2 }} label="Course code or title">
        <Search size={18} aria-hidden="true" /> Course code or title
      </Tap>
      <div style={{ marginTop: 12 }}>
        <Chips>
          {['My courses', '200L', '300L', 'Verified'].map((c) => (
            <Chip key={c} on={chip === c} onClick={() => setChip(c)}>
              {c}
            </Chip>
          ))}
        </Chips>
      </div>
      <div style={{ marginTop: 8, padding: '0 16px' }}>
        {list.map(([c, n, p, v]) => (
          <Tap
            key={c}
            onClick={() => (c === 'CSC 301' ? api.go('pq-course') : api.go('pq-detail'))}
            style={{ alignItems: 'center', gap: 12, borderBottom: `1px solid ${SEP}`, padding: '14px 0' }}
            label={`${c} ${n}`}
          >
            <span style={{ display: 'flex', height: 48, width: 48, flex: '0 0 48px', alignItems: 'center', justifyContent: 'center', borderRadius: 14, background: 'rgba(88,86,214,0.15)', color: INDIGO }}>
              <FileText size={24} aria-hidden="true" />
            </span>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 16, fontWeight: 600, color: INK }}>
                {c} {v ? <Verified size={14} /> : null}
              </span>
              <span style={{ display: 'block', fontSize: 13, color: L2 }}>
                {n} · {p}
              </span>
            </span>
            <ChevronRight size={18} style={{ color: 'var(--c12-l3)' }} aria-hidden="true" />
          </Tap>
        ))}
      </div>
    </Page>
  );
}

/* ---------------- 357 · Past questions one course ---------------- */

function PqCourse({ api }: { api: Api }) {
  const rows: [string, string, boolean][] = [
    ['2025/26 · First semester', 'Verified', true],
    ['2024/25 · Second semester', 'Verified', true],
    ['2024/25 · First semester', 'Student upload', false],
    ['2023/24 · First semester', 'Verified', true],
  ];
  return (
    <Page tab>
      <Nav
        title="CSC 301"
        onBack={api.back}
        right={
          <button type="button" className="c12-circle hit-44" style={{ background: 'none', width: 44, height: 44, color: ACC }} aria-label="Upload a paper" onClick={() => api.go('library-upload')}>
            <Upload size={22} aria-hidden="true" />
          </button>
        }
      />
      <div style={{ padding: '0 20px 8px', fontSize: 13.5, color: L2 }}>Operating Systems · 9 papers · 4 verified</div>
      {rows.map(([t, v, ok]) => (
        <Tap
          key={t}
          onClick={() => api.go('pq-detail')}
          style={{ margin: '0 16px 10px', width: 'calc(100% - 32px)', alignItems: 'center', gap: 12, borderRadius: 20, background: CARD, padding: 14 }}
          label={t}
        >
          <span style={{ display: 'flex', height: 46, width: 46, flex: '0 0 46px', alignItems: 'center', justifyContent: 'center', borderRadius: 14, background: 'rgba(10,132,255,0.12)', color: BLUE }}>
            <FileText size={22} aria-hidden="true" />
          </span>
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontSize: 16, fontWeight: 600, color: INK }}>{t}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: L2 }}>
              {ok ? <BadgeCheck size={13} style={{ color: ACC }} aria-hidden="true" /> : null}
              {v}
            </span>
          </span>
          <ChevronRight size={18} style={{ color: 'var(--c12-l3)' }} aria-hidden="true" />
        </Tap>
      ))}
    </Page>
  );
}

/* ---------------- 358 · Past question answers ---------------- */

function PqAnswers({ api }: { api: Api }) {
  const [votes, setVotes] = useState<number[]>([24, 3]);
  const answers: [string, string, number][] = [
    ['Zainab Aliyu', 'Preemptive lets the OS take the CPU back (e.g. Round Robin). Non-preemptive lets a process run until it finishes or blocks (e.g. FCFS).', 0],
    ['Chidi Okafor', 'Preemptive uses interrupts…', 1],
  ];
  return (
    <Page>
      <Nav title="Question 3" onBack={api.back} />
      <div style={{ margin: '4px 16px 0', borderRadius: 20, background: CARD, padding: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: L2 }}>CSC 301 · 2025/26</div>
        <div style={{ marginTop: 4, fontSize: 16, lineHeight: 1.3, color: INK }}>
          Explain the difference between preemptive and non-preemptive scheduling with one example each.
        </div>
      </div>
      <div style={{ padding: '14px 20px 6px', fontSize: 14, fontWeight: 700, color: INK }}>2 answers</div>
      {answers.map(([name, text, i]) => (
        <div key={name} style={{ margin: '0 16px 10px', display: 'flex', gap: 12, borderRadius: 20, background: CARD, padding: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: L2 }}>
            <button type="button" aria-label={`Upvote ${name}`} onClick={() => setVotes((v) => v.map((x, k) => (k === i ? x + 1 : x)))} style={{ border: 0, background: 'none', padding: 0, color: L2, cursor: 'pointer', minHeight: 44, minWidth: 44 }}>
              <ChevronUp size={22} aria-hidden="true" />
            </button>
            <span style={{ fontSize: 14, fontWeight: 700, color: INK }}>{votes[i]}</span>
            <button type="button" aria-label={`Downvote ${name}`} onClick={() => setVotes((v) => v.map((x, k) => (k === i ? x - 1 : x)))} style={{ border: 0, background: 'none', padding: 0, color: L2, cursor: 'pointer', minHeight: 44, minWidth: 44 }}>
              <ChevronDown size={22} aria-hidden="true" />
            </button>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: INK }}>
              {name}
              {i === 0 ? (
                <span
                  className="c12-badge acc"
                  style={{ whiteSpace: 'normal', maxWidth: '100%', lineHeight: 1.25, alignItems: 'flex-start', padding: '3px 8px' }}
                >
                  <BadgeCheck size={12} style={{ flex: '0 0 12px', marginTop: 2 }} aria-hidden="true" />
                  <span style={{ minWidth: 0 }}>Marked correct · Dr. Abdullahi</span>
                </span>
              ) : null}
            </div>
            <div style={{ marginTop: 4, fontSize: 15, lineHeight: 1.3, color: INK }}>{text}</div>
          </div>
        </div>
      ))}
      <Foot>
        <Btn icon={PenLine} onClick={() => api.act('Write your answer')}>
          Write an answer
        </Btn>
      </Foot>
    </Page>
  );
}

/* ---------------- 359 · Past question detail ---------------- */

function PqDetail({ api }: { api: Api }) {
  const [votes, setVotes] = useState<number[]>([48, 21]);
  const answers: [string, string, boolean][] = [
    ['Amina Bello', 'Preemptive can interrupt a running process (Round Robin)…', true],
    ['Chidi Okafor', 'Non-preemptive: FCFS. The CPU runs until it finishes…', false],
  ];
  return (
    <Page>
      <Nav
        title="CSC 301 · 2023"
        onBack={api.back}
        right={<button type="button" className="c12-circle hit-44" style={{ background: 'none', width: 44, height: 44, color: ACC }} aria-label="Share" onClick={() => api.act('Opening share sheet…')}><Share size={22} aria-hidden="true" /></button>}
      />
      <div style={{ margin: '0 16px', borderRadius: 22, background: FILL, padding: 16, fontSize: 15, lineHeight: 1.3, color: INK }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: L2 }}>Question 2 · 10 marks</div>
        <div style={{ marginTop: 6 }}>Explain the difference between preemptive and non-preemptive scheduling. Give one algorithm for each.</div>
      </div>
      <div style={{ padding: '16px 20px 6px', fontSize: 15, fontWeight: 600, color: INK }}>Top answers</div>
      {answers.map(([name, text, v], i) => (
        <div key={name} style={{ margin: '0 16px 10px', display: 'flex', gap: 12, borderRadius: 20, background: CARD, padding: 14, boxShadow: `0 0 0 1px ${SEP}` }}>
          <button
            type="button"
            onClick={() => setVotes((x) => x.map((n, k) => (k === i ? n + 1 : n)))}
            aria-label={`Upvote ${name}`}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: ACC, border: 0, background: 'none', padding: 0, cursor: 'pointer', minHeight: 44, minWidth: 44 }}
          >
            <ChevronUp size={22} aria-hidden="true" />
            <b style={{ fontSize: 15 }}>{votes[i]}</b>
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: L2 }}>
              <Avatar name={name} size={20} /> {name} {v ? <Badge style={{ padding: '0 6px', fontSize: 9 }}>Verified</Badge> : null}
            </div>
            <div style={{ marginTop: 4, fontSize: 15, lineHeight: 1.3, color: INK }}>{text}</div>
          </div>
        </div>
      ))}
      <Rows>
        <Row icon={MessageSquare} color={INDIGO} title="All answers" chev onClick={() => api.go('pq-answers')} />
      </Rows>
      <div style={{ height: 20 }} />
    </Page>
  );
}

/* ---------------- 360 · GPA calculator ---------------- */

function GpaCalc({ api }: { api: Api }) {
  const rows: [string, string, string][] = [
    ['CSC 301', '3u', 'A'],
    ['MTH 201', '3u', 'B'],
    ['GST 212', '2u', 'A'],
    ['PHY 102', '4u', 'A'],
  ];
  return (
    <Page tab>
      <Nav
        title="GPA"
        onBack={api.back}
        right={
          <button type="button" className="c12-text-btn hit-44" onClick={() => api.go('gpa-result')}>
            Done
          </button>
        }
      />
      <div style={{ padding: '0 16px' }}>
        <Seg
          items={['This semester', 'Cumulative', 'Goal']}
          active={0}
          onChange={(i) => {
            if (i > 0) api.go('gpa-history');
          }}
        />
      </div>
      <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, padding: '8px 0' }}>
        <div style={{ position: 'relative', display: 'flex', height: 130, width: 130, alignItems: 'center', justifyContent: 'center' }}>
          <svg style={{ position: 'absolute', inset: 0 }} viewBox="0 0 130 130" aria-hidden="true">
            <circle cx="65" cy="65" r="56" stroke="var(--c12-fill)" strokeWidth="11" fill="none" />
            <circle cx="65" cy="65" r="56" stroke={ACC} strokeWidth="11" fill="none" strokeLinecap="round" strokeDasharray="352" strokeDashoffset="70" transform="rotate(-90 65 65)" />
          </svg>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1, color: INK }}>4.31</div>
            <div style={{ fontSize: 12, color: L2 }}>of 5.00</div>
          </div>
        </div>
      </div>
      <Rows>
        {rows.map(([c, u, g]) => (
          <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 12, borderTop: `1px solid ${SEP}`, padding: '12px 16px' }}>
            <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: INK }}>{c}</span>
            <span style={{ color: L2 }}>{u}</span>
            <span style={{ display: 'flex', height: 32, width: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 10, background: 'var(--c12-acc-soft)', fontSize: 16, fontWeight: 700, color: ACC }}>{g}</span>
          </div>
        ))}
        <Row icon={Plus} color="transparent" title={<span style={{ color: ACC }}>Add course</span>} onClick={() => api.go('gpa-add-course')} label="Add course" />
      </Rows>
      <div style={{ height: 20 }} />
    </Page>
  );
}

/* ---------------- 361 · GPA add course ---------------- */

function GpaAddCourse({ api }: { api: Api }) {
  const [grade, setGrade] = useState('A');
  return (
    <Page>
      <Nav
        title="Add course"
        onBack={api.back}
        right={
          <button type="button" className="c12-text-btn hit-44" style={{ fontWeight: 600 }} onClick={() => { api.act('Course saved'); api.back(); }}>
            Save
          </button>
        }
      />
      <div style={{ padding: '12px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Course" value="CSC 301" icon={BookOpen} focus />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Units" value="3" />
          <Field label="Grade" value={grade} />
        </div>
      </div>
      <div style={{ margin: '16px 20px 0', display: 'flex', gap: 8 }}>
        {['A', 'B', 'C', 'D', 'E', 'F'].map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGrade(g)}
            aria-pressed={grade === g}
            style={{
              display: 'flex', height: 44, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12,
              fontSize: 18, fontWeight: 700, border: 0, cursor: 'pointer', minWidth: 44,
              background: grade === g ? 'var(--c12-acc-fill)' : FILL,
              color: grade === g ? 'var(--c12-on-acc)' : INK,
            }}
          >
            {g}
          </button>
        ))}
      </div>
      <div style={{ marginTop: 20, padding: '0 20px' }}>
        <Btn v="gray" size="md" onClick={() => api.act('Course saved')}>
          Save course
        </Btn>
      </div>
    </Page>
  );
}

/* ---------------- 362 · GPA history ---------------- */

function GpaHistory({ api }: { api: Api }) {
  const bars: [number, string][] = [[3.6, '1.1'], [3.9, '1.2'], [4.0, '2.1'], [4.2, '2.2'], [4.3, '3.1'], [4.1, '3.2']];
  return (
    <Page>
      <Nav title="My GPA" onBack={api.back} />
      <div style={{ margin: '0 16px', display: 'flex', gap: 10 }}>
        {[['4.12', 'Cumulative'], ['4.50', 'Goal'], ['4.71', 'Needed next']].map(([v, l]) => (
          <button
            key={l}
            type="button"
            onClick={() => api.act(l === 'Goal' ? 'Editing goal target…' : l === 'Needed next' ? 'Next semester target…' : 'All semesters')}
            style={{ flex: 1, borderRadius: 18, background: FILL, padding: 12, textAlign: 'center', border: 0, cursor: 'pointer', minHeight: 44 }}
          >
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', color: INK }}>{v}</div>
            <div style={{ fontSize: 11.5, color: L2 }}>{l}</div>
          </button>
        ))}
      </div>
      <div style={{ margin: '12px 16px 0', borderRadius: 22, background: CARD, padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: L2 }}>GPA by semester</div>
        <div style={{ marginTop: 12, display: 'flex', height: 110, alignItems: 'flex-end', gap: 12 }}>
          {bars.map(([v, l], i) => (
            <div key={i} style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
              <div style={{ width: '100%', height: `${(v / 5) * 80}%`, borderRadius: '8px 8px 0 0', background: ACC }} />
              <span style={{ fontSize: 10, color: L2 }}>{l}</span>
            </div>
          ))}
        </div>
      </div>
      <Rows>
        <Row icon={GraduationCap} title="300L · First semester" right="4.30" chev onClick={() => api.go('gpa-calc')} />
        <Row icon={GraduationCap} title="200L · Second semester" right="4.20" chev onClick={() => api.go('gpa-calc')} />
        <Row icon={Share} color={BLUE} title="Share my GPA card" chev onClick={() => api.act('Opening share sheet…')} />
      </Rows>
      <div style={{ height: 20 }} />
    </Page>
  );
}

/* ---------------- 363 · GPA result ---------------- */

function GpaResult({ api }: { api: Api }) {
  return (
    <Page>
      <Nav title="Semester result" onBack={api.back} />
      <div style={{ margin: '12px 20px 0', borderRadius: 30, background: 'var(--brand-glow)', padding: 24, textAlign: 'center', color: '#fff' }}>
        <div style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.75)' }}>First semester · 200L</div>
        <div style={{ marginTop: 8, fontSize: 72, fontWeight: 900, lineHeight: 1 }}>4.62</div>
        <div style={{ fontSize: 16, color: 'rgba(255,255,255,0.85)' }}>GPA · First Class pace</div>
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 20, fontSize: 14 }}>
          <span>12 units</span>
          <span>3 A · 1 B</span>
          <span>CGPA 4.31</span>
        </div>
      </div>
      <Foot>
        <Btn icon={Share} onClick={() => api.act('Opening share sheet…')}>
          Share my result
        </Btn>
        <Btn v="gray" onClick={() => api.go('gpa-history')}>
          Save to semester history
        </Btn>
      </Foot>
    </Page>
  );
}

/* ---------------- 364 · Study Library home ---------------- */

function LibraryHome({ api }: { api: Api }) {
  const [course, setCourse] = useState('All courses');
  const [seg, setSeg] = useState(0);
  const files: [string, string, string, boolean, string][] = [
    ['CSC 201 · Arrays & Pointers', 'Lecture notes · 24 pages', 'Dr. Abdullahi', true, '1.2k'],
    ['MTH 201 · Eigenvalues summary', 'Study guide · 9 pages', 'Amina B. · class rep', false, '864'],
    ['STA 211 · 2023/24 exam', 'Past question · with answers', 'Hauwa Y.', false, '2.1k'],
    ['GST 212 · Pitch deck template', 'Slides · 18 slides', 'Entrepreneurship Dept', true, '640'],
  ];
  return (
    <Page tab style={{ height: '100dvh', overflow: 'hidden', paddingBottom: 0 }}>
      <LargeTitle right={<button type="button" className="c12-circle hit-44" aria-label="My files" onClick={() => api.go('library-mine')}><Bookmark size={20} aria-hidden="true" /></button>}>
        Study Library
      </LargeTitle>
      <div style={{ padding: '0 16px' }}>
        <div className="c12-search rounded" style={{ margin: 0 }}>
          <Search aria-hidden="true" />
          <input aria-label="Search notes, courses, past questions" placeholder="Search notes, courses, past questions" />
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <Chips>
          {['All courses', 'CSC 201', 'MTH 201', 'STA 211', 'GST 212'].map((c) => (
            <Chip
              key={c}
              on={course === c}
              onClick={() => {
                setCourse(c);
                if (c !== 'All courses') api.go('library-states');
              }}
            >
              {c}
            </Chip>
          ))}
        </Chips>
      </div>
      <div style={{ marginTop: 12, padding: '0 16px' }}>
        <Seg
          items={['Notes', 'Past Qs', 'Slides', 'Books']}
          active={seg}
          onChange={(i) => {
            setSeg(i);
            if (i === 1) api.go('pq-list');
          }}
        />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', marginTop: 12, padding: '0 16px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {files.map(([t, s, by, ver, d]) => (
          <Tap
            key={t}
            onClick={() => api.go('book-detail')}
            style={{ alignItems: 'center', gap: 12, borderRadius: 20, background: FILL, padding: 12 }}
            label={t}
          >
            <span style={{ display: 'flex', height: 52, width: 44, flex: '0 0 44px', alignItems: 'center', justifyContent: 'center', borderRadius: 10, background: 'linear-gradient(135deg,#ff9f0a,#ff453a)', color: '#fff' }}>
              <FileText size={22} aria-hidden="true" />
            </span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t}</span>
              <span style={{ display: 'block', fontSize: 12.5, color: L2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: L2 }}>
                {by} {ver ? <Verified size={12} /> : null}
              </span>
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 11, color: L2 }}>
              <Download size={16} aria-hidden="true" />
              {d}
            </span>
          </Tap>
        ))}
      </div>
      <div style={{ position: 'relative', height: 156, flex: '0 0 156px' }}>
        <button
          type="button"
          className="hit-44"
          onClick={() => api.go('library-upload')}
          style={{ position: 'absolute', right: 20, bottom: 96, display: 'flex', height: 54, alignItems: 'center', gap: 8, borderRadius: 999, background: 'var(--c12-acc-fill)', padding: '0 20px', fontSize: 16, fontWeight: 600, color: 'var(--c12-on-acc)', border: 0, cursor: 'pointer', boxShadow: '0 12px 24px rgba(0,135,90,0.25)' }}
        >
          <Upload size={20} aria-hidden="true" /> Upload
        </button>
      </div>
    </Page>
  );
}

/* ---------------- 365 · Material detail ---------------- */

function BookDetail({ api }: { api: Api }) {
  return (
    <Page>
      <Nav
        title=""
        onBack={api.back}
        right={<CircleBtnEllipsis onClick={() => api.act('Report this material')} />}
      />
      <div style={{ margin: '0 auto', display: 'flex', height: 250, width: 184, flexDirection: 'column', borderRadius: 14, background: '#fff', padding: 16, color: '#000', boxShadow: '0 12px 30px rgba(0,0,0,0.18)', outline: '1px solid rgba(0,0,0,0.1)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#00875a' }}>CSC 201</div>
        <div style={{ marginTop: 4, fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>Arrays & Pointers</div>
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[90, 80, 95, 60, 85, 70, 88, 40].map((w, i) => (
            <div key={i} style={{ height: 5, borderRadius: 999, background: 'rgba(0,0,0,0.12)', width: `${w}%` }} />
          ))}
        </div>
      </div>
      <div style={{ padding: '16px 24px 0', textAlign: 'center' }}>
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', color: INK }}>Arrays & Pointers</div>
        <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 14, color: L2 }}>
          Dr. Abdullahi <Verified size={13} /> · Lecturer-checked · PDF · 3.2 MB
        </div>
      </div>
      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 24, textAlign: 'center' }}>
        {[['1.2k', 'downloads'], ['4.8', 'rating'], ['24', 'pages']].map(([v, l]) => (
          <div key={l}>
            <div style={{ fontSize: 18, fontWeight: 700, color: INK }}>{v}</div>
            <div style={{ fontSize: 12, color: L2 }}>{l}</div>
          </div>
        ))}
      </div>
      <Rows>
        <Row icon={Bookmark} color="#007aff" title="Save to collection" chev onClick={() => api.act('Saved to your collection')} />
        <Row icon={Share} color="#34c759" title="Share to class chat" chev onClick={() => api.act('Opening share sheet…')} />
        <Row icon={MessageCircle} color="#ff9500" title="Ask uploader a question" chev onClick={() => api.act('Starting a chat with Dr. Abdullahi…')} />
      </Rows>
      <Foot>
        <Btn icon={Download} onClick={() => api.go('library-mine')}>
          Download · 3.2 MB
        </Btn>
      </Foot>
    </Page>
  );
}

function CircleBtnEllipsis({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="c12-circle hit-44" style={{ width: 44, height: 44 }} aria-label="More options" onClick={onClick}>
      <MoreHorizontal size={22} aria-hidden="true" />
    </button>
  );
}

/* ---------------- 366 · Upload study material ---------------- */

function LibraryUpload({ api }: { api: Api }) {
  const [type, setType] = useState(0);
  return (
    <Page>
      <Nav title="Upload" onBack={api.back} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '8px 20px 0' }}>
        <Field label="File" value="CSC201_Pointers_notes.pdf" icon={FileText} right={<span style={{ fontSize: 13, color: ACC }}>Change</span>} />
        <Field label="Course" value="CSC 201 · Computer Programming II" icon={BookOpen} />
        <div>
          <div className="c12-field-label">Type</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {['Lecture notes', 'Slides', 'Past question', 'Textbook', 'Assignment'].map((t, i) => (
              <Chip key={t} on={type === i} onClick={() => setType(i)}>
                {t}
              </Chip>
            ))}
          </div>
        </div>
        <Field label="Session" value="2024/2025 · 1st semester" />
      </div>
      <div style={{ margin: '16px 20px 0', display: 'flex', gap: 10, borderRadius: 18, background: 'rgba(245,163,0,0.12)', padding: 14, fontSize: 13, lineHeight: 1.3, color: INK }}>
        <WarningTriangle size={18} style={{ flex: '0 0 18px', color: GOLD }} />
        <span>Only upload material you made or have permission to share. Don’t upload paid textbooks or exam leaks before the exam is done.</span>
      </div>
      <Foot>
        <Btn onClick={() => api.go('library-upload-done')}>Upload for review</Btn>
      </Foot>
    </Page>
  );
}

/* ---------------- 367 · Upload sent ---------------- */

function LibraryUploadDone({ api }: { api: Api }) {
  return (
    <Page>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '96px 24px 0', textAlign: 'center' }}>
        <div style={{ display: 'flex', height: 104, width: 104, alignItems: 'center', justifyContent: 'center', borderRadius: 30, background: 'linear-gradient(160deg,#17c98a,#00875a)', color: '#fff', boxShadow: '0 10px 24px rgba(0,135,90,0.28)' }}>
          <DsCloudUpload size={51} strokeWidth={2} aria-hidden="true" />
        </div>
        <div style={{ marginTop: 20, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: INK }}>Thanks, it’s in review</div>
        <div style={{ marginTop: 8, fontSize: 15, lineHeight: 1.35, color: L2 }}>Usually live within an hour. You’ll get a notification and +10 contributor points.</div>
      </div>
      <Foot>
        <Btn onClick={() => api.go('library-mine')}>See my uploads</Btn>
        <Btn v="gray" onClick={() => api.go('library-home')}>
          Back to Study Library
        </Btn>
      </Foot>
    </Page>
  );
}

/* ---------------- 368 · My files ---------------- */

function LibraryMine({ api }: { api: Api }) {
  const [tab, setTab] = useState(0);
  return (
    <Page tab>
      <Nav title="My files" onBack={api.back} />
      <div style={{ padding: '0 16px' }}>
        <Seg items={['Uploads', 'Downloads']} active={tab} onChange={setTab} />
      </div>
      {tab === 0 ? (
        <>
          <Group header="Uploads">
            <Row icon={FileText} color="#ff9500" title="Arrays & Pointers" sub="Live · 312 downloads" right={<Badge tone="acc">Live</Badge>} chev onClick={() => api.go('book-detail')} />
            <Row icon={FileText} color="#ff9500" title="MTH 201 cheat-sheet" sub="In review" right={<Badge tone="gold">Review</Badge>} chev onClick={() => api.go('book-detail')} />
            <Row icon={FileText} color="#ff9500" title="Old STA 211 paper" sub="Removed · duplicate" right={<Badge tone="red">Removed</Badge>} chev onClick={() => api.go('book-detail')} />
          </Group>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 20px 6px' }}>
            <span style={{ fontSize: 13, color: L2 }}>Downloaded for offline</span>
            <button type="button" className="c12-text-btn hit-44" style={{ fontSize: 13, minHeight: 44 }} onClick={() => api.go('offline-files')}>
              Manage
            </button>
          </div>
          <Rows style={{ marginTop: 0 }}>
            <Row icon={FileText} color="#007aff" title="Eigenvalues summary" sub="9 pages · 1.1 MB" right={<WifiOff size={16} aria-hidden="true" />} chev onClick={() => api.go('book-detail')} />
          </Rows>
        </>
      ) : (
        <Group header="Downloaded for offline">
          <Row icon={FileText} color="#007aff" title="Eigenvalues summary" sub="9 pages · 1.1 MB" right={<WifiOff size={16} aria-hidden="true" />} chev onClick={() => api.go('book-detail')} />
          <Row icon={FileText} color="#007aff" title="CSC301_Week5.pdf" sub="2.4 MB" right={<WifiOff size={16} aria-hidden="true" />} chev onClick={() => api.go('book-detail')} />
        </Group>
      )}
      <div style={{ height: 20 }} />
    </Page>
  );
}

/* ---------------- 369 · Offline files ---------------- */

function OfflineFiles({ api }: { api: Api }) {
  const [files, setFiles] = useState([
    ['CSC301_Week5.pdf', '2.4 MB'],
    ['MTH201 Past Qs 2025.pdf', '6.1 MB'],
  ]);
  return (
    <Page>
      <Nav title="Downloaded files" onBack={api.back} />
      <div style={{ margin: '8px 16px 0', borderRadius: 22, background: CARD, padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', color: INK }}>184 MB</div>
          <div style={{ fontSize: 13, color: L2 }}>of 500 MB limit</div>
        </div>
        <div style={{ marginTop: 8 }}>
          <Progress v={0.37} />
        </div>
      </div>
      <Rows>
        {files.length ? (
          files.map(([t, s]) => (
            <Row
              key={t}
              icon={FileText}
              color="#ff3b30"
              title={t}
              sub={s}
              right={
                <button
                  type="button"
                  aria-label={`Remove ${t}`}
                  onClick={() => {
                    setFiles((x) => x.filter((f) => f[0] !== t));
                    api.act('Removed from this phone');
                  }}
                  style={{ border: 0, background: 'none', color: RED, cursor: 'pointer', minHeight: 44, minWidth: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Trash2 size={19} aria-hidden="true" />
                </button>
              }
            />
          ))
        ) : (
          <div style={{ padding: '18px 16px', fontSize: 14, color: L2 }}>No downloads on this phone.</div>
        )}
      </Rows>
      <div style={{ padding: '16px 20px 0' }}>
        <Btn v="danger" onClick={() => { setFiles([]); api.act('All downloads removed'); }}>
          Remove all downloads
        </Btn>
      </div>
    </Page>
  );
}

/* ---------------- 370 · Focus timer ---------------- */

function FocusTimer({ api }: { api: Api }) {
  const [mins, setMins] = useState(0);
  return (
    <Page dark>
      <div className="c12-nav">
        <div className="c12-nav-l">
          <button type="button" onClick={api.back} aria-label="Close" className="hit-44" style={{ display: 'flex', height: 40, width: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 999, border: 0, background: 'rgba(255,255,255,0.12)', color: '#fff', cursor: 'pointer' }}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="c12-nav-c" aria-hidden="true">
          <div className="c12-nav-t" style={{ color: '#fff' }}>Focus</div>
        </div>
        <div className="c12-nav-r" />
      </div>
      <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ position: 'relative', display: 'flex', height: 270, width: 270, alignItems: 'center', justifyContent: 'center' }}>
          <svg style={{ position: 'absolute', inset: 0 }} viewBox="0 0 270 270" aria-hidden="true">
            <circle cx="135" cy="135" r="124" stroke="var(--c12-fill2)" strokeWidth="12" fill="none" />
            <circle cx="135" cy="135" r="124" stroke="#30d158" strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray="779" strokeDashoffset="260" transform="rotate(-90 135 135)" />
          </svg>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 64, fontWeight: 300, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', color: '#fff' }}>16:42</div>
            <div style={{ fontSize: 15, color: L2 }}>Studying MTH 201</div>
          </div>
        </div>
      </div>
      <div style={{ marginTop: 40, display: 'flex', justifyContent: 'center', gap: 12 }}>
        {['25 min', '45 min', '60 min'].map((c, i) => (
          <button key={c} type="button" onClick={() => setMins(i)} aria-pressed={mins === i} style={{ display: 'inline-flex', height: 38, alignItems: 'center', borderRadius: 999, padding: '0 16px', border: 0, fontSize: 15, fontWeight: 600, cursor: 'pointer', background: mins === i ? '#fff' : 'rgba(255,255,255,0.12)', color: mins === i ? '#111' : '#fff' }}>
            {c}
          </button>
        ))}
      </div>
      <Foot>
        <Btn onClick={() => api.go('focus-states')} icon={Pause}>
          Pause
        </Btn>
        <Btn v="gray" icon={Users} onClick={() => api.go('focus-states')}>
          Study with a friend
        </Btn>
      </Foot>
    </Page>
  );
}

/* ---------------- 371 · Focus states ---------------- */

function FocusStates({ api }: { api: Api }) {
  return (
    <Page tab>
      <Nav title="Focus" onBack={api.back} />
      <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center' }}>
        <div style={{ position: 'relative', display: 'flex', height: 210, width: 210, alignItems: 'center', justifyContent: 'center', borderRadius: 999 }}>
          <svg style={{ position: 'absolute', inset: 0 }} viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" stroke="var(--c12-fill)" strokeWidth="5" fill="none" />
            <circle cx="50" cy="50" r="46" stroke={ACC} strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="289" strokeDashoffset="120" transform="rotate(-90 50 50)" opacity="0.45" />
          </svg>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 44, fontWeight: 700, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em', color: INK }}>14:32</div>
            <div style={{ fontSize: 13, color: L2 }}>Paused</div>
          </div>
        </div>
      </div>
      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 10 }}>
        <Btn size="md" nofull icon={Play} onClick={() => api.act('Resumed')}>
          Resume
        </Btn>
        <Btn size="md" v="danger" nofull onClick={() => api.act('Stopped. 10 min counted')}>
          Stop early
        </Btn>
      </div>
      <Rows>
        <Row
          avatar={<Avatar name="Hauwa Yusuf" size={36} />}
          title="Focusing with Hauwa"
          sub="Both timers in sync · 14:32"
          right={<Badge tone="acc">Live</Badge>}
        />
        <Row
          icon={Sparkles}
          color="var(--c12-orange)"
          title="Finished: 45 min · +20 pts"
          sub="Streak 4 days · Daily goal 80%"
        />
      </Rows>
    </Page>
  );
}

/* ---------------- 372 · Deals list ---------------- */

function DealsList({ api }: { api: Api }) {
  const [chip, setChip] = useState('All');
  const deals: [string, string, string, string][] = [
    ['Mama Put Kitchen', '15% off · 300m', 'Food', 'p1'],
    ['Print & Copy Hub', 'Free binding · 150m', 'Printing', 'p2'],
    ['Glow Salon', '10% off · 1.1 km', 'Beauty', 'p3'],
  ];
  const list = chip === 'All' ? deals : deals.filter((d) => d[2] === chip);
  return (
    <Page tab>
      <Nav title="Deals near you" onBack={api.back} />
      <Chips>
        {['All', 'Food', 'Printing', 'Beauty', 'Tech'].map((c) => (
          <Chip key={c} on={chip === c} onClick={() => setChip(c)}>
            {c}
          </Chip>
        ))}
      </Chips>
      <div style={{ marginTop: 12, padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {list.map(([t, s, c, ph]) => (
          <Tap key={t} onClick={() => api.go('deal-states')} style={{ gap: 12, borderRadius: 22, background: FILL, padding: 10 }} label={t}>
            <span className={`c12-photo ${ph}`} style={{ display: 'block', height: 84, width: 84, flex: '0 0 84px', borderRadius: 16 }} aria-hidden="true" />
            <span style={{ flex: 1, padding: '4px 0' }}>
              <Badge tone="blue">{c}</Badge>
              <span style={{ display: 'block', marginTop: 4, fontSize: 16, fontWeight: 600, color: INK }}>{t}</span>
              <span style={{ display: 'block', fontSize: 13, color: L2 }}>{s}</span>
            </span>
          </Tap>
        ))}
      </div>
      <Tap onClick={() => api.act('Opening partner sign-up…')} style={{ margin: '16px 16px 0', width: 'calc(100% - 32px)', alignItems: 'center', gap: 12, borderRadius: 22, background: 'linear-gradient(120deg,#f5a300,#b87400)', padding: 16, color: '#fff' }} label="Own a business near GSU?">
        <ShoppingBag size={26} aria-hidden="true" />
        <span style={{ flex: 1 }}>
          <span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>Own a business near GSU?</span>
          <span style={{ display: 'block', fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>Reach 12,000 students. Become a partner.</span>
        </span>
        <ChevronRight size={20} aria-hidden="true" />
      </Tap>
    </Page>
  );
}

/* ---------------- 373 · Deal states ---------------- */

function DealStates({ api }: { api: Api }) {
  return (
    <Page>
      <Nav title="Mama Put Kitchen" onBack={api.back} />
      <div style={{ margin: '8px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ borderRadius: 22, background: 'var(--c12-acc-soft)', padding: 20, textAlign: 'center' }}>
          <CheckCircle2 size={34} style={{ color: ACC }} aria-hidden="true" />
          <div style={{ marginTop: 8, fontSize: 18, fontWeight: 700, color: INK }}>You already used this deal</div>
          <div style={{ fontSize: 14, color: L2 }}>Redeemed on Tue 10 Mar at 1:14 PM</div>
          <Btn size="sm" v="tint" nofull style={{ margin: '12px auto 0' }} onClick={() => api.go('deals-list')}>
            See similar deals
          </Btn>
        </div>
        <div style={{ borderRadius: 22, background: FILL, padding: 20, textAlign: 'center' }}>
          <XCircle size={34} style={{ color: L2 }} aria-hidden="true" />
          <div style={{ marginTop: 8, fontSize: 18, fontWeight: 700, color: INK }}>This offer has ended</div>
          <div style={{ fontSize: 14, color: L2 }}>Jollof Thursday ended on Fri 6 Mar</div>
          <Btn size="sm" v="tint" nofull style={{ margin: '12px auto 0' }} onClick={() => api.go('deals-list')}>
            See similar deals
          </Btn>
        </div>
      </div>
    </Page>
  );
}

/* ---------------- 374 · Campus map ---------------- */

function CampusMap({ api }: { api: Api }) {
  return (
    <Page tab>
      <div style={{ position: 'absolute', inset: '0 0 0', top: 54, background: '#e7efe5' }} aria-hidden="true">
        <svg viewBox="0 0 390 790" style={{ height: '100%', width: '100%' }}>
          <path d="M-10 200 L400 260" stroke="#fff" strokeWidth="18" opacity="0.9" />
          <path d="M120 -10 L180 800" stroke="#fff" strokeWidth="14" opacity="0.9" />
          <path d="M-10 560 L400 520" stroke="#fff" strokeWidth="12" opacity="0.9" />
          <rect x="190" y="290" width="120" height="90" rx="14" fill="#cfe0cc" />
          <rect x="30" y="300" width="70" height="120" rx="14" fill="#cfe0cc" />
          <rect x="220" y="60" width="130" height="80" rx="14" fill="#cfe0cc" />
          <path d="M150 650 L150 540 L240 520 L260 330" stroke="#007aff" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray="1 12" />
          <circle cx="150" cy="650" r="9" fill="#007aff" stroke="#fff" strokeWidth="4" />
          <circle cx="260" cy="330" r="13" fill="#ff3b30" stroke="#fff" strokeWidth="4" />
        </svg>
        <div style={{ position: 'absolute', left: 205, top: 395, borderRadius: 999, background: '#fff', padding: '4px 10px', fontSize: 12, fontWeight: 700, color: '#000', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>LT2</div>
      </div>
      <div style={{ position: 'absolute', inset: 'auto 12px 110px', borderRadius: 26, background: 'var(--bar)', padding: 16, boxShadow: '0 12px 30px rgba(0,0,0,0.18)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', height: 44, width: 44, flex: '0 0 44px', alignItems: 'center', justifyContent: 'center', borderRadius: 14, background: RED, color: '#fff' }}>
            <MapPin size={22} aria-hidden="true" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 600, color: INK }}>Lecture Theatre 2</div>
            <div style={{ fontSize: 13, color: L2 }}>4 min walk · 320 m</div>
          </div>
          <Btn size="md" nofull icon={Compass} onClick={() => api.act('Opening directions…')}>
            Go
          </Btn>
        </div>
      </div>
    </Page>
  );
}

/* ---------------- 375 · Map places ---------------- */

function MapPlaces({ api }: { api: Api }) {
  const [place, setPlace] = useState('University Library');
  const pins: [number, number, string, string][] = [
    [110, 150, 'var(--c12-red)', 'Lecture Theatre 2'],
    [250, 300, 'var(--c12-blue)', 'University Library'],
    [150, 400, 'var(--c12-orange)', 'Student Affairs'],
  ];
  return (
    <Page tab>
      <div style={{ position: 'relative', height: '100%', minHeight: 'calc(100dvh - 0px)', background: '#dfeee4', paddingBottom: 96 }}>
        <svg style={{ position: 'absolute', inset: 0, height: '100%', width: '100%' }} viewBox="0 0 390 700" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 260 C100 230 200 330 390 250" stroke="#fff" strokeWidth="16" fill="none" />
          <path d="M200 0 V700" stroke="#fff" strokeWidth="10" />
        </svg>
        <div style={{ position: 'absolute', inset: '40px 16px auto', display: 'flex', height: 44, alignItems: 'center', gap: 8, borderRadius: 999, background: CARD, padding: '0 16px', fontSize: 16, color: L2, boxShadow: '0 10px 24px rgba(0,0,0,0.12)' }}>
          <Search size={18} aria-hidden="true" />
          <span style={{ color: '#6b6b6b' }}>{place}</span>
        </div>
        {pins.map(([x, y, c, name]) => (
          <button
            key={name}
            type="button"
            onClick={() => setPlace(name)}
            aria-label={name}
            style={{ position: 'absolute', left: x, top: y, border: 0, background: 'none', color: c, cursor: 'pointer', minHeight: 44, minWidth: 44, padding: 0 }}
          >
            <MapPin size={36} fill="currentColor" aria-hidden="true" />
          </button>
        ))}
        <span style={{ position: 'absolute', left: 200, top: 360, height: 18, width: 18, borderRadius: 999, border: '3px solid #fff', background: BLUE, boxShadow: '0 4px 10px rgba(0,0,0,0.2)' }} aria-hidden="true" />
        <div style={{ position: 'absolute', inset: 'auto 12px 96px', borderRadius: 26, background: CARD, padding: 16, boxShadow: '0 16px 40px rgba(0,0,0,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: INK }}>{place}</div>
              <div style={{ fontSize: 13, color: L2 }}>Open · 8:00 AM – 10:00 PM · 120 m</div>
            </div>
            <Btn size="md" nofull icon={Compass} onClick={() => api.act('Opening directions…')}>
              Go
            </Btn>
          </div>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <Badge tone="gray">Quiet floor 3</Badge>
            <Badge tone="gray">Wi-Fi</Badge>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ---------------- 378 · Library states ---------------- */

function LibraryStates({ api }: { api: Api }) {
  const [tab, setTab] = useState(0);
  const [menu, setMenu] = useState(false);
  return (
    <Page tab>
      <Nav title="CSC 301" backLabel="Library" onBack={api.back} />
      <div style={{ padding: '0 16px' }}>
        <Seg items={['Notes', 'Past Qs', 'Slides', 'Books']} active={tab} onChange={setTab} />
      </div>
      {tab === 2 ? (
        <div className="c12-empty" style={{ marginTop: 40 }}>
          <Search size={30} style={{ color: 'var(--c12-l3)' }} aria-hidden="true" />
          <div style={{ marginTop: 4, fontSize: 16, fontWeight: 700, color: INK }}>No slides for CSC 301 yet</div>
          <Btn nofull size="sm" style={{ margin: '8px auto 0' }} onClick={() => api.go('library-upload')}>
            Upload the first one
          </Btn>
        </div>
      ) : (
        <>
          <Rows>
            <Row
              icon={FileText}
              color={BLUE}
              title="OS notes · Chapter 3"
              sub="By you · 1.1 MB · 42 downloads"
              right={<MoreHorizontal size={20} aria-hidden="true" />}
              onClick={() => setMenu(true)}
              label="OS notes · Chapter 3"
            />
            <Row
              icon={FileText}
              color={RED}
              title="Scheduling cheat sheet"
              sub="Removed · Copyright"
              right={<Badge tone="red">Removed</Badge>}
            />
          </Rows>
          <div style={{ margin: '12px 16px 0', borderRadius: 18, background: FILL, padding: 16, fontSize: 14, lineHeight: 1.35, color: INK }}>
            <b>Why it was removed:</b> it contained pages from a published textbook. You can upload your own notes or appeal.
          </div>
        </>
      )}
      {menu ? (
        <Sheet title="OS notes · Chapter 3" onClose={() => setMenu(false)}>
          <Rows style={{ margin: '8px 0 0' }}>
            <Row icon={PenLine} color={BLUE} title="Edit" onClick={() => { setMenu(false); api.act('Editing your file…'); }} />
            <Row icon={Trash2} color={RED} title="Delete" onClick={() => { setMenu(false); api.act('File deleted'); }} />
          </Rows>
          <div style={{ height: 14 }} />
        </Sheet>
      ) : null}
    </Page>
  );
}

/* ---------------- 379 · Timetable exams ---------------- */

function TimetableExams({ api }: { api: Api }) {
  const exams: [string, string, string, string, string][] = [
    ['12 Jan', 'CSC 301', 'Operating Systems', '9:00 AM · Hall A · Seat 112', '24 days'],
    ['15 Jan', 'MTH 201', 'Linear Algebra II', '9:00 AM · LT5', '27 days'],
    ['15 Jan', 'GST 212', 'Entrepreneurship', '10:00 AM · Hall B', '27 days'],
  ];
  return (
    <Page tab>
      <Nav
        title="Exams"
        onBack={api.back}
        right={
          <button type="button" className="c12-circle hit-44" style={{ background: 'none', width: 44, height: 44, color: ACC }} aria-label="Add to calendar" onClick={() => api.act('Added to your phone calendar')}>
            <CalendarDays size={22} aria-hidden="true" />
          </button>
        }
      />
      <div style={{ padding: '0 16px' }}>
        <Seg
          items={['Day', 'Week', 'Exams']}
          active={2}
          onChange={(i) => {
            if (i === 0) api.go('timetable-day');
            if (i === 1) api.go('timetable-week');
          }}
        />
      </div>
      <Tap onClick={() => api.go('exam-clash')} style={{ margin: '12px 16px 0', width: 'calc(100% - 32px)', alignItems: 'center', gap: 8, borderRadius: 14, background: 'rgba(245,163,0,0.15)', padding: '10px 12px', fontSize: 14, fontWeight: 600, color: GOLD }} label="Resolve exam clash">
        <WarningTriangle size={17} />
        <span style={{ flex: 1 }}>MTH 201 and GST 212 clash on 15 Jan. Tap to resolve.</span>
      </Tap>
      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12, padding: '0 16px' }}>
        {exams.map(([d, c, n, v, k]) => (
          <div key={c} style={{ display: 'flex', gap: 12, borderRadius: 22, background: FILL, padding: 14 }}>
            <div style={{ display: 'flex', width: 54, flex: '0 0 54px', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: 16, background: CARD, padding: '8px 0' }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: RED }}>{d.split(' ')[1]}</div>
              <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1, color: INK }}>{d.split(' ')[0]}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: INK }}>
                {c} · {n}
              </div>
              <div style={{ fontSize: 13, color: L2 }}>{v}</div>
            </div>
            <Badge tone="gray">{k}</Badge>
          </div>
        ))}
      </div>
      <div style={{ height: 24 }} />
    </Page>
  );
}


export const CAMPUS12_SCREENS_B: Record<string, React.FC<{ api: Api }>> = {
  'pq-list': PqList,
  'pq-course': PqCourse,
  'pq-answers': PqAnswers,
  'pq-detail': PqDetail,
  'gpa-calc': GpaCalc,
  'gpa-add-course': GpaAddCourse,
  'gpa-history': GpaHistory,
  'gpa-result': GpaResult,
  'library-home': LibraryHome,
  'book-detail': BookDetail,
  'library-upload': LibraryUpload,
  'library-upload-done': LibraryUploadDone,
  'library-mine': LibraryMine,
  'offline-files': OfflineFiles,
  'focus-timer': FocusTimer,
  'focus-states': FocusStates,
  'deals-list': DealsList,
  'deal-states': DealStates,
  'campus-map': CampusMap,
  'map-places': MapPlaces,
  'library-states': LibraryStates,
  'timetable-exams': TimetableExams,
};
