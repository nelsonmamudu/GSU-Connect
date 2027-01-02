/*
 * Chapter 08 · Moments, Notices & Clips — screens A (rows 195–207).
 */
import React, { useState } from 'react';
import {
  BellOff,
  Bookmark,
  ChevronUp,
  CheckCircle2,
  Download,
  MoreHorizontal,
  Eye,
  Flag,
  Heart,
  Hourglass,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Send,
  Share,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  X,
  BadgeCheck,
} from 'lucide-react';
import {
  G_ArrowUp,
  G_CloudOff,
  G_Spinner,
  G_Landmark,
  G_Music,
  ActionSheet,
  Avatar,
  Back,
  Btn,
  Keyboard,
  Nav,
  Page,
  PEOPLE,
  Photo,
  ReactGlyph,
  Sheet,
  Verified,
  type M08Api,
} from './Moments08Base';

const absFill: React.CSSProperties = { position: 'absolute', inset: 0 };
const gradB: React.CSSProperties = { position: 'absolute', left: 0, right: 0, bottom: 0, height: 220, background: 'linear-gradient(to top,rgba(0,0,0,.7),rgba(0,0,0,0))' };
const gradT: React.CSSProperties = { position: 'absolute', left: 0, right: 0, top: 0, height: 170, background: 'linear-gradient(to bottom,rgba(0,0,0,.6),rgba(0,0,0,0))' };

function Progress({ n, widths, gold, top = 14 }: { n: number; widths: number[]; gold?: boolean; top?: number }) {
  return (
    <div className={`m08-progress${gold ? ' gold' : ''}`} style={{ top }} aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <i key={i}>
          <b style={{ width: `${widths[i] ?? 0}%` }} />
        </i>
      ))}
    </div>
  );
}

/* 195 · Moments viewer */
export function Screen195({ api }: { api: M08Api }) {
  return (
    <Page dark full>
      <Photo n={4} style={absFill} />
      <div style={gradT} />
      <div style={gradB} />
      <Progress n={4} widths={[100, 55, 0, 0]} />
      <div style={{ position: 'absolute', left: 16, right: 16, top: 28, display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
        <button type="button" className="hit-44" aria-label="Hauwa Yusuf profile" onClick={() => api.act('Opening profile…')}>
          <Avatar n={2} size={38} />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 15, fontWeight: 600 }}>
            Hauwa Yusuf <Verified />
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,.75)' }}>Nursing · 3h</div>
        </div>
        <button type="button" className="hit-44" aria-label="Moment options" onClick={() => api.go('moment-menu')} style={{ display: 'inline-flex', color: '#fff' }}>
          <MoreHorizontal size={24} aria-hidden="true" />
        </button>
        <button type="button" className="hit-44" aria-label="Close" onClick={api.close} style={{ display: 'inline-flex', color: '#fff' }}>
          <X size={26} aria-hidden="true" />
        </button>
      </div>
      <div style={{ position: 'absolute', left: 32, right: 32, bottom: 200, textAlign: 'center', fontSize: 26, fontWeight: 700, lineHeight: 1.18, color: '#fff', textShadow: '0 4px 16px rgba(0,0,0,.5)' }}>
        Clinical week survival kit
      </div>
      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
        <button type="button" onClick={() => api.go('moment-reply')} style={{ display: 'flex', height: 50, flex: '1 1 auto', minWidth: 0, alignItems: 'center', borderRadius: 999, border: '1px solid rgba(255,255,255,.5)', padding: '0 20px', fontSize: 16, color: 'rgba(255,255,255,.8)', textAlign: 'left' }}>
          Send message…
        </button>
        <button type="button" className="hit-44" aria-label="Send a heart" onClick={() => api.act('Reaction sent')} style={{ display: 'inline-flex', color: '#fff' }}>
          <Heart size={28} aria-hidden="true" />
        </button>
        <button type="button" className="hit-44" aria-label="Reply" onClick={() => api.go('moment-reply')} style={{ display: 'inline-flex', color: '#fff' }}>
          <Send size={26} aria-hidden="true" />
        </button>
      </div>
    </Page>
  );
}

