/*
 * Chapter 08 · Moments, Notices & Clips — screens B (rows 208–219).
 */
import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Send,
  ChevronLeft,
  Compass,
  Flag,
  Globe,
  Heart,
  Image,
  Info,
  Link2,
  Play,
  RefreshCw,
  Share,
  Sparkles,
  Timer,
  Video,
  X,
  Zap,
} from 'lucide-react';
import {
  Avatar,
  Btn,
  CircleBtn,
  G_ArrowUp,
  G_Card,
  G_CircleAlert,
  G_Scissors,
  G_Spinner,
  G_Chevrons,
  G_Clapper,
  G_Gauge,
  G_HandCoins,
  G_Hash,
  G_Music,
  G_PlayCircle,
  G_ThumbsDown,
  Nav,
  Page,
  Photo,
  ReactGlyph,
  Sheet,
  Toggle,
  Verified,
  type M08Api,
  type M08Icon,
} from './Moments08Base';

const absFill: React.CSSProperties = { position: 'absolute', inset: 0 };

/* 208 · Clip menu */
export function Screen208({ api }: { api: M08Api }) {
  const rows: Array<{ t: string; Icon: M08Icon; color: string; chev?: boolean; onClick: () => void }> = [
    { t: 'Tip creator', Icon: G_HandCoins, color: '#f5a300', chev: true, onClick: () => api.go('tip-sheet') },
    { t: 'Save', Icon: Bookmark, color: '#5856d6', onClick: () => api.act('Saved to your collection') },
    { t: 'Copy link', Icon: Link2, color: '#0a84ff', onClick: () => api.act('Link copied') },
    { t: 'Share', Icon: Share, color: '#0a84ff', onClick: () => api.act('Opening share sheet…') },
    { t: 'Not interested', Icon: G_ThumbsDown, color: '#8e8e93', onClick: () => api.act('Folded · fewer Clips like this') },
    { t: 'Report', Icon: Flag, color: '#ff9500', chev: true, onClick: () => api.act('Opening report reasons…') },
  ];
  return (
    <Page dark full>
      <Photo n={11} style={absFill} />
      <Sheet dark title="Clip" height={500} onClose={api.back}>
        <div className="m08-row-wrap" style={{ margin: '0 16px' }}>
          {rows.map((r) => (
            <button key={r.t} type="button" className="m08-row hit-44" onClick={r.onClick} style={{ height: 56 }}>
              <span className="m08-row-ic" style={{ background: r.color, height: 30, width: 30, flex: '0 0 30px', borderRadius: 8, color: '#fff' }}>
                <r.Icon size={17} aria-hidden="true" />
              </span>
              <span className="m08-row-t">{r.t}</span>
              {r.chev ? <ChevronLeft size={18} aria-hidden="true" style={{ transform: 'rotate(180deg)', color: 'var(--m-l3)', flex: 'none' }} /> : null}
            </button>
          ))}
        </div>
      </Sheet>
    </Page>
  );
}

/* 209 · Sound page */
export function Screen209({ api }: { api: M08Api }) {
  return (
    <Page>
      <Nav onBack={api.back} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '0 20px' }}>
        <div style={{ display: 'flex', height: 96, width: 96, flex: '0 0 96px', alignItems: 'center', justifyContent: 'center', borderRadius: 22, background: 'linear-gradient(135deg,#5856d6,#ff2d55)', color: '#fff' }}>
          <G_Music size={40} aria-hidden="true" />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.02em' }}>Original sound</div>
          <div style={{ fontSize: 14, color: 'var(--m-l2)' }}>
            by{' '}
            <button type="button" onClick={() => api.act('Opening profile…')} style={{ display: 'inline', fontWeight: 600, color: 'var(--m-acc)' }}>
              @amina.b
            </button>
          </div>
          <div style={{ fontSize: 13, color: 'var(--m-l2)' }}>184 Clips · 0:15</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, padding: '0 20px', marginTop: 16 }}>
        <Btn size="md" icon={Play} full={false} onClick={() => api.act('Playing sound…')}>Play</Btn>
        <Btn size="md" v="tint" icon={Video} full={false} onClick={() => api.go('clips-create')}>Use this sound</Btn>
      </div>
      <div className="m08-grid3" style={{ marginTop: 16 }}>
        {[3, 6, 9, 11, 2, 8].map((n) => (
          <Photo key={n} n={n} />
        ))}
      </div>
    </Page>
  );
}

