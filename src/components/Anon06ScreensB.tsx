import React, { useState } from 'react';
import {
  Anon06Api,
  AnonAvatar,
  Btn,
  EyeOff,
  Flag,
  FRAME_POSTS,
  Ghost,
  GhostRows,
  HeartPulse,
  Hourglass,
  InboxGlyph,
  Info,
  LockKeyhole,
  MapPin,
  MessageCircleOffGlyph,
  MinusGlyph,
  Nav,
  Page,
  PauseCircleGlyph,
  Play,
  PulseCard,
  Reply,
  Row,
  Rows,
  Search,
  Sheet,
  ShieldAlert,
  Trash2,
  TrendingDownGlyph,
  TrendingUp,
  XCircle,
  MessageCircleMoreGlyph,
  SkullGlyph,
  Flame,
  SmilePlus,
  Pause,
} from './Anon06Base';

/* ---------------- 141  ·  gist-blocked ---------------- */

export function GistBlocked({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <Nav
        title="New anonymous post"
        onBack={api.back}
        left={<button type="button" className="c06-textbtn hit-44" style={{ color: '#fff' }} onClick={api.back}>Cancel</button>}
      />
      <div style={{ padding: '16px 20px 0', fontSize: 20, fontWeight: 600, lineHeight: 1.3 }}>
        I’m going to find <span className="c06-flagger">Sani Garba</span> and he’ll regret it
      </div>
      <div style={{ margin: '20px', borderRadius: 22, background: 'rgba(255,59,48,0.14)', padding: 16, boxShadow: 'inset 0 0 0 1px rgba(255,59,48,0.4)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 700, color: '#ff8a80' }}>
          <ShieldAlert size={18} aria-hidden="true" /> We can’t post this
        </div>
        <div style={{ marginTop: 4, fontSize: 14, lineHeight: 1.35, color: 'rgba(255,255,255,0.8)' }}>It names a real person and sounds like a threat. Anonymous posts can’t target individuals.</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <Btn size="sm" onClick={() => api.go('gist-attach')}>Edit text</Btn>
          <Btn size="sm" variant="gray" onClick={() => api.act('Community guidelines')}>Why?</Btn>
        </div>
      </div>
      <div style={{ margin: '12px 20px 0', fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>
        Think this is a mistake?{' '}
        <button type="button" className="hit-44" onClick={() => api.act('Sent to a person to look at')} style={{ border: 0, background: 'none', padding: 0, font: 'inherit', fontWeight: 600, color: '#a9a2ff', cursor: 'pointer' }}>
          Ask a person to look
        </button>
      </div>
    </Page>
  );
}

/* ---------------- 142  ·  gist-sent ---------------- */

export function GistSent({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <div style={{ marginTop: 96, padding: '0 32px', textAlign: 'center' }}>
        <div style={{ margin: '0 auto', display: 'flex', height: 84, width: 84, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'linear-gradient(135deg,#5856d6,#af52de)' }}>
          <Ghost size={40} strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="c06-sent-t" style={{ marginTop: 20, fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>Posted anonymously</div>
        <div style={{ marginTop: 8, fontSize: 15, lineHeight: 1.35, color: 'rgba(255,255,255,0.7)' }}>It leaves on its own after 7 days. Nobody can browse who wrote it. Only a recorded safety or legal check can, and it needs two people.</div>
      </div>
      <div className="c06-foot">
        <Btn onClick={() => api.go('gists-mine')}>View my post</Btn>
        <Btn variant="plain" onClick={() => api.go('pulse-explainer')}>How anonymity works</Btn>
      </div>
    </Page>
  );
}

/* ---------------- 143  ·  anon-comments-off ---------------- */

export function AnonCommentsOff({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <Nav title="Anonymous" onBack={api.back} />
      <div style={{ margin: '12px 16px 0', borderRadius: 28, background: 'linear-gradient(150deg,#14112f,#271e6b 55%,#4b2fb8)', padding: 20, color: '#fff' }}>
        <div style={{ fontSize: 21, fontWeight: 600, lineHeight: 1.28 }}>Who else is lowkey scared of the CSC 301 exam?</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 20, flexWrap: 'wrap' }}>
          {[
            [<Flame key="f" size={16} aria-hidden="true" />, '214'],
            [<SmilePlus key="l" size={16} aria-hidden="true" />, '98'],
            [<SkullGlyph key="s" size={16} />, '41'],
          ].map(([icon, c]) => (
            <span key={String(c)} className="c06-react">
              {icon}
              {c}
            </span>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 16px 0', borderRadius: 18, background: 'rgba(255,255,255,0.08)', padding: 14, fontSize: 14, lineHeight: 1.35, color: 'rgba(255,255,255,0.7)' }}>
        <MessageCircleOffGlyph size={18} />
        <div>Comments are off in Anonymous for now. Reactions still work.</div>
      </div>
    </Page>
  );
}

/* ---------------- 144  ·  anon-comment-menu ---------------- */

export function AnonCommentMenu({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <GhostRows />
      <Sheet dark title="Comment" onClose={api.back}>
        <Rows style={{ margin: '8px 16px 16px' }}>
          <Row icon={Reply} tone="var(--a-acc)" title="Reply anonymously" onClick={() => api.go('pulse-compose')} />
          <Row icon={Flag} tone="var(--a-orange)" title="Report" chev onClick={() => api.act('Report reasons')} />
          <Row icon={Trash2} tone="var(--a-red)" title="Delete my comment" danger onClick={() => api.go('gist-delete-confirm')} />
        </Rows>
      </Sheet>
    </Page>
  );
}

/* ---------------- 145  ·  anon-near-you ---------------- */

export function AnonNearYou({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <Nav title="Near you" onBack={api.back} />
      <div style={{ marginTop: 56, padding: '0 32px', textAlign: 'center' }}>
        <div style={{ margin: '0 auto', display: 'flex', height: 80, width: 80, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'linear-gradient(135deg,#007aff,#5856d6)' }}>
          <MapPin size={36} aria-hidden="true" />
        </div>
        <div style={{ marginTop: 16, fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>See what’s happening near you</div>
        <div style={{ marginTop: 8, fontSize: 15, lineHeight: 1.35, color: 'rgba(255,255,255,0.7)' }}>We use your rough location (never exact) to show posts from around you. Nobody can see where you are.</div>
      </div>
      <div style={{ margin: '24px 20px 0', borderRadius: 18, background: 'rgba(255,255,255,0.08)', padding: 16, fontSize: 13.5, lineHeight: 1.4, color: 'rgba(255,255,255,0.7)' }}>
        <div style={{ fontWeight: 600, color: '#fff' }}>If location is refused</div>
        You’ll see posts from your department instead. Change this any time in Settings.
      </div>
      <div className="c06-foot">
        <Btn onClick={() => api.act('Allow while using the app')}>Allow while using the app</Btn>
        <Btn variant="plain" onClick={() => api.go('pulse-feed')}>Use my department instead</Btn>
      </div>
    </Page>
  );
}

/* ---------------- 146  ·  anon-states ---------------- */

export function AnonStates({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <Nav title="Anonymous" onBack={api.back} />
      <div style={{ padding: '8px 16px 0' }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ marginBottom: 12, borderRadius: 28, background: 'rgba(255,255,255,0.08)', padding: 20 }}>
            <div style={{ height: 12, width: 96, borderRadius: 8, background: 'rgba(255,255,255,0.2)' }} />
            <div style={{ marginTop: 16, height: 16, width: '100%', borderRadius: 8, background: 'rgba(255,255,255,0.15)' }} />
            <div style={{ marginTop: 8, height: 16, width: '66%', borderRadius: 8, background: 'rgba(255,255,255,0.15)' }} />
          </div>
        ))}
      </div>
      <div style={{ padding: '20px 20px 0', textAlign: 'center', color: '#fff' }}>
        <span style={{ display: 'inline-flex', color: 'rgba(255,255,255,0.5)' }}>
          <InboxGlyph size={34} />
        </span>
        <div className="c06-empty-t" style={{ marginTop: 8, fontSize: 18, fontWeight: 700 }}>Nothing for Mass Communication yet</div>
        <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)' }}>Be the first to post, or look across all of campus.</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
          <Btn size="sm" onClick={() => api.go('pulse-compose')}>Post something</Btn>
          <Btn size="sm" variant="gray" onClick={() => api.go('pulse-feed')}>All campus</Btn>
        </div>
      </div>
    </Page>
  );
}

/* ---------------- 147  ·  anon-off ---------------- */

export function AnonOff({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <Nav title="Anonymous" onBack={api.back} />
      <div style={{ marginTop: 96, padding: '0 32px', textAlign: 'center' }}>
        <div style={{ margin: '0 auto', display: 'flex', height: 72, width: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'rgba(255,255,255,0.10)' }}>
          <PauseCircleGlyph size={34} />
        </div>
        <div style={{ marginTop: 16, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>Anonymous is paused</div>
        <div style={{ marginTop: 8, fontSize: 15, lineHeight: 1.35, color: 'rgba(255,255,255,0.7)' }}>We’ve paused it for a short while to keep everyone safe. Your own posts are safe and will return.</div>
      </div>
      <div className="c06-foot">
        <Btn onClick={() => api.go('pulse-feed')}>Back to Home</Btn>
      </div>
    </Page>
  );
}

/* ---------------- 148  ·  anon-search ---------------- */

export function AnonSearch({ api }: { api: Anon06Api }) {
  const [q, setQ] = useState('exam');
  const [chip, setChip] = useState('Top');
  const real = api.posts.filter((p) => p.text.toLowerCase().includes(q.trim().toLowerCase()));
  const results = q.trim().toLowerCase() === 'exam' && real.length === 0
    ? [
        { id: 'search-exam', text: 'Exam timetable is wicked this semester, three papers in one day?!', label: 'Science', time: '3h', fire: '214', laugh: '98', skull: '41', comments: '36' },
        { id: 'search-past', text: 'Lecturers who give past questions as exam: we salute you.', label: 'Law', time: '1d', fire: '120', laugh: '98', skull: '41', comments: '36' },
      ]
    : real;
  return (
    <Page dark>
      <div style={{ padding: '8px 16px 0' }}>
        <div className="c06-field" style={{ margin: 0, height: 40, background: 'rgba(255,255,255,0.10)' }}>
          <Search size={18} aria-hidden="true" />
          <input aria-label="Search Anonymous" value={q} onChange={(e) => setQ(e.target.value)} style={{ color: '#fff' }} />
          <button type="button" className="hit-44" aria-label="Clear search" onClick={() => setQ('')} style={{ border: 0, background: 'none', padding: 0, display: 'inline-flex', alignItems: 'center', color: 'rgba(255,255,255,0.5)' }}>
            <XCircle size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="c06-chiprow" style={{ padding: '12px 0 0', flexWrap: 'wrap', overflow: 'visible', rowGap: 8 }} role="tablist" aria-label="Search filters">
          {['Top', '#exams', '#hostels', '#food'].map((c) => (
            <button key={c} type="button" className={`c06-chip hit-44${chip === c ? ' on' : ''}`} onClick={() => setChip(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 4 }}>
        {results.length === 0 ? (
          <div style={{ padding: '40px 24px', textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: 15 }}>Nothing matches “{q}”.</div>
        ) : (
          results.map((p, i) => <PulseCard key={p.id} post={p} compact hot={i === 0 && false} onClick={() => api.go('pulse-detail')} onMenu={() => api.act('Search result menu')} />)
        )}
      </div>
    </Page>
  );
}

/* ---------------- 149  ·  pulse-explainer ---------------- */

export function PulseExplainer({ api }: { api: Anon06Api }) {
  const rows: Array<{ icon: React.ReactNode; title: string; body: string }> = [
    { icon: <EyeOff size={26} aria-hidden="true" />, title: 'Hidden from everyone', body: 'Students, lecturers and management cannot see who posted, and nobody on the GSU Connect team can browse it. Only a recorded safety or legal check, approved by two people, can look.' },
    { icon: <Building />, title: 'Management sees trends only', body: 'School leaders get aggregate topics and volume. Never names.' },
    { icon: <GavelMark />, title: 'Rules still apply', body: 'Harassment and threats are removed. Repeat offenders lose their account.' },
  ];
  return (
    <Page>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)' }} aria-hidden="true" />
      <Sheet onClose={api.back} close>
        <div className="c06-x-top" style={{ padding: '8px 24px 0', textAlign: 'center' }}>
          <div className="c06-x-icon" style={{ margin: '0 auto', display: 'flex', height: 84, width: 84, alignItems: 'center', justifyContent: 'center', borderRadius: 26, background: 'linear-gradient(135deg,#5856d6,#af52de)', color: '#fff' }}>
            <Ghost size={44} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="c06-x-title" style={{ marginTop: 16, fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em' }}>Anonymous, really</div>
        </div>
        <div className="c06-x-points" style={{ padding: '20px 24px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {rows.map((r) => (
            <div key={r.title} style={{ display: 'flex', gap: 14 }}>
              <span style={{ flex: '0 0 26px', marginTop: 2, color: 'var(--a-indigo)' }}>{r.icon}</span>
              <div>
                <div className="c06-x-pt" style={{ fontSize: 16, fontWeight: 600 }}>{r.title}</div>
                <div className="c06-x-pb" style={{ fontSize: 14, lineHeight: 1.35, color: 'var(--a-l2)' }}>{r.body}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="c06-x-foot" style={{ padding: '20px 20px 24px' }}>
          <Btn onClick={api.back}>Got it</Btn>
        </div>
      </Sheet>
    </Page>
  );
}

function Building() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M15 9h2a2 2 0 0 1 2 2v10M3 21h18M8 7h4M8 11h4M8 15h4" />
    </svg>
  );
}
/** Gavel: diagonal hammer and block, drawn on the repo's 24 grid. */
function GavelMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m14.5 12.5-8 8a2.12 2.12 0 1 1-3-3l8-8" />
      <path d="m16 16 6-6" />
      <path d="m8 8 6-6" />
      <path d="m9 7 8 8" />
      <path d="m21 11-8-8" />
    </svg>
  );
}

/* ---------------- 150  ·  pulse-trending ---------------- */

export function PulseTrending({ api }: { api: Anon06Api }) {
  const [seg, setSeg] = useState(0);
  const topics: [string, string, string, 'up' | 'down' | 'flat'][] = [
    ['1', 'Exam timetable', '12.4k gists', 'up'],
    ['2', 'Hostel water', '8.1k gists', 'up'],
    ['3', 'Thursday jollof', '5.7k gists', 'up'],
    ['4', 'Convocation 2025', '4.2k gists', 'flat'],
    ['5', 'Transport fares', '3.1k gists', 'down'],
    ['6', 'Faculty Week', '2.6k gists', 'up'],
  ];
  return (
    <Page tab>
      <div className="c06-large">
        <div>
          <div className="c06-large-t">Trending</div>
          <div className="c06-large-s">Updated just now</div>
        </div>
      </div>
      <div className="c06-pad" style={{ marginTop: 4 }}>
        <div className="c06-seg" role="tablist" aria-label="Trending scope">
          {['Campus', 'My dept', 'Hostels'].map((s, i) => (
            <button key={s} type="button" className={`hit-44${seg === i ? ' on' : ''}`} onClick={() => setSeg(i)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 8, padding: '0 16px 20px' }}>
        {topics.map(([r, t, c, d]) => (
          <button key={t} type="button" className="hit-44" onClick={() => api.go('pulse-feed')} style={{ display: 'flex', width: '100%', alignItems: 'center', gap: 16, border: 0, borderBottom: '1px solid var(--a-sep)', background: 'none', padding: '14px 0', textAlign: 'left', font: 'inherit', cursor: 'pointer' }}>
            <span style={{ width: 24, fontSize: 20, fontWeight: 700, color: 'var(--a-l3)' }}>{r}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 17, fontWeight: 600 }}>#{t.replace(' ', '')}</span>
              <span style={{ display: 'block', fontSize: 13, color: 'var(--a-l2)' }}>{c}</span>
            </span>
            {d === 'up' ? (
              <TrendingUp size={20} aria-hidden="true" style={{ color: 'var(--a-acc)' }} />
            ) : d === 'down' ? (
              <span style={{ color: 'var(--a-red)' }}>
                <TrendingDownGlyph size={20} />
              </span>
            ) : (
              <span style={{ color: 'var(--a-l2)' }}>
                <MinusGlyph size={20} />
              </span>
            )}
          </button>
        ))}
      </div>
    </Page>
  );
}

/* ---------------- 151  ·  pulse-hidden ---------------- */

export function PulseHidden({ api }: { api: Anon06Api }) {
  return (
    <Page tab>
      <div className="c06-large">
        <div className="c06-large-t">Anonymous</div>
      </div>
      <PulseCard
        post={{ id: 'hidden', text: 'This content may include language that other students reported as hurtful or graphic.', label: 'Campus', time: '1h', fire: '214', laugh: '98', skull: '41', comments: '36' }}
        blur
        onMenu={() => api.act('Hidden post menu')}
        onClick={() => api.act('Shown on this device only')}
      />
      <div className="c06-note blue" style={{ margin: '12px 16px 0', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600, color: 'var(--a-blue)' }}>
          <HeartPulse size={19} aria-hidden="true" /> Need someone to talk to?
        </span>
        <span style={{ fontSize: 14, lineHeight: 1.35, color: 'var(--a-l2)' }}>GSU counselling and a free helpline are one tap away. You’re not alone.</span>
        <span style={{ marginTop: 8 }}>
          <Btn size="sm" variant="tint" onClick={() => api.act('Support options')}>See support options</Btn>
        </span>
      </div>
    </Page>
  );
}

/* ---------------- 152  ·  pulse-voice ---------------- */

export function PulseVoice({ api }: { api: Anon06Api }) {
  const [playing, setPlaying] = useState(false);
  return (
    <Page tab>
      <div className="c06-large">
        <div className="c06-large-t">Anonymous</div>
      </div>
      <div style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <AnonAvatar size={38} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Anonymous</div>
            <div style={{ fontSize: 13, color: 'var(--a-l2)' }}>Economics  ·  6m  ·  Voice-masked</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12, borderRadius: 22, background: 'rgba(88,86,214,0.10)', padding: 12 }}>
          <button type="button" className="hit-44" aria-label={playing ? 'Pause voice gist' : 'Play voice gist'} onClick={() => setPlaying((p) => !p)} style={{ display: 'flex', height: 44, width: 44, flex: '0 0 44px', alignItems: 'center', justifyContent: 'center', borderRadius: 999, border: 0, background: 'var(--a-indigo)', color: '#fff', cursor: 'pointer' }}>
            {playing ? <Pause size={20} fill="currentColor" aria-hidden="true" /> : <Play size={20} fill="currentColor" aria-hidden="true" />}
          </button>
          <div className="c06-wave" style={{ color: 'var(--a-indigo)' }}>
            {Array.from({ length: 34 }).map((_, i) => (
              <i key={i} className={i < 14 || playing ? 'on' : ''} style={{ height: 6 + Math.abs(Math.sin(i * 1.3)) * 24 }} />
            ))}
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--a-indigo)' }}>0:42</span>
        </div>
      </div>
    </Page>
  );
}

export const ANON06_SCREENS_B: Record<string, React.FC<{ api: Anon06Api }>> = {
  'gist-blocked': GistBlocked,
  'gist-sent': GistSent,
  'anon-comments-off': AnonCommentsOff,
  'anon-comment-menu': AnonCommentMenu,
  'anon-near-you': AnonNearYou,
  'anon-states': AnonStates,
  'anon-off': AnonOff,
  'anon-search': AnonSearch,
  'pulse-explainer': PulseExplainer,
  'pulse-trending': PulseTrending,
  'pulse-hidden': PulseHidden,
  'pulse-voice': PulseVoice,
};

void MessageCircleMoreGlyph;
void LockKeyhole;
void Info;
void FRAME_POSTS;