/* 196 · Moment reply & react (keyboard) */
const QUICK_REACTIONS: Array<{ k: 'laugh' | 'flame' | 'cry' | 'clap' | 'heart' | 'wow'; label: string }> = [
  { k: 'laugh', label: 'Laugh' },
  { k: 'flame', label: 'Flame' },
  { k: 'cry', label: 'Cry' },
  { k: 'clap', label: 'Clap' },
  { k: 'heart', label: 'Heart' },
  { k: 'wow', label: 'Wow' },
];
export function Screen196({ api }: { api: M08Api }) {
  const [draft, setDraft] = useState('Love this look!');
  return (
    <Page dark full>
      <Photo n={4} style={{ ...absFill, opacity: 0.7 }} />
      <div style={{ position: 'absolute', left: 24, right: 24, bottom: 340, display: 'flex', justifyContent: 'space-around', color: '#fff' }}>
        {QUICK_REACTIONS.map((r) => (
          <button key={r.k} type="button" className="hit-44" aria-label={r.label} onClick={() => api.go('moment-reply-sent')} style={{ display: 'inline-flex', color: '#fff' }}>
            <ReactGlyph kind={r.k} size={32} />
          </button>
        ))}
      </div>
      <input
        className="m08-dark"
        aria-label="Reply to Hauwa"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') api.go('moment-reply-sent');
        }}
        style={{ position: 'absolute', left: 16, right: 16, bottom: 286, height: 48, borderRadius: 999, border: '1px solid rgba(255,255,255,.5)', background: 'rgba(0,0,0,.3)', padding: '0 20px', fontSize: 16, color: '#fff', outline: 'none' }}
      />
      <Keyboard suggestions={['Love this', <ReactGlyph key="l" kind="laugh" size={20} />, 'Where?']} />
    </Page>
  );
}

/* 197 · Moment menu */
export function Screen197({ api }: { api: M08Api }) {
  return (
    <Page dark full>
      <Photo n={4} style={absFill} />
      <ActionSheet
        onClose={api.back}
        actions={[
          { t: 'Mute Hauwa’s moments', icon: BellOff, onClick: () => api.act('Muted Hauwa’s moments') },
          { t: 'Save to my phone', icon: Download, onClick: () => api.act('Saved to your phone') },
          { t: 'Report…', icon: Flag, danger: true, onClick: () => api.act('Opening report reasons…') },
        ]}
      />
    </Page>
  );
}

/* 198 · My Moment · viewers */
export function Screen198({ api }: { api: M08Api }) {
  const marks: Array<'flame' | 'none' | 'laugh' | 'heart'> = ['flame', 'none', 'laugh', 'heart'];
  return (
    <Page dark full>
      <Photo n={6} style={absFill} />
      <Sheet
        dark
        title="Viewed by 142"
        height={470}
        close
        onClose={api.back}
        headerLeft={
          <button type="button" className="hit-44" onClick={() => api.go('moments-history')} style={{ fontSize: 15, color: '#2bd68c' }}>
            Archive
          </button>
        }
      >
        <div style={{ padding: '0 20px' }}>
          {PEOPLE.slice(0, 4).map((p, i) => (
            <div key={p.handle} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
              <Avatar n={p.n} size={44} />
              <div style={{ flex: 1, fontSize: 16, fontWeight: 600 }}>{p.name}</div>
              {marks[i] !== 'none' ? <ReactGlyph kind={marks[i] as 'flame'} size={20} /> : null}
            </div>
          ))}
        </div>
      </Sheet>
    </Page>
  );
}