/* 210 · Tip a creator · choose an amount */
const TIP_AMOUNTS = ['200', '500', '1,000', '2,000', '5,000', 'Other'];
function GhostBg() {
  return (
    <Page>
      <div style={{ padding: '58px 16px 0' }}>
        <div style={{ height: 92, width: 92, borderRadius: 999, background: 'var(--m-fill)', margin: '0 auto' }} />
        <div style={{ height: 16, width: 150, borderRadius: 8, background: 'var(--m-fill)', margin: '16px auto 0' }} />
        <div style={{ height: 12, width: 110, borderRadius: 6, background: 'var(--m-fill)', margin: '10px auto 0' }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginTop: 28 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ height: 110, borderRadius: 18, background: 'var(--m-fill)' }} />
          ))}
        </div>
        <div style={{ height: 52, borderRadius: 16, background: 'var(--m-fill)', marginTop: 20 }} />
        <div style={{ height: 52, borderRadius: 16, background: 'var(--m-fill)', marginTop: 12 }} />
      </div>
    </Page>
  );
}
export function Screen210({ api }: { api: M08Api }) {
  const [amount, setAmount] = useState('500');
  const [hide, setHide] = useState(false);
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'var(--m-bg)' }} aria-hidden="true" />
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', filter: 'blur(2px)', opacity: 0.9 }} aria-hidden="true">
        <GhostBg />
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.32)' }} aria-hidden="true" />
      <Page style={{ background: 'transparent', alignItems: 'center', justifyContent: 'flex-end', padding: '0 8px 8px' }}>
        <div className="m08-sheet" style={{ width: '100%', height: 560, flex: '0 0 auto' }}>
          <div className="m08-grab" aria-hidden="true" />
          <div className="m08-sheet-head">
            Tip Amina
            <button type="button" className="m08-sheet-x hit-44" aria-label="Close" onClick={api.back}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="m08-sheet-body">
            <div style={{ padding: '0 20px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar n={0} size={44} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 16, fontWeight: 600 }}>
                    Amina Bello <Verified size={13} />
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--m-l2)' }}>for “Faculty Week recap” · Clip</div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginTop: 20 }}>
                {TIP_AMOUNTS.map((a) => {
                  const on = a === amount;
                  return (
                    <button
                      key={a}
                      type="button"
                      className={`hit-44 m08-naira m08-chip${on ? ' on' : ''}`}
                      onClick={() => {
                        if (a === 'Other') {
                          api.act('Other amount');
                          return;
                        }
                        setAmount(a);
                      }}
                    >
                      {a === 'Other' ? 'Other' : `₦${a}`}
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, background: 'var(--m-fill)', padding: '10px 16px', marginTop: 16, fontSize: 15 }}>
                Hide my name<Toggle on={hide} onChange={setHide} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, borderRadius: 16, background: 'var(--m-fill)', padding: '10px 16px', marginTop: 12, fontSize: 15 }}>
                <G_Card size={20} style={{ color: 'var(--m-l2)', flex: 'none' }} aria-hidden="true" />
                <span style={{ flex: 1 }}>Card ending 4242</span>
                <button type="button" onClick={() => api.go('tip-failed')} style={{ color: 'var(--m-acc)' }}>
                  Change
                </button>
              </div>
              <div style={{ marginTop: 12, fontSize: 12.5, lineHeight: 1.3, color: 'var(--m-l2)' }}>90% reaches the creator’s wallet; 10% covers card fees. Tips can’t be refunded.</div>
              <div style={{ marginTop: 16 }}>
                <Btn className="m08-naira" onClick={() => api.go('tip-sent')}>Send ₦{amount} tip</Btn>
              </div>
            </div>
          </div>
        </div>
      </Page>
    </>
  );
}

