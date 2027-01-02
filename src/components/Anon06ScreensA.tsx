import React, { useState } from 'react';
import {
  Anon06Api,
  AnonAvatar,
  AlertBox,
  Btn,
  CircleBtn,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Flame,
  FRAME_POSTS,
  Ghost,
  GhostRows,
  HashGlyph,
  Info,
  Hourglass,
  LargeTitle,
  LockKeyhole,
  MessageCircle,
  MessageCircleMoreGlyph,
  MessageCircleOffGlyph,
  Mic,
  MinusGlyph,
  MoreHorizontal,
  Nav,
  Note,
  Page,
  PollGlyph,
  PulseCard,
  Row,
  Rows,
  Sheet,
  SmilePlus,
  SkullGlyph,
  Tap,
  Trash2,
  TrendingUp,
  Upload,
  X,
  ImageIcon,
  Share,
  Link2,
  Bookmark,
  Plus,
} from './Anon06Base';

/* ---------------- 129  ·  pulse-feed ---------------- */

export function PulseFeed({ api }: { api: Anon06Api }) {
  const [chip, setChip] = useState('All campus');
  const [seg, setSeg] = useState(0);
  const posts = api.posts.length ? api.posts : FRAME_POSTS.slice(0, 3);
  return (
    <Page tab>
      <LargeTitle
        sub="Whole campus  ·  no names"
        right={
          <>
            <CircleBtn icon={TrendingUp} label="Trending" onClick={() => api.go('pulse-trending')} />
            <CircleBtn icon={Info} label="How anonymity works" onClick={() => api.go('pulse-explainer')} />
          </>
        }
      >
        Anonymous
      </LargeTitle>
      <div className="c06-chiprow" role="tablist" aria-label="Departments">
        {['All campus', 'Computer Science', 'Law', 'Nursing'].map((c) => (
          <button key={c} type="button" className={`c06-chip hit-44${chip === c ? ' on' : ''}`} onClick={() => setChip(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="c06-pad" style={{ paddingTop: 8 }}>
        <div className="c06-seg" role="tablist" aria-label="Order">
          {['Hot', 'New', 'Near you'].map((s, i) => (
            <button
              key={s}
              type="button"
              className={`hit-44${seg === i ? ' on' : ''}`}
              onClick={() => {
                setSeg(i);
                if (i === 2) api.go('anon-near-you');
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, paddingBottom: 150 }}>
        {posts.map((p, i) => (
          <PulseCard key={p.id} post={p} hot={i === 0 && p.hot} onClick={() => api.go('pulse-detail')} onMenu={() => api.go('gist-menu-other')} />
        ))}
      </div>
      <button type="button" className="c06-fab hit-44" onClick={() => api.go('pulse-compose')}>
        <Ghost size={20} aria-hidden="true" /> Say something
      </button>
    </Page>
  );
}

/* ---------------- 130  ·  pulse-detail ---------------- */

export function PulseDetail({ api }: { api: Anon06Api }) {
  const post = api.posts[0] || FRAME_POSTS[0];
  const comments: [string, string][] = [
    ['Anon #1', 'Thursday jollof gang'],
    ['Anon #2', 'Bro it is the smokey one for me'],
    ['Anon #3  ·  you', 'I will never admit I queued twice'],
  ];
  return (
    <Page>
      <Nav title="Gist" backLabel="Anonymous" onBack={api.back} right={<button type="button" className="hit-44" aria-label="Post menu" style={{ border: 0, background: 'none', display: 'inline-flex', alignItems: 'center', color: 'var(--a-ink)' }} onClick={() => api.go('gist-menu-other')}><MoreHorizontal size={24} aria-hidden="true" /></button>} />
      <div style={{ padding: '8px 16px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <AnonAvatar size={44} />
          <div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>Anonymous</div>
            <div style={{ fontSize: 13, color: 'var(--a-l2)' }}>{post.label}  ·  {post.time}</div>
          </div>
          {post.hot ? <span style={{ marginLeft: 'auto', borderRadius: 999, background: 'rgba(255,45,85,0.15)', color: 'var(--a-pink)', padding: '3px 9px', fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Hot</span> : null}
        </div>
        <div style={{ marginTop: 12, fontSize: 20, lineHeight: 1.3, letterSpacing: '-0.01em' }}>{post.text}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          {[
            [<Flame key="f" size={16} aria-hidden="true" />, post.fire],
            [<SmilePlus key="l" size={16} aria-hidden="true" />, post.laugh],
            [<SkullGlyph key="s" size={16} />, post.skull],
            [<SparkleGlyph key="c" size={16} />, '18'],
          ].map(([icon, count], i) => (
            <span key={i} style={{ display: 'inline-flex', height: 36, alignItems: 'center', gap: 6, borderRadius: 999, background: 'var(--a-fill)', padding: '0 14px', fontSize: 15, fontWeight: 600 }}>
              {icon}
              {count}
            </span>
          ))}
        </div>
        <div style={{ marginTop: 20, borderTop: '1px solid var(--a-sep)', paddingTop: 12, fontSize: 15, fontWeight: 600 }}>36 anonymous comments</div>
        {comments.map(([a, t]) => (
          <div key={a} style={{ display: 'flex', gap: 12, marginTop: 12 }}>
            <AnonAvatar size={32} />
            <div style={{ borderRadius: 18, background: 'var(--a-fill)', padding: '8px 14px' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--a-indigo)' }}>{a}</div>
              <div style={{ fontSize: 15 }}>{t}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 12, borderTop: '1px solid var(--a-sep)', background: 'var(--a-card)', padding: '12px 16px 30px' }}>
        <AnonAvatar size={34} />
        <div style={{ display: 'flex', height: 42, flex: 1, alignItems: 'center', borderRadius: 999, background: 'var(--a-fill)', padding: '0 16px', fontSize: 16, color: 'var(--a-l3)' }}>Comment anonymously…</div>
      </div>
    </Page>
  );
}

function SparkleGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 3l1.8 4.9L18.7 9.7l-4.9 1.8L12 16.4l-1.8-4.9L5.3 9.7l4.9-1.8z" />
      <path d="M18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z" />
    </svg>
  );
}

/* ---------------- 131  ·  pulse-compose ---------------- */

function Keyboard() {
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  return (
    <div className="c06-kb" aria-hidden="true">
      <div className="c06-kb-sug">
        <span>jollof</span>
        <span>exam</span>
        <span>lecturer</span>
      </div>
      {rows.map((r, ri) => (
        <div key={r} className="c06-kb-row">
          {ri === 2 ? <span className="c06-kb-key fn">shift</span> : null}
          {r.split('').map((k) => (
            <span key={k} className="c06-kb-key">{k}</span>
          ))}
          {ri === 2 ? <span className="c06-kb-key fn">del</span> : null}
        </div>
      ))}
      <div className="c06-kb-row">
        <span className="c06-kb-key fn wide">123</span>
        <span className="c06-kb-key space">space</span>
        <span className="c06-kb-key go">return</span>
      </div>
    </div>
  );
}

export function PulseCompose({ api }: { api: Anon06Api }) {
  return (
    <Page style={{ height: '100dvh', overflow: 'hidden' }}>
      <Nav
        title="New gist"
        onBack={api.back}
        left={<button type="button" className="c06-textbtn hit-44" onClick={api.back}>Cancel</button>}
        right={<Btn size="sm" onClick={() => api.go('gist-sent')}>Post</Btn>}
      />
      <div style={{ display: 'flex', gap: 12, padding: '12px 16px 0' }}>
        <AnonAvatar size={44} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <button type="button" className="hit-44" onClick={() => api.go('pulse-explainer')} style={{ display: 'inline-flex', width: 'fit-content', alignItems: 'center', gap: 6, borderRadius: 999, background: 'rgba(88,86,214,0.15)', padding: '4px 12px', fontSize: 13, fontWeight: 700, color: 'var(--a-indigo)', border: 0, cursor: 'pointer' }}>
            <LockKeyhole size={13} aria-hidden="true" /> Anonymous  ·  Law
          </button>
          <textarea
            aria-label="Write your anonymous post"
            className="c06-compose-input"
            defaultValue="Honest question: does anybody actually read the course outline?"
            rows={4}
          />
        </div>
      </div>
      <div className="c06-compose-tools">
        <span style={{ display: 'flex', gap: 20, color: 'var(--a-acc)' }}>
          <ImageIcon size={24} aria-hidden="true" />
          <PollGlyph size={24} />
          <Mic size={24} aria-hidden="true" />
          <HashGlyph size={24} />
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--a-l2)' }}>
          212
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <circle cx="11" cy="11" r="9" stroke="var(--a-fill2)" strokeWidth="3" fill="none" />
            <circle cx="11" cy="11" r="9" stroke="var(--a-acc)" strokeWidth="3" fill="none" strokeDasharray="57" strokeDashoffset="20" transform="rotate(-90 11 11)" />
          </svg>
        </span>
      </div>
      <Keyboard />
    </Page>
  );
}

/* ---------------- 132  ·  gists-mine ---------------- */

export function GistsMine({ api }: { api: Anon06Api }) {
  const mine = api.mine.filter((m) => m.postAs !== 'named');
  const posts = mine.length
    ? mine.slice(0, 2).map((m, i) => ({
        id: m.id,
        text: m.text,
        label: m.category || 'Campus',
        time: i === 0 ? '2d' : '5h',
        fire: String(m.upvoteCount || 0),
        laugh: '0',
        skull: '0',
        comments: '0',
      }))
    : [FRAME_POSTS[3], FRAME_POSTS[4]];
  return (
    <Page>
      <Nav title="My anonymous posts" onBack={api.back} />
      <div style={{ padding: '4px 20px 4px', fontSize: 13.5, color: 'var(--a-l2)' }}>Only you can see this list. Nobody else can tell these are yours.</div>
      {posts.map((p, i) => (
        <React.Fragment key={p.id}>
          <PulseCard post={p} compact onClick={() => api.go('pulse-detail')} onMenu={() => api.go('gist-menu-own')} />
          {i === 0 ? (
            <div style={{ margin: '-4px 20px 12px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--a-l2)' }}>
              <Hourglass size={13} /> Disappears in 5 days
            </div>
          ) : null}
        </React.Fragment>
      ))}
    </Page>
  );
}

/* ---------------- 133  ·  gist-menu-other ---------------- */

export function GistMenuOther({ api }: { api: Anon06Api }) {
  const rows: Array<{ icon: React.ComponentType<{ size?: number }>; tone?: string; title: string; sub?: string; chev?: boolean; onClick?: () => void }> = [
    { icon: MessageCircleMoreGlyph, tone: 'var(--a-indigo)', title: 'Reply privately', sub: 'Anonymous chat, no names', chev: true, onClick: () => api.act('Anonymous chat is not built yet') },
    { icon: Flag, tone: 'var(--a-orange)', title: 'Report', chev: true, onClick: () => api.act('Report reasons') },
    { icon: EyeOff, tone: '#34c759', title: 'Hide this post', onClick: () => api.act('Post hidden') },
    { icon: Link2, tone: 'var(--a-blue)', title: 'Copy link', onClick: () => api.act('Link copied') },
    { icon: Share, tone: 'var(--a-blue)', title: 'Share', onClick: () => api.act('Share sheet') },
    { icon: Bookmark, tone: 'var(--a-indigo)', title: 'Save', onClick: () => api.act('Saved to your collection') },
    { icon: MinusGlyph, tone: 'var(--a-l2)', title: 'Show fewer anonymous posts', chev: true, onClick: () => api.act('Show fewer anonymous posts') },
  ];
  return (
    <Page>
      <GhostRows />
      <Sheet title="Anonymous post" onClose={api.back}>
        <Rows className="c06-menu" style={{ margin: '8px 12px 20px' }}>
          {rows.map((r) => (
            <Row key={r.title} icon={r.icon} tone={r.tone} title={r.title} sub={r.sub} chev={r.chev} onClick={r.onClick} />
          ))}
        </Rows>
      </Sheet>
    </Page>
  );
}

/* ---------------- 134  ·  gist-menu-own ---------------- */

export function GistMenuOwn({ api }: { api: Anon06Api }) {
  return (
    <Page>
      <GhostRows />
      <Sheet title="Your anonymous post" onClose={api.back}>
        <Rows style={{ margin: '8px 16px 16px' }}>
          <Row icon={Link2} tone="var(--a-blue)" title="Copy link" onClick={() => api.act('Link copied')} />
          <Row icon={Trash2} tone="var(--a-red)" title="Delete post" danger onClick={() => api.go('gist-delete-confirm')} />
        </Rows>
      </Sheet>
    </Page>
  );
}

/* ---------------- 135  ·  gist-delete-confirm ---------------- */

export function GistDeleteConfirm({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <GhostRows />
      <AlertBox
        dark
        title="Delete this anonymous post?"
        msg="This can’t be undone and replies will go with it."
        actions={[
          { t: 'Cancel', onPick: api.back },
          {
            t: 'Delete',
            danger: true,
            bold: true,
            onPick: () => {
              api.act('Deleted');
              api.go('gists-mine');
            },
          },
        ]}
        onClose={api.back}
      />
    </Page>
  );
}

/* ---------------- 136  ·  gist-attach ---------------- */

export function GistAttach({ api }: { api: Anon06Api }) {
  return (
    <Page dark className="c06-compose136">
      <Nav
        title="New anonymous post"
        onBack={api.back}
        left={<button type="button" className="c06-textbtn hit-44" style={{ color: '#fff' }} onClick={api.back}>Cancel</button>}
        right={<Btn size="sm" onClick={() => api.go('gist-sent')}>Post</Btn>}
      />
      <div style={{ padding: '16px 20px 0', fontSize: 20, fontWeight: 600, lineHeight: 1.3 }}>Who else thinks the library AC is suspiciously cold on purpose?</div>
      <div style={{ margin: '20px', borderRadius: 22, background: 'rgba(255,255,255,0.08)', padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600 }}>
            <PollGlyph size={18} /> Poll
          </span>
          <button type="button" className="hit-44" aria-label="Remove poll" style={{ border: 0, background: 'none', color: 'rgba(255,255,255,0.6)', display: 'inline-flex', alignItems: 'center' }}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {['Yes, it’s a conspiracy', 'No, I’m just thin'].map((t) => (
          <div key={t} style={{ marginTop: 12, borderRadius: 12, background: 'rgba(255,255,255,0.10)', padding: '10px 14px', fontSize: 15 }}>{t}</div>
        ))}
        <div style={{ marginTop: 12, fontSize: 14, fontWeight: 600, color: '#a9a2ff' }}>+ Add option</div>
      </div>
      <div style={{ display: 'flex', gap: 20, padding: '0 20px', color: 'rgba(255,255,255,0.8)' }}>
        <ImageIcon size={24} aria-hidden="true" />
        <span style={{ color: '#a9a2ff' }}><PollGlyph size={24} /></span>
        <Mic size={24} aria-hidden="true" />
        <HashGlyph size={24} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '16px 20px 0', borderRadius: 14, background: 'rgba(255,255,255,0.08)', padding: '10px 14px', fontSize: 13.5, color: 'rgba(255,255,255,0.7)' }}>
        <Ghost size={16} aria-hidden="true" /> Posting as Anonymous  ·  identity sealed
      </div>
    </Page>
  );
}

/* ---------------- 137  ·  gist-media-feed ---------------- */

export function GistMediaFeed({ api }: { api: Anon06Api }) {
  const name = api.user?.fullName || 'GSU Student';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'GS';
  return (
    <Page tab>
      <div className="c06-homehead">
        <span className="c06-av" style={{ width: 34, height: 34, fontSize: 13, background: '#5856d6' }} aria-hidden="true">{initials}</span>
        <span className="c06-brand">
          <span style={{ display: 'inline-flex', height: 24, width: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 7, background: 'var(--a-acc)', color: 'var(--a-on-acc)' }}>
            <Ghost size={14} aria-hidden="true" />
          </span>
          GSU Connect
        </span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button type="button" className="c06-circle hit-44" aria-label="Search"><ImageIcon size={0} /><SearchSvg /></button>
          <button type="button" className="c06-circle hit-44" aria-label="Notifications" onClick={api.notifs}>
            <BellGlyph size={19} />
            <span className="c06-unread" aria-hidden="true" />
          </button>
        </span>
      </div>
      <div className="c06-hometabs" role="tablist" aria-label="Feed tabs">
        <span className="on">For You</span>
        <span>Connections</span>
        <span>Campus</span>
      </div>
      <div style={{ flex: 1, paddingTop: 4 }}>
        <div style={{ padding: '8px 12px' }}>
          <div className="c06-pulse">
            <span className="c06-pulse-dots" aria-hidden="true" />
            <div className="c06-pulse-in" style={{ paddingBottom: 16 }}>
              <div className="c06-pulse-top">
                <span className="c06-abadge">
                  <Ghost size={14} strokeWidth={2.2} aria-hidden="true" /> Anonymous
                </span>
                <span className="c06-pulse-meta" style={{ color: 'rgba(255,255,255,0.65)' }}>Science  ·  20m</span>
              </div>
              <div className="c06-pulse-text sm">Spotted outside the Law faculty this morning</div>
              <div className="c06-photo" style={{ margin: '0 -2px 4px', height: 170 }}>
                <div style={{ position: 'absolute', inset: 0, backdropFilter: 'blur(2px)', background: 'inherit', opacity: 0.4 }} />
              </div>
            </div>
          </div>
        </div>
        <div style={{ padding: '0 12px 8px' }}>
          <div className="c06-pulse">
            <div className="c06-pulse-in">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
                <Ghost size={14} strokeWidth={2.2} aria-hidden="true" /> Anonymous poll
              </div>
              <div className="c06-pulse-text sm" style={{ marginTop: 8 }}>Best cafeteria meal?</div>
              {[['Jollof + chicken', '66%'], ['Moi moi + pap', '34%']].map(([t, pct]) => (
                <div key={t} style={{ display: 'flex', height: 42, alignItems: 'center', marginTop: 8, borderRadius: 12, background: 'rgba(255,255,255,0.10)', padding: '0 14px', fontSize: 15, fontWeight: 600 }}>
                  <span style={{ flex: 1 }}>{t}</span>
                  <span style={{ color: 'rgba(255,255,255,0.6)' }}>{pct}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}

function SearchSvg() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

/* ---------------- 138  ·  gist-react ---------------- */

export function GistReact({ api }: { api: Anon06Api }) {
  const options: Array<{ icon: React.ReactNode; label: string }> = [
    { icon: <Flame size={18} aria-hidden="true" />, label: 'Fire' },
    { icon: <SmilePlus size={18} aria-hidden="true" />, label: 'Laugh' },
    { icon: <SkullGlyph size={18} />, label: 'Skull' },
    { icon: <Heart2 />, label: 'Love' },
    { icon: <Hands />, label: 'Thanks' },
    { icon: <Eye size={18} aria-hidden="true" />, label: 'Look' },
    { icon: <SparkleGlyph size={18} />, label: 'Wow' },
    { icon: <Shrug />, label: 'Salute' },
  ];
  return (
    <Page dark>
      <Nav title="Anonymous" onBack={api.back} />
      <div style={{ margin: '12px 16px 0', borderRadius: 28, background: 'linear-gradient(150deg,#14112f,#271e6b 55%,#4b2fb8)', padding: 20, color: '#fff' }}>
        <div style={{ fontSize: 21, fontWeight: 600, lineHeight: 1.28 }}>Cafeteria jollof on Thursdays is undefeated. Fight me.</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 20, flexWrap: 'wrap' }}>
          {[
            [<Flame key="f" size={16} aria-hidden="true" />, '403', true],
            [<SmilePlus key="l" size={16} aria-hidden="true" />, '98', false],
            [<SkullGlyph key="s" size={16} />, '41', false],
          ].map(([icon, count, on]) => (
            <span key={String(count)} className={`c06-react${on ? ' on' : ''}`}>
              {icon}
              {count}
            </span>
          ))}
        </div>
      </div>
      <div className="c06-react-grid" aria-label="Reaction picker">
        {options.map((o) => (
          <button key={o.label} type="button" className="c06-react-opt hit-44" aria-label={o.label} onClick={() => api.act(`${o.label} reaction`)}>
            {o.icon}
          </button>
        ))}
      </div>
      <div style={{ margin: '12px 16px 0', borderRadius: 22, background: 'rgba(255,255,255,0.08)', padding: 16, textAlign: 'center', color: '#fff' }}>
        <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)' }}>A post with no reactions yet</div>
        <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span className="c06-capsule">Be the first to react</span>
          <SparkleGlyph size={16} />
        </div>
      </div>
    </Page>
  );
}

function Heart2() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 7.6 4 4 0 0 1 19 10.5c0 5.1-7 9.5-7 9.5z" />
    </svg>
  );
}
function Hands() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 13l3-3 4 3 2 2-2 3-4-1zM21 13l-3-3-4 3-2 2 2 3 4-1z" />
    </svg>
  );
}
function Shrug() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12h4l2-2M20 12h-4l-2-2M9 15h6M12 3v4" />
    </svg>
  );
}

/* ---------------- 139  ·  gist-under18 ---------------- */

export function GistUnder18({ api }: { api: Anon06Api }) {
  return (
    <Page dark>
      <Nav title="New anonymous post" onBack={api.back} />
      <div style={{ marginTop: 64, padding: '0 32px', textAlign: 'center' }}>
        <div style={{ margin: '0 auto', display: 'flex', height: 70, width: 70, alignItems: 'center', justifyContent: 'center', borderRadius: 999, background: 'rgba(255,255,255,0.10)' }}>
          <LockKeyhole size={30} aria-hidden="true" />
        </div>
        <div style={{ marginTop: 16, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>Anonymous posting is off for you</div>
        <div style={{ marginTop: 8, fontSize: 15, lineHeight: 1.35, color: 'rgba(255,255,255,0.7)' }}>To keep younger students safer, people under 18 can read Anonymous but can’t post in it. You can still post normally.</div>
      </div>
      <div className="c06-foot">
        <Btn onClick={() => api.act('Opening the Create menu')}>Post normally</Btn>
        <Btn variant="plain" onClick={() => api.act('Community guidelines')}>Learn why</Btn>
      </div>
    </Page>
  );
}

/* ---------------- 140  ·  anon-staff-view ---------------- */

export function AnonStaffView({ api }: { api: Anon06Api }) {
  return (
    <Page>
      <Nav title="Anonymous" onBack={api.back} />
      <Note icon={Eye} tone="indigo">You’re reading as staff. You can’t post or react here, so students can speak freely.</Note>
      <PulseCard
        post={FRAME_POSTS[5]}
        compact
        onMenu={() => api.act('Staff cannot interact with posts')}
        onClick={() => api.act('Read only for staff')}
      />
      <div className="c06-statebox">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--a-l2)' }}>
          <PollGlyph size={14} /> Management view
        </div>
        <div className="c06-metric">
          {[['842', 'posts this week'], ['31%', 'about hostels'], ['−12%', 'vs last week']].map(([v, l]) => (
            <div key={l}>
              <b>{v}</b>
              <span>{l}</span>
            </div>
          ))}
        </div>
        <button type="button" className="hit-44" onClick={() => api.act('Opening Campus insights')} style={{ marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 4, border: 0, background: 'none', padding: 0, fontSize: 14, fontWeight: 600, color: 'var(--a-acc)', cursor: 'pointer' }}>
          Open Campus insights <InsightsDocGlyph size={15} />
        </button>
      </div>
    </Page>
  );
}

/** Bell: notifications, drawn on the repo's 24 grid. */
function BellGlyph({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}
/** Document with bars: the insights page mark the design ends the link with. */
function InsightsDocGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="3" />
      <path d="M8.5 16v-3M12 16V8M15.5 16v-5" />
    </svg>
  );
}

export const ANON06_SCREENS_A: Record<string, React.FC<{ api: Anon06Api }>> = {
  'pulse-feed': PulseFeed,
  'pulse-detail': PulseDetail,
  'pulse-compose': PulseCompose,
  'gists-mine': GistsMine,
  'gist-menu-other': GistMenuOther,
  'gist-menu-own': GistMenuOwn,
  'gist-delete-confirm': GistDeleteConfirm,
  'gist-attach': GistAttach,
  'gist-media-feed': GistMediaFeed,
  'gist-react': GistReact,
  'gist-under18': GistUnder18,
  'anon-staff-view': AnonStaffView,
};

void Tap;
void MessageCircle;
void MessageCircleOffGlyph;
void Upload;
void Copy;
void Plus;