/* 199 · My Moment · playing */
export function Screen199({ api }: { api: M08Api }) {
  const [menu, setMenu] = useState(false);
  return (
    <Page dark full>
      <Photo n={3} style={absFill} />
      <div style={{ ...absFill, background: 'linear-gradient(to bottom,rgba(0,0,0,.5),rgba(0,0,0,0) 45%,rgba(0,0,0,.6))' }} />
      <Progress n={4} widths={[100, 100, 40, 0]} />
      <div style={{ position: 'absolute', left: 16, right: 16, top: 28, display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
        <Avatar n={1} size={36} />
        <div style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>
          Your Moment <span style={{ fontWeight: 400, color: 'rgba(255,255,255,.7)' }}>· 3h</span>
        </div>
        <button type="button" className="hit-44" aria-label="Moment options" onClick={() => setMenu(true)} style={{ display: 'inline-flex', color: '#fff' }}>
          <MoreHorizontal size={22} aria-hidden="true" />
        </button>
        <button type="button" className="hit-44" aria-label="Close" onClick={api.close} style={{ display: 'inline-flex', color: '#fff' }}>
          <X size={24} aria-hidden="true" />
        </button>
      </div>
      <button type="button" onClick={() => api.go('moments-mine')} aria-label="Seen by 38, open viewers" style={{ position: 'absolute', left: 16, right: 16, bottom: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: '#fff' }}>
        <ChevronUp size={22} aria-hidden="true" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderRadius: 999, background: 'rgba(0,0,0,.5)', padding: '8px 16px', fontSize: 14, fontWeight: 600, backdropFilter: 'blur(10px)' }}>
          <div style={{ display: 'flex' }}>
            {[0, 2, 4].map((n, i) => (
              <span key={n} style={{ display: 'inline-flex', marginLeft: i ? -8 : 0, borderRadius: 999, boxShadow: '0 0 0 2px #000' }}>
                <Avatar n={n} size={22} />
              </span>
            ))}
          </div>
          Seen by 38
        </div>
      </button>
      <div style={{ position: 'absolute', right: 20, bottom: 32, display: 'flex', gap: 16, color: '#fff' }}>
        <button type="button" className="hit-44" aria-label="Save to my phone" onClick={() => api.act('Saved to your phone')} style={{ display: 'inline-flex', color: '#fff' }}>
          <Download size={22} aria-hidden="true" />
        </button>
        <button type="button" className="hit-44" aria-label="Delete Moment" onClick={() => api.act('Moment deleted')} style={{ display: 'inline-flex', color: '#fff' }}>
          <Trash2 size={22} aria-hidden="true" />
        </button>
      </div>
      {menu ? (
        <ActionSheet
          onClose={() => setMenu(false)}
          actions={[
            { t: 'Delete Moment', icon: Trash2, danger: true, onClick: () => { setMenu(false); api.act('Moment deleted'); } },
            { t: 'Save to my phone', icon: Download, onClick: () => { setMenu(false); api.act('Saved to your phone'); } },
            { t: 'Who can see', icon: Eye, onClick: () => { setMenu(false); api.act('Who can see: Connections'); } },
          ]}
        />
      ) : null}
    </Page>
  );
}

/* 200 · My Moment · nobody has viewed it yet */
export function Screen200({ api }: { api: M08Api }) {
  return (
    <Page dark>
      <Nav title="Viewers" onBack={api.back} />
      <div style={{ marginTop: 96, padding: '0 40px', textAlign: 'center', color: '#fff' }}>
        <div className="m08-empty-ic" style={{ margin: '0 auto' }}>
          <Eye size={32} aria-hidden="true" />
        </div>
        <div style={{ marginTop: 16, fontSize: 22, fontWeight: 700 }}>Nobody’s seen it yet</div>
        <div style={{ marginTop: 4, fontSize: 15, color: 'rgba(255,255,255,.65)', lineHeight: 1.4 }}>Moments last 24 hours. Your connections will see it at the top of Home.</div>
      </div>
      <div className="m08-foot">
        <Btn icon={Share} onClick={() => api.act('Opening share sheet…')}>Share your Moment</Btn>
      </div>
    </Page>
  );
}