/* 211 · Tip sent */
export function Screen211({ api }: { api: M08Api }) {
  return (
    <Page>
      <div style={{ marginTop: 96, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 32px', textAlign: 'center' }}>
        <div style={{ display: 'flex', height: 104, width: 104, alignItems: 'center', justifyContent: 'center', borderRadius: 32, background: 'linear-gradient(135deg,#ffd45c,#f5a300)', color: '#fff', boxShadow: '0 18px 30px -12px rgba(0,0,0,.35)' }}>
          <G_HandCoins size={52} strokeWidth={1.8} aria-hidden="true" />
        </div>
        <div style={{ marginTop: 24, fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Tip sent</div>
        <div className="m08-naira" style={{ marginTop: 8, fontSize: 16, color: 'var(--m-l2)', lineHeight: 1.35 }}>₦500 is on its way to Amina’s wallet. She will see your name.</div>
      </div>
      <div className="m08-row-wrap" style={{ margin: '32px 20px 0', borderRadius: 16, padding: '14px 16px', boxShadow: '0 0 0 1px var(--m-sep)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
          <span style={{ color: 'var(--m-l2)' }}>Amount</span>
          <b className="m08-naira">₦500</b>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginTop: 8 }}>
          <span style={{ color: 'var(--m-l2)' }}>Paid with</span>
          <span>Card ···· 4242</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginTop: 8 }}>
          <span style={{ color: 'var(--m-l2)' }}>Reference</span>
          <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 13 }}>TIP-8H3K2Q</span>
        </div>
      </div>
      <div className="m08-foot">
        <Btn onClick={() => api.go('clips-viewer')}>Done</Btn>
        <Btn v="plain" onClick={() => api.act('Receipt saved to Settings')}>Save receipt</Btn>
      </div>
    </Page>
  );
}