/* 201 · Moment · reply sent */
export function Screen201({ api }: { api: M08Api }) {
  const [draft, setDraft] = useState('');
  return (
    <Page dark full>
      <Photo n={8} style={absFill} />
      <div style={{ ...absFill, background: 'rgba(0,0,0,.45)' }} />
      <div style={{ position: 'absolute', left: 16, right: 16, top: 26, display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
        <Avatar n={2} size={36} />
        <div style={{ fontSize: 15, fontWeight: 600 }}>Hauwa Yusuf</div>
      </div>
      <div style={{ position: 'absolute', left: 20, right: 20, top: 256, display: 'flex', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderRadius: 999, background: 'rgba(255,255,255,.18)', padding: '10px 16px', fontSize: 15, fontWeight: 600, color: '#fff', backdropFilter: 'blur(10px)' }}>
          <CheckCircle2 size={18} style={{ color: '#2bd68c' }} aria-hidden="true" /> Sent to Hauwa ·
          <button type="button" onClick={() => api.act('Opening chat…')} style={{ textDecoration: 'underline', color: '#fff' }}>
            Open chat
          </button>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          className="m08-dark"
          aria-label="Send message to Hauwa"
          placeholder="Send message…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && draft.trim()) {
              api.act('Message sent');
              setDraft('');
            }
          }}
          style={{ height: 48, flex: '1 1 auto', minWidth: 0, borderRadius: 999, border: '1px solid rgba(255,255,255,.5)', background: 'transparent', padding: '0 16px', fontSize: 16, color: '#fff', outline: 'none' }}
        />
        <button
          type="button"
          className="hit-44"
          aria-label="Send message"
          onClick={() => {
            if (draft.trim()) {
              api.act('Message sent');
              setDraft('');
            } else api.go('moment-reply');
          }}
          style={{ display: 'flex', height: 48, width: 48, flex: '0 0 48px', alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: '#2bd68c', color: '#000' }}
        >
          <G_ArrowUp size={24} strokeWidth={3} aria-hidden="true" />
        </button>
      </div>
    </Page>
  );
}

/* 202 · Video Moment · sound, pause and the 30-second limit */
export function Screen202({ api }: { api: M08Api }) {
  const [sound, setSound] = useState(false);
  const [held, setHeld] = useState(true);
  return (
    <Page dark full>
      <Photo n={10} style={absFill} />
      <div style={{ ...absFill, background: 'linear-gradient(to bottom,rgba(0,0,0,.5),rgba(0,0,0,0) 45%,rgba(0,0,0,.5))' }} />
      <Progress n={1} widths={[55]} />
      <div style={{ position: 'absolute', left: 16, right: 16, top: 28, display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
        <Avatar n={5} size={36} />
        <div style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>Chidi · Biochem</div>
        <button
          type="button"
          className="hit-44"
          aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => {
            setSound((s) => !s);
            api.act(sound ? 'Sound off' : 'Sound on');
          }}
          style={{ display: 'flex', height: 34, width: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'rgba(0,0,0,.45)', color: '#fff' }}
        >
          {sound ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
        </button>
      </div>
      <div style={{ ...absFill, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
        <button
          type="button"
          aria-label={held ? 'Pause held; tap to play' : 'Playing; tap to pause'}
          onClick={() => setHeld((h) => !h)}
          style={{ pointerEvents: 'auto', display: 'flex', height: 74, width: 74, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'rgba(0,0,0,.45)', color: '#fff', backdropFilter: 'blur(10px)' }}
        >
          {held ? <Pause size={34} fill="#fff" aria-hidden="true" /> : <Play size={34} fill="#fff" aria-hidden="true" />}
        </button>
      </div>
      {held ? (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 100, textAlign: 'center', fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.8)' }}>Held · release to continue</div>
      ) : null}
    </Page>
  );
}

/* 203 · My Moments · past Moments and Highlights */
const ARCHIVE_PHOTOS = [3, 8, 0, 5, 9, 2, 6, 11, 4];
export function Screen203({ api }: { api: M08Api }) {
  const [select, setSelect] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const toggle = (idx: number) => setPicked((p) => (p.includes(idx) ? p.filter((x) => x !== idx) : [...p, idx]));
  return (
    <Page>
      <Nav
        title="Moments archive"
        onBack={api.close}
        right={
          <button type="button" className="m08-textbtn hit-44" onClick={() => { setSelect((s) => !s); setPicked([]); }}>
            {select ? 'Done' : 'Select'}
          </button>
        }
      />
      <div style={{ padding: '0 20px 8px', fontSize: 13.5, color: 'var(--m-l2)', lineHeight: 1.4 }}>Only you see your archive. Pick some to keep on your profile as Highlights, or leave them private.</div>
      <div className="m08-grid3" style={{ paddingBottom: 100 }}>
        {ARCHIVE_PHOTOS.map((n, i) => (
          <button key={n} type="button" aria-label={`Moment from ${12 - n} March`} onClick={() => (select ? toggle(i) : api.act('Moment preview'))} style={{ position: 'relative', padding: 0, display: 'block', overflow: 'hidden' }}>
            <Photo n={n} style={{ position: 'absolute', inset: 0 }} />
            <span style={{ position: 'absolute', left: 6, bottom: 6, borderRadius: 999, background: 'rgba(0,0,0,.55)', padding: '2px 8px', fontSize: 11, fontWeight: 700, color: '#fff' }}>{12 - n} Mar</span>
            {select ? (
              <span style={{ position: 'absolute', right: 6, top: 6, display: 'inline-flex', height: 22, width: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: picked.includes(i) ? '#2bd68c' : 'rgba(0,0,0,.35)', border: '2px solid #fff', color: '#000' }}>
                {picked.includes(i) ? <CheckCircle2 size={14} aria-hidden="true" /> : null}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <div className="m08-foot">
        <Btn v="tint" icon={Star} onClick={() => api.act(picked.length ? `Added ${picked.length} to Highlights` : 'Added 3 to Highlights')}>
          {picked.length ? `Add ${picked.length} to Highlights` : 'Add 3 to Highlights'}
        </Btn>
      </div>
    </Page>
  );
}

/* 204 · Moments · loading, failed and ended (one state at a time) */
export function Screen204({ api }: { api: M08Api }) {
  const cycle = ['loading', 'failed', 'ended'] as const;
  const initial = cycle.includes(api.variant as 'loading') ? (api.variant as 'loading' | 'failed' | 'ended') : 'loading';
  const [state, setState] = useState<'loading' | 'failed' | 'ended'>(initial);
  const meta = {
    loading: { Icon: G_Spinner, title: 'Loading…', sub: 'Almost there' },
    failed: { Icon: G_CloudOff, title: 'Couldn’t load this Moment', sub: 'Tap to try again' },
    ended: { Icon: Hourglass, title: 'That Moment has ended', sub: 'Moments last 24 hours' },
  }[state];
  const Icon = meta.Icon;
  return (
    <Page dark full>
      <div style={{ ...absFill, background: '#111' }} />
      <div style={{ position: 'absolute', left: 24, right: 24, top: 76 }}>
        <div
          role="button"
          tabIndex={0}
          onClick={() => setState((s) => cycle[(cycle.indexOf(s) + 1) % cycle.length])}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setState((s) => cycle[(cycle.indexOf(s) + 1) % cycle.length]);
          }}
          style={{ borderRadius: 24, background: 'rgba(255,255,255,.08)', padding: 24, textAlign: 'center', color: '#fff', cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Icon size={30} aria-hidden="true" style={state === 'loading' ? { animation: 'm08spin 1s linear infinite' } : undefined} />
          </div>
          <div style={{ marginTop: 8, fontSize: 18, fontWeight: 700 }}>{meta.title}</div>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,.6)' }}>{meta.sub}</div>
          {state === 'failed' ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setState('loading');
                api.act('Loading…');
              }}
              style={{ margin: '12px auto 0', display: 'inline-flex', height: 32, alignItems: 'center', borderRadius: 999, background: '#fff', padding: '0 16px', fontSize: 14, fontWeight: 600, color: '#000' }}
            >
              Try again
            </button>
          ) : null}
        </div>
      </div>
      <style>{'@keyframes m08spin{to{transform:rotate(360deg)}}'}</style>
    </Page>
  );
}

/* 205 · Official notice story (gold ring) */
export function Screen205({ api }: { api: M08Api }) {
  return (
    <Page dark full>
      <div style={{ ...absFill, background: 'linear-gradient(to bottom,#3a2a00,#1a1200 45%,#000)' }} />
      <Progress n={3} widths={[60, 0, 0]} gold />
      <div style={{ position: 'absolute', left: 16, right: 16, top: 28, display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
        <Avatar n={3} size={38} ring="gold" office />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 15, fontWeight: 600 }}>
            Registry <Verified gold />
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,.7)' }}>Official · 2m</div>
        </div>
        <button type="button" className="hit-44" aria-label="Close" onClick={api.close} style={{ display: 'inline-flex', color: '#fff' }}>
          <X size={26} aria-hidden="true" />
        </button>
      </div>
      <div style={{ position: 'absolute', left: 24, right: 24, top: 160 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', borderRadius: 999, background: 'rgba(245,200,75,.16)', color: 'var(--gold)', padding: '5px 12px', fontSize: 11.5, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase' }}>Exam notice</span>
        <div style={{ marginTop: 16, fontSize: 40, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', color: '#fff' }}>
          First semester exams begin <span style={{ color: 'var(--gold)' }}>12 January</span>
        </div>
        <div style={{ marginTop: 16, fontSize: 18, lineHeight: 1.3, color: 'rgba(255,255,255,.8)' }}>The full timetable is now on your department board and in Campus → Timetable.</div>
      </div>
      <div className="m08-foot">
        <Btn v="white" onClick={() => api.act('Opening notice…')}>Read full notice</Btn>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13, color: 'rgba(255,255,255,.6)' }}>
          <Eye size={14} aria-hidden="true" /> 3,412 students saw this
        </div>
      </div>
    </Page>
  );
}

/* 206 · Official notice story · react */
const NOTICE_REACTIONS = [
  { k: 'thumb' as const, label: 'Noted' },
  { k: 'check' as const, label: 'Done' },
  { k: 'question' as const, label: 'Question' },
  { k: 'heart' as const, label: 'Love' },
  { k: 'pray' as const, label: 'Thanks' },
];
export function Screen206({ api }: { api: M08Api }) {
  const [on, setOn] = useState(1);
  return (
    <Page dark full>
      <div style={{ ...absFill, background: 'linear-gradient(160deg,#3a2a00,#8a5a00 60%,#f5a300)' }} />
      <Progress n={3} widths={[100, 60, 0]} />
      <div style={{ position: 'absolute', left: 16, right: 16, top: 28, display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
        <div style={{ display: 'flex', height: 36, width: 36, flex: '0 0 36px', alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: '#fff', color: '#8a5a00' }}>
          <G_Landmark size={18} aria-hidden="true" />
        </div>
        <div style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>
          Registry · Official <BadgeCheck size={14} style={{ display: 'inline', verticalAlign: '-2px' }} aria-hidden="true" />
        </div>
        <button type="button" className="hit-44" aria-label="Close" onClick={api.back} style={{ display: 'inline-flex', color: '#fff' }}>
          <X size={24} aria-hidden="true" />
        </button>
      </div>
      <div style={{ position: 'absolute', left: 24, right: 24, top: 196, color: '#fff' }}>
        <div style={{ fontSize: 34, fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.03em' }}>Hostel allocation closes Friday 5 PM</div>
        <div style={{ marginTop: 12, fontSize: 16, lineHeight: 1.35, color: 'rgba(255,255,255,.85)' }}>Students who haven’t paid must clear their bursary fees first.</div>
      </div>
      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 92, display: 'flex', justifyContent: 'space-between', borderRadius: 999, background: 'rgba(0,0,0,.45)', padding: 8, backdropFilter: 'blur(10px)' }}>
        {NOTICE_REACTIONS.map((r, i) => (
          <button
            key={r.k}
            type="button"
            aria-label={r.label}
            aria-pressed={on === i}
            onClick={() => {
              setOn(i);
              api.act(i === 2 ? 'Opening note to office…' : `Reacted: ${r.label}`);
            }}
            style={{ display: 'flex', height: 46, width: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 999, color: '#fff', background: on === i ? 'rgba(255,255,255,.25)' : 'transparent' }}
          >
            <ReactGlyph kind={r.k} size={24} />
          </button>
        ))}
      </div>
      <button type="button" onClick={() => api.act('Opening notice…')} style={{ position: 'absolute', left: 0, right: 0, bottom: 26, textAlign: 'center', fontSize: 15, fontWeight: 600, color: '#fff' }}>
        Read full notice ↑
      </button>
    </Page>
  );
}

/* 207 · Clips viewer */
export function Screen207({ api }: { api: M08Api }) {
  const [liked, setLiked] = useState(false);
  return (
    <Page dark full tab>
      <Photo n={3} style={absFill} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 360, background: 'linear-gradient(to top,rgba(0,0,0,.8),rgba(0,0,0,0))' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 16, display: 'flex', justifyContent: 'center', gap: 24, fontSize: 16, fontWeight: 600, color: '#fff' }}>
        <button type="button" onClick={() => api.act('Connected Clips')} style={{ color: 'rgba(255,255,255,.6)' }}>
          Connected
        </button>
        <button type="button" style={{ color: '#fff', borderBottom: '2px solid #fff', paddingBottom: 4 }}>
          Campus Clips
        </button>
      </div>
      <button type="button" className="hit-44" aria-label="Clip options" onClick={() => api.go('clip-menu')} style={{ position: 'absolute', right: 10, top: 10, display: 'flex', height: 32, width: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'rgba(0,0,0,.35)', color: '#fff' }}>
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      <div style={{ position: 'absolute', right: 12, bottom: 104, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, color: '#fff' }}>
        <button type="button" onClick={() => api.act('Opening profile…')} aria-label="Chidi Okafor profile" style={{ position: 'relative', display: 'inline-flex', marginBottom: 6 }}>
          <Avatar n={5} size={46} />
          <span style={{ position: 'absolute', bottom: -8, left: '50%', transform: 'translateX(-50%)', display: 'flex', height: 20, width: 20, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: '#2bd68c', color: '#000' }}>
            <Plus size={12} strokeWidth={4} aria-hidden="true" />
          </span>
        </button>
        {[
          { icon: Heart, label: '24.1k', onClick: () => { setLiked((l) => !l); api.act(liked ? 'Like removed' : 'Liked'); }, color: liked ? '#ff2d55' : '#ff2d55', fill: true, name: 'Like' },
          { icon: MessageCircle, label: '812', onClick: () => api.go('clips-comments'), color: '', fill: false, name: 'Comments' },
          { icon: Bookmark, label: '1.2k', onClick: () => api.go('clips-comments'), color: '', fill: false, name: 'Save' },
          { icon: Send, label: 'Share', onClick: () => api.act('Opening share sheet…'), color: '', fill: false, name: 'Share' },
        ].map((a) => {
          const Icon = a.icon;
          return (
            <button key={a.label} type="button" aria-label={a.name} onClick={a.onClick} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, fontSize: 12, fontWeight: 600, color: '#fff' }}>
              <Icon size={30} fill={a.fill ? a.color : 'none'} style={a.color ? { color: a.color } : undefined} aria-hidden="true" />
              <span>{a.label}</span>
            </button>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 16, right: 78, bottom: 104, color: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 16, fontWeight: 700 }}>
          @chidi.o <Verified />
        </div>
        <div style={{ marginTop: 4, fontSize: 15, lineHeight: 1.3 }}>POV: you finally find a seat in the library during exams</div>
        <button type="button" onClick={() => api.go('sound-page')} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 13, color: '#fff', textAlign: 'left' }}>
          <G_Music size={14} aria-hidden="true" /> Original sound · chidi.o
        </button>
      </div>
    </Page>
  );
}