/* 212 · Tip not sent · payment failed */
export function Screen212({ api }: { api: M08Api }) {
  return (
    <Page>
      <div style={{ marginTop: 96, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 32px', textAlign: 'center' }}>
        <div style={{ display: 'flex', height: 104, width: 104, alignItems: 'center', justifyContent: 'center', borderRadius: 32, background: 'linear-gradient(135deg,#ff6a5f,#ff3b30)', color: '#fff' }}>
          <G_CircleAlert size={52} strokeWidth={1.8} />
        </div>
        <div style={{ marginTop: 24, fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Tip not sent</div>
        <div style={{ marginTop: 8, fontSize: 16, color: 'var(--m-l2)', lineHeight: 1.35 }}>Your card was declined. You haven’t been charged.</div>
      </div>
      <div className="m08-foot">
        <Btn onClick={() => api.go('tip-sheet')}>Try again</Btn>
        <Btn v="gray" onClick={() => api.act('Bank transfer details ready')}>Pay by bank transfer</Btn>
        <Btn v="plain" onClick={() => api.go('clips-viewer')}>Cancel</Btn>
      </div>
    </Page>
  );
}

/* 213 · Clip comments · write a comment */
type ClipComment = { n: number; handle: string; text: string; time: string; liked?: boolean };
const CLIP_COMMENTS: ClipComment[] = [
  { n: 0, handle: 'amina.b', text: 'This is how I feel before every exam', time: '2h' },
  { n: 3, handle: 'sanigarba', text: 'Sound on, instantly in my head', time: '1h' },
];
const QUICK_EMOJI = ['laugh', 'flame', 'cry', 'clap', 'heart', 'pray'] as const;
export function Screen213({ api }: { api: M08Api }) {
  const [comments, setComments] = useState<ClipComment[]>(CLIP_COMMENTS);
  const [draft, setDraft] = useState('');
  const send = () => {
    if (!draft.trim()) return;
    setComments((c) => [{ n: 1, handle: 'ibro_m', text: draft.trim(), time: 'now' }, ...c]);
    setDraft('');
    api.act('Comment posted');
  };
  return (
    <Page dark full>
      <Photo n={11} style={absFill} />
      <div className="m08-comment-sheet">
        <div className="m08-grab" style={{ margin: '8px auto 4px' }} aria-hidden="true" />
        <div style={{ padding: '12px 0 10px', textAlign: 'center', fontSize: 16, fontWeight: 600, flex: '0 0 auto' }}>1.2k comments</div>
        <div className="m08-scroll m08-noscroll" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
          {comments.map((c) => (
            <div key={`${c.handle}-${c.text}`} style={{ display: 'flex', gap: 12, padding: '8px 16px' }}>
              <Avatar n={c.n} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>
                  {c.handle} <span style={{ fontWeight: 400, color: 'var(--m-l2)' }}>{c.time}</span>
                </div>
                <div style={{ fontSize: 15, marginTop: 1 }}>{c.text}</div>
              </div>
              <button
                type="button"
                className="hit-44"
                aria-label={c.liked ? `Unlike ${c.handle} comment` : `Like ${c.handle} comment`}
                onClick={() => {
                  setComments((list) => list.map((x) => (x === c ? { ...x, liked: !x.liked } : x)));
                  api.act(c.liked ? 'Comment unliked' : 'Comment liked');
                }}
                style={{ display: 'inline-flex', color: c.liked ? '#ff2d55' : 'var(--m-l2)', flex: 'none' }}
              >
                <Heart size={17} fill={c.liked ? '#ff2d55' : 'none'} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <div style={{ flex: '0 0 auto', borderTop: '1px solid var(--m-sep)', background: 'rgba(28,28,30,.92)', padding: '8px 12px 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: 8, color: '#fff' }}>
            {QUICK_EMOJI.map((k) => (
              <button key={k} type="button" className="hit-44" aria-label={`Insert ${k} reaction`} onClick={() => api.act('Reaction added')} style={{ display: 'inline-flex', color: '#fff', opacity: 0.9 }}>
                <ReactGlyph kind={k} size={22} />
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Avatar n={1} size={32} />
            <input
              className="m08-dark"
              aria-label="Add a comment"
              autoFocus
              placeholder="Add a comment…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') send();
              }}
              style={{ height: 40, flex: '1 1 auto', minWidth: 0, borderRadius: 999, border: 0, background: 'rgba(120,120,128,.32)', padding: '0 16px', fontSize: 15, color: '#fff', outline: 'none', caretColor: '#2bd68c' }}
            />
            <button type="button" aria-label="Send comment" className="hit-44" onClick={send} style={{ display: 'flex', height: 36, width: 36, flex: '0 0 36px', alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: '#2bd68c', color: '#000' }}>
              <G_ArrowUp size={20} strokeWidth={3} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 300, background: 'rgba(120,120,128,.35)' }} aria-hidden="true" />
    </Page>
  );
}

/* 214 · Clips · Connected tab, empty and loading (one state at a time) */
export function Screen214({ api }: { api: M08Api }) {
  const loading = api.variant === 'loading';
  return (
    <Page dark full>
      <div style={{ ...absFill, background: loading ? '#000' : '#0d0d0f' }} />
      {loading ? (
        <>
          <Photo n={3} style={{ ...absFill, filter: 'blur(22px) brightness(.55)' }} />
          <div style={{ ...absFill, background: 'rgba(0,0,0,.25)' }} />
        </>
      ) : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 16, display: 'flex', justifyContent: 'center', gap: 24, fontSize: 17, fontWeight: 700, color: '#fff' }}>
        <button type="button" onClick={() => api.go('clips-viewer')} style={{ color: 'rgba(255,255,255,.55)' }}>
          For you
        </button>
        <button type="button" style={{ color: '#fff', borderBottom: '2px solid #fff', paddingBottom: 4 }}>
          Connected
        </button>
      </div>
      {!loading ? (
        <div style={{ position: 'absolute', left: 32, right: 32, top: 206, textAlign: 'center', color: '#fff' }}>
          <div style={{ display: 'flex', height: 70, width: 70, margin: '0 auto', alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'rgba(255,255,255,.1)' }}>
            <G_Clapper size={32} aria-hidden="true" />
          </div>
          <div style={{ marginTop: 12, fontSize: 22, fontWeight: 700, lineHeight: 1.25 }}>No Clips from your connections yet</div>
          <div style={{ marginTop: 4, fontSize: 15, lineHeight: 1.35, color: 'rgba(255,255,255,.6)' }}>Connect with more people and their Clips will show up here.</div>
          <div style={{ marginTop: 16 }}>
            <Btn size="md" v="white" full={false} onClick={() => api.act('Opening people…')}>Find people</Btn>
          </div>
        </div>
      ) : (
        <div style={{ position: 'absolute', left: 24, right: 24, top: '44%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, color: 'rgba(255,255,255,.75)' }}>
          <G_Clapper size={34} aria-hidden="true" />
          <div style={{ width: 170, height: 10, borderRadius: 999, background: 'rgba(255,255,255,.16)' }} />
          <div style={{ width: 110, height: 10, borderRadius: 999, background: 'rgba(255,255,255,.1)' }} />
        </div>
      )}
      <div style={{ position: 'absolute', left: 20, right: 20, bottom: 64, height: 8, borderRadius: 999, background: 'rgba(255,255,255,.15)', animation: 'm08pulse 1.6s ease-in-out infinite' }} aria-hidden="true" />
      <style>{'@keyframes m08pulse{0%,100%{opacity:.45}50%{opacity:1}}'}</style>
    </Page>
  );
}

/* 215 · What are Clips? (first time) */
const CLIPS_INTRO = [
  { Icon: G_PlayCircle, color: '#ff2d55', t: 'Watch', s: 'Swipe up for the next Clip. Double-tap to like. Sound on by default.' },
  { Icon: Video, color: '#007aff', t: 'Make', s: 'Record 15, 30 or 60 seconds. Add captions, music and a cover.' },
  { Icon: Compass, color: '#34c759', t: 'Be found', s: 'Clips show in Explore, your profile’s Clips tab and department pages, even to people you aren’t connected to.' },
];
export function Screen215({ api }: { api: M08Api }) {
  return (
    <Page>
      <div style={{ ...absFill, background: '#000' }} />
      <Sheet height={600} close onClose={api.back}>
        <div style={{ padding: '0 20px 20px' }}>
          <div style={{ textAlign: 'center', fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em' }}>Meet Clips</div>
          <div style={{ marginTop: 4, textAlign: 'center', fontSize: 15, color: 'var(--m-l2)' }}>Short campus videos you can swipe through.</div>
          <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {CLIPS_INTRO.map((it) => (
              <div key={it.t} style={{ display: 'flex', gap: 12 }}>
                <div style={{ display: 'flex', height: 44, width: 44, flex: '0 0 44px', alignItems: 'center', justifyContent: 'center', borderRadius: 14, background: it.color, color: '#fff' }}>
                  <it.Icon size={22} aria-hidden="true" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 600 }}>{it.t}</div>
                  <div style={{ fontSize: 14, lineHeight: 1.3, color: 'var(--m-l2)' }}>{it.s}</div>
                </div>
              </div>
            ))}
          </div>
          <button type="button" aria-label="Read the full guide" onClick={() => api.go('clips-how')} style={{ marginTop: 20, display: 'flex', alignItems: 'flex-start', gap: 8, borderRadius: 16, background: 'var(--m-fill)', padding: 12, fontSize: 13, lineHeight: 1.3, textAlign: 'left', width: '100%' }}>
            <Info size={16} style={{ marginTop: 2, flex: 'none' }} aria-hidden="true" />
            <span>
              <b>Clip vs Moment vs Post?</b> A Clip is a polished video that stays. A Moment disappears in 24 h. A Post is a photo or text in the feed.
            </span>
          </button>
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Btn onClick={() => api.go('clips-viewer')}>Watch Clips</Btn>
            <Btn v="gray" onClick={() => api.go('clips-create')}>Make a Clip</Btn>
          </div>
        </div>
      </Sheet>
    </Page>
  );
}

/* 216 · Clips · the full guide */
const HOW_STEPS = [
  { n: '1', Icon: Video, c: '#ff2d55', t: 'Record', d: 'Hold the button to film up to 60 seconds, in pieces if you like. Delete the last piece any time.' },
  { n: '2', Icon: G_Music, c: '#5856d6', t: 'Add sound and effects', d: 'Pick a song or keep the original sound. Change speed from 0.3× to 3×, add a timer and effects.' },
  { n: '3', Icon: G_Scissors, c: '#ff9500', t: 'Review and trim', d: 'Watch it back, trim the ends, balance music and voice, and choose the cover picture.' },
  { n: '4', Icon: Send, c: '#00875a', t: 'Post it', d: 'Add a caption and topics, choose who can watch, and allow or block comments and ‘use my sound’.' },
];
const HOW_TABLE = [
  ['', 'Post', 'Moment', 'Clip'],
  ['Lasts', 'Forever', '24 hours', 'Forever'],
  ['Shows in', 'Feed · profile', 'Rings on Home', 'Clips tab'],
  ['Length', 'Any', '30 s', '15–60 s'],
];
export function Screen216({ api }: { api: M08Api }) {
  return (
    <Page style={{ height: '100dvh' }}>
      <Nav title="How Clips work" onBack={api.back} />
      <div className="m08-scroll m08-noscroll" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', paddingBottom: 130 }}>
      <div style={{ padding: '4px 20px 0', fontSize: 15, lineHeight: 1.3, color: 'var(--m-l2)' }}>Short vertical videos from students and offices, in a full-screen feed you swipe through.</div>
      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, padding: '0 16px' }}>
        {HOW_STEPS.map((s, i) => (
          <div key={s.n} style={{ display: 'flex', gap: 12, borderRadius: 20, background: 'var(--m-card)', padding: 14, boxShadow: '0 0 0 1px var(--m-sep)' }}>
            <div style={{ display: 'flex', height: 44, width: 44, flex: '0 0 44px', alignItems: 'center', justifyContent: 'center', borderRadius: 14, background: s.c, color: '#fff' }}>
              <s.Icon size={22} aria-hidden="true" />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em' }}>
                <span style={{ marginRight: 6, color: 'var(--m-l2)' }}>{s.n}</span>
                {s.t}
              </div>
              <div style={{ marginTop: 2, fontSize: 13.5, lineHeight: 1.3, color: 'var(--m-l2)' }}>{s.d}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ padding: '20px 24px 6px', fontSize: 13, fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase', color: 'var(--m-l2)' }}>Posts, Moments and Clips</div>
      <div style={{ margin: '0 16px', overflow: 'hidden', borderRadius: 20, background: 'var(--m-card)', fontSize: 13, boxShadow: '0 0 0 1px var(--m-sep)' }}>
        {HOW_TABLE.map((r, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 4, padding: '8px 12px', borderTop: i ? '1px solid var(--m-sep)' : 0, background: i === 0 ? 'var(--m-fill)' : undefined, fontWeight: i === 0 ? 700 : undefined }}>
            {r.map((c, j) => (
              <div key={j} style={{ color: j === 0 ? 'var(--m-l2)' : j === 3 && i > 0 ? 'var(--m-acc)' : undefined, fontWeight: j === 3 && i > 0 ? 600 : undefined }}>{c}</div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12, display: 'flex', gap: 10, alignItems: 'flex-start', borderRadius: 16, background: 'var(--m-acc-soft)', color: 'var(--m-acc)', padding: 14, marginLeft: 20, marginRight: 20, fontSize: 13.5, lineHeight: 1.3 }}>
        <Sparkles size={18} style={{ marginTop: 1, flex: 'none' }} aria-hidden="true" />
        <div>Anyone can like, comment, save and ‘Use this sound’. Offices post Clips too, marked Official.</div>
      </div>
      </div>
      <div className="m08-foot">
        <Btn icon={Video} onClick={() => api.go('clips-create')}>Make my first Clip</Btn>
        <Btn v="plain" onClick={() => api.go('clips-viewer')}>Watch Clips</Btn>
      </div>
    </Page>
  );
}

/* 217 · Record a Clip */
export function Screen217({ api }: { api: M08Api }) {
  const [len, setLen] = useState('30s');
  return (
    <Page dark full>
      <Photo n={4} style={absFill} />
      <div style={{ position: 'absolute', left: 16, right: 16, top: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <CircleBtn icon={X} tone="glass" size={38} label="Close camera" onClick={() => api.act('Opening discard options…')} />
        <button type="button" onClick={() => api.act('Opening music picker…')} style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 999, background: 'rgba(0,0,0,.4)', padding: '8px 16px', fontSize: 14, fontWeight: 600, color: '#fff' }}>
          <G_Music size={15} aria-hidden="true" /> Add sound
        </button>
        <CircleBtn icon={RefreshCw} tone="glass" size={38} label="Flip camera" onClick={() => api.act('Flip camera')} />
      </div>
      <div style={{ position: 'absolute', right: 16, top: 96, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[
          { Icon: Timer, label: 'Timer' },
          { Icon: G_Gauge, label: 'Speed' },
          { Icon: Sparkles, label: 'Effects' },
          { Icon: Zap, label: 'Flash' },
        ].map((t) => (
          <CircleBtn key={t.label} icon={t.Icon} tone="glass" size={38} label={t.label} onClick={() => api.act(`${t.label} tool`)} />
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 108, display: 'flex', justifyContent: 'center', gap: 12 }}>
        {['15s', '30s', '60s'].map((t) => {
          const on = t === len;
          return (
            <button key={t} type="button" aria-pressed={on} onClick={() => setLen(t)} style={{ borderRadius: 999, padding: '6px 16px', fontSize: 14, fontWeight: 600, background: on ? '#fff' : 'rgba(0,0,0,.4)', color: on ? '#000' : '#fff' }}>
              {t}
            </button>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '0 32px' }}>
        <CircleBtn icon={Image} tone="glass" size={46} label="Open gallery" onClick={() => api.act('Opening gallery…')} />
        <button type="button" aria-label="Record Clip, continue to post" onClick={() => api.go('clips-publish')} className="hit-44" style={{ display: 'flex', height: 78, width: 78, alignItems: 'center', justifyContent: 'center', borderRadius: 999, border: '5px solid #fff' }}>
          <span style={{ display: 'block', height: 56, width: 56, borderRadius: 999, background: '#ff3b30' }} />
        </button>
        <div style={{ width: 46 }} aria-hidden="true" />
      </div>
    </Page>
  );
}

/* 218 · Post a Clip */
function Field({ label, value, onChange, Icon, right, onClick }: { label: string; value: string; onChange?: (v: string) => void; Icon?: M08Icon; right?: React.ReactNode; onClick?: () => void }) {
  const box = (
    <div style={{ display: 'flex', height: 54, alignItems: 'center', gap: 12, borderRadius: 16, background: 'var(--m-fill)', padding: '0 16px', fontSize: 17, textAlign: 'left', width: '100%' }}>
      {Icon ? <Icon size={20} style={{ color: 'var(--m-l2)', flex: 'none' }} aria-hidden="true" /> : null}
      {onChange ? (
        <input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} style={{ flex: 1, minWidth: 0, border: 0, background: 'transparent', color: 'var(--m-ink)', fontSize: 17, outline: 'none', textOverflow: 'ellipsis' }} />
      ) : (
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</span>
      )}
      {right}
    </div>
  );
  return (
    <div>
      <div style={{ marginBottom: 6, padding: '0 4px', fontSize: 13, fontWeight: 600, color: 'var(--m-l2)' }}>{label}</div>
      {onClick ? (
        <button type="button" onClick={onClick} style={{ display: 'block', width: '100%' }}>
          {box}
        </button>
      ) : (
        box
      )}
    </div>
  );
}
export function Screen218({ api }: { api: M08Api }) {
  const [caption, setCaption] = useState('POV: you found a seat in the library during exams');
  const [topics, setTopics] = useState('#ExamSeason #GSU');
  const [audience, setAudience] = useState('Everyone');
  const [comments, setComments] = useState(true);
  const [sound, setSound] = useState(true);
  const [audOpen, setAudOpen] = useState(false);
  return (
    <Page>
      <Nav title="New Clip" onBack={api.back} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '12px 20px 0' }}>
        <Field label="Caption" value={caption} onChange={setCaption} />
        <Field label="Topics" value={topics} onChange={setTopics} Icon={G_Hash} />
        <Field label="Who can watch" value={audience} Icon={Globe} right={<G_Chevrons size={18} style={{ color: 'var(--m-l2)', flex: 'none' }} aria-hidden="true" />} onClick={() => setAudOpen(true)} />
      </div>
      <div style={{ margin: '24px 16px 0', overflow: 'hidden', borderRadius: 22, background: 'var(--m-card)' }}>
        <div style={{ display: 'flex', minHeight: 52, alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', fontSize: 17 }}>
          Allow comments
          <Toggle on={comments} onChange={setComments} />
        </div>
        <div style={{ display: 'flex', minHeight: 52, alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', fontSize: 17, borderTop: '1px solid var(--m-sep)' }}>
          Others can use my sound
          <Toggle on={sound} onChange={setSound} />
        </div>
      </div>
      <div className="m08-foot">
        <Btn
          onClick={() => {
            api.act('Clip posted');
            api.go('clips-viewer');
          }}
        >
          Post Clip
        </Btn>
      </div>
      {audOpen ? (
        <Sheet title="Who can watch" close onClose={() => setAudOpen(false)}>
          <div style={{ padding: '0 16px 16px' }}>
            {['Everyone', 'Connections', 'Department'].map((a) => (
              <button
                key={a}
                type="button"
                className="m08-row hit-44"
                onClick={() => {
                  setAudience(a);
                  setAudOpen(false);
                }}
                style={{ height: 52, padding: '0 8px' }}
              >
                <span style={{ flex: 1, textAlign: 'left' }}>{a}</span>
                {audience === a ? <CheckCircle2 size={20} style={{ color: 'var(--m-acc)' }} aria-hidden="true" /> : null}
              </button>
            ))}
          </div>
        </Sheet>
      ) : null}
    </Page>
  );
}

/* 219 · Clips · comments */
const VIEWER_COMMENTS = [
  { n: 0, handle: 'amina.b', text: 'This is too accurate' },
  { n: 3, handle: 'sanigarba', text: 'Third floor is a myth' },
  { n: 4, handle: 'zee.aliyu', text: 'I cried in the corridor' },
];
export function Screen219({ api }: { api: M08Api }) {
  const [liked, setLiked] = useState<number[]>([]);
  return (
    <Page dark full>
      <Photo n={3} style={absFill} />
      <Sheet dark title="812 comments" height={470} onClose={api.back}>
        <div style={{ padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {VIEWER_COMMENTS.map((c, i) => {
            const on = liked.includes(i);
            return (
              <div key={c.handle} style={{ display: 'flex', gap: 12 }}>
                <Avatar n={c.n} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: 'var(--m-l2)' }}>{c.handle}</div>
                  <div style={{ fontSize: 15, marginTop: 1 }}>{c.text}</div>
                </div>
                <button
                  type="button"
                  className="hit-44"
                  aria-label={on ? `Unlike ${c.handle} comment` : `Like ${c.handle} comment`}
                  onClick={() => {
                    setLiked((l) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]));
                    api.act(on ? 'Comment unliked' : 'Comment liked');
                  }}
                  style={{ display: 'inline-flex', color: on ? '#ff2d55' : 'var(--m-l2)', flex: 'none' }}
                >
                  <Heart size={18} fill={on ? '#ff2d55' : 'none'} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </Sheet>
    </Page>
  );
}
