import React, { useState } from 'react';
import {
  BellOff, Check, ChevronRight, Lock, Volume2 as Music, IdCard as ScanFace, ShieldCheck, Phone as Smartphone, Trash2, UserRound as User, Vibrate,
} from './system/icons/final';
import {
  Badge, Btn, CheckDot, Modal, Nav, Radio, Row, Rows, Sheet, Toggle, type Api, type Icon,
} from './Settings17Base';

const T = (api: Api, m: string) => api.act(m);

export function SettingsLangSheet({ api }: { api: Api }) {
  const [lang, setLang] = useState('English');
  const langs: [string, string][] = [['English', 'Default'], ['Pidgin', 'Naija English'], ['Hausa', 'Harshen Hausa']];
  return (
    <div className="st-page st-dim">
      <div className="st-dim-page">
        <div className="st-nav"><div className="st-nav-c"><div className="st-nav-t">Settings</div></div></div>
      </div>
      <Sheet title="Language" onClose={api.back}>
        <div className="st-sheet-opts">
          {langs.map(([l, s]) => (
            <button key={l} type="button" className="st-row2 hit-44" onClick={() => { setLang(l); T(api, `${l} selected`); }} style={{ background: 'transparent', alignItems: 'center' }}>
              <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>{l}</span><span className="st-row2-s">{s}</span></span>
              {lang === l ? <Check size={20} style={{ color: 'var(--st-green)' }} aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

export function SignoutAlert({ api }: { api: Api }) {
  return (
    <div className="st-page st-dim">
      <div className="st-dim-page">
        <div className="st-nav"><div className="st-nav-c"><div className="st-nav-t">Settings</div></div></div>
      </div>
      <div className="st-alert-wrap" role="dialog" aria-modal="true" aria-label="Sign out">
        <div className="st-alert">
          <div className="st-alert-t">Sign out of GSU Connect?</div>
          <div className="st-alert-m">Your drafts stay on this device.</div>
          <div className="st-alert-a">
            <button type="button" className="st-alert-btn hit-44" style={{ color: 'var(--st-green)' }} onClick={api.back}>Cancel</button>
            <button type="button" className="st-alert-btn hit-44" style={{ color: 'var(--st-red)' }} onClick={() => ext(api, 'auth-welcome', 'Sign out')}>Sign out</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ext(api: Api, id: string, title: string) { api.external(id, title); }

export function DeleteAccount({ api }: { api: Api }) {
  const [typed, setTyped] = useState('DELETE');
  const ok = typed.trim().toUpperCase() === 'DELETE';
  return (
    <div className="st-page">
      <Nav title="Delete account" leftText="Account" onBack={api.back} />
      <div className="st-center-hero" style={{ paddingTop: 18 }}>
        <span className="st-hero-ico" style={{ background: 'linear-gradient(135deg,#ff6961,#ff3b30)' }} aria-hidden="true"><Trash2 size={32} /></span>
        <div className="st-hero-t" style={{ fontSize: 21 }}>This can’t be undone</div>
        <div className="st-hero-s">Your posts, chats, badges and streak will be permanently deleted after 30 days.</div>
      </div>
      <div className="st-field-label" style={{ padding: '14px 20px 0' }}>Type DELETE to confirm</div>
      <div className="st-pad" style={{ marginTop: 6 }}>
        <input className="st-input-box st-input-edit" aria-label="Type DELETE to confirm" value={typed} onChange={(e) => setTyped(e.target.value)} style={{ boxShadow: ok ? '0 0 0 2px var(--st-green)' : undefined }} />
      </div>
      <div className="st-foot">
        <Btn v="dangerFill" disabled={!ok} onClick={() => api.go('delete-account-rest')}>Delete my account</Btn>
        <button type="button" className="st-link-btn hit-44" style={{ color: 'var(--st-green)', fontWeight: 600 }} onClick={() => api.back()}>Keep my account</button>
      </div>
    </div>
  );
}

export function DeleteAccountRest({ api }: { api: Api }) {
  const [reason, setReason] = useState('I’m taking a break');
  const reasons = ['I’m taking a break', 'Too many notifications', 'Privacy concerns', 'Something else'];
  return (
    <div className="st-page">
      <Nav title="Delete account" onBack={api.back} />
      <div className="st-note gold" style={{ marginTop: 6 }}>Your profile, posts and chats are removed after <b>30 days</b>. Sign in any time before then to cancel.</div>
      <div className="st-field-label" style={{ padding: '14px 20px 0' }}>Confirm with your password</div>
      <div className="st-pad" style={{ marginTop: 6 }}>
        <div className="st-input-box st-focus-green"><Lock size={15} aria-hidden="true" /><span>•••••••••••</span></div>
      </div>
      <div className="st-pad" style={{ marginTop: 14 }}>
        <div className="st-reasons">
          <div style={{ fontWeight: 600, fontSize: 13, padding: '10px 12px 2px' }}>Why are you leaving? (optional)</div>
          {reasons.map((r) => (
            <button key={r} type="button" className="st-reason hit-44" onClick={() => setReason(r)} aria-pressed={reason === r}>
              <span className={`st-reason-radio${reason === r ? ' on' : ''}`} aria-hidden="true" />
              <span style={{ fontSize: 13 }}>{r}</span>
            </button>
          ))}
        </div>
        <div style={{ marginTop: 12 }}><Btn v="dangerFill" onClick={() => api.go('delete-scheduled')}>Delete my account</Btn></div>
      </div>
    </div>
  );
}

export function DeleteScheduled({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <div className="st-center-hero" style={{ paddingTop: 62 }}>
        <span className="st-hero-ico" style={{ background: 'linear-gradient(135deg,#ffb340,#ff9500)' }} aria-hidden="true"><Trash2 size={30} /></span>
        <div className="st-hero-t" style={{ fontSize: 21 }}>Deletion scheduled</div>
        <div className="st-hero-s">Your account will be removed on 11 April 2027. Sign in before then and everything comes back.</div>
      </div>
      <div className="st-foot">
        <Btn onClick={() => { T(api, 'Deletion cancelled · welcome back'); api.go('settings-home'); }}>Keep my account</Btn>
        <button type="button" className="st-link-btn hit-44" style={{ color: 'var(--st-green)', fontWeight: 600 }} onClick={() => ext(api, 'auth-welcome', 'Sign out')}>Sign out</button>
      </div>
    </div>
  );
}

export function SettingsPassword({ api }: { api: Api }) {
  const [cur, setCur] = useState('••••••••••');
  const [nw, setNw] = useState('••••••••');
  const [cf, setCf] = useState('');
  const strength = nw.length >= 8 ? 'Strong' : 'Too short';
  return (
    <div className="st-page">
      <Nav title="Password" leftText="Account" right={<button type="button" className="st-nav-save hit-44" onClick={() => api.go('settings-mistakes')}>Save</button>} onBack={api.back} />
      <div className="st-field-label" style={{ padding: '8px 20px 0' }}>Current password</div>
      <div className="st-pad" style={{ marginTop: 6 }}><input className="st-input-box st-input-edit" type="password" aria-label="Current password" value={cur} onChange={(e) => setCur(e.target.value)} /></div>
      <div className="st-field-label" style={{ padding: '14px 20px 0' }}>New password</div>
      <div className="st-pad" style={{ marginTop: 6 }}>
        <input className="st-input-box st-input-edit st-focus-green" type="password" aria-label="New password" value={nw} onChange={(e) => setNw(e.target.value)} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <span style={{ flex: 1, height: 4, borderRadius: 99, background: 'var(--st-green)' }} aria-hidden="true" />
          <span style={{ fontSize: 11, color: 'var(--st-green)', fontWeight: 600 }}>{strength}</span>
        </div>
      </div>
      <div className="st-field-label" style={{ padding: '12px 20px 0' }}>Confirm</div>
      <div className="st-pad" style={{ marginTop: 6 }}><input className="st-input-box st-input-edit" type="password" aria-label="Confirm new password" placeholder="Repeat new password" value={cf} onChange={(e) => setCf(e.target.value)} /></div>
      <div className="st-keyboard" aria-hidden="true">
        {['q w e r t y u i o p', 'a s d f g h j k l', 'z x c v b n m'].map((r) => (
          <div key={r} className="st-kb-row">{r.split(' ').map((k) => <span key={k} className="st-kb-key">{k}</span>)}</div>
        ))}
        <div className="st-kb-row"><span className="st-kb-key wide">space</span><span className="st-kb-key go">return</span></div>
      </div>
    </div>
  );
}

export function SettingsVerify({ api }: { api: Api }) {
  const [badge, setBadge] = useState('Verified student');
  const opts: [string, string, string, string][] = [
    ['Verified student', 'Class rep, creator, society leader', '#1e8f55', 'shield'],
    ['Official office', 'Registry, Bursary, Faculty, Departments', '#c98a00', 'badge'],
    ['Lecturer', 'Staff ID required', '#007aff', 'brief'],
  ];
  return (
    <div className="st-page">
      <Nav title="Get verified" leftText="Settings" onBack={api.back} />
      <div className="st-center-hero" style={{ paddingTop: 10, paddingBottom: 8 }}>
        <span className="st-hero-ico" style={{ background: 'linear-gradient(135deg,#ffb340,#ff9500)', width: 52, height: 52 }} aria-hidden="true"><ShieldCheck size={26} /></span>
        <div style={{ fontWeight: 700, fontSize: 17, marginTop: 8 }}>Show people it’s really you</div>
      </div>
      <div className="st-group-h" style={{ paddingLeft: 20, paddingTop: 6 }}>Choose a badge</div>
      <Rows>
        {opts.map(([t, s, c]) => (
          <button key={t} type="button" className="st-row2 hit-44" onClick={() => setBadge(t)}>
            <span className="st-ico" style={{ background: c }} aria-hidden="true"><ShieldCheck size={16} /></span>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 600 }}>{t}</span><span className="st-row2-s">{s}</span></span>
            {badge === t ? <Check size={20} style={{ color: 'var(--st-green)' }} aria-hidden="true" /> : null}
          </button>
        ))}
      </Rows>
      <div className="st-foot"><Btn onClick={() => api.go('verify-request')}>Submit for review</Btn></div>
    </div>
  );
}

export function ChatNotifsOne({ api }: { api: Api }) {
  const [mode, setMode] = useState('All messages');
  const [vibe, setVibe] = useState(true);
  const modes: [Icon, string, string][] = [
    [Check, 'All messages', ''],
    [ChevronRight, 'Mentions only', ''],
    [BellOff, 'Mute', '8 hours · 1 week · always'],
  ];
  return (
    <div className="st-page">
      <Nav title="Hostel B · Girls" onBack={api.back} />
      <div style={{ marginTop: 8 }}>
        {modes.map(([Ico, t, s]) => (
          <button key={t} type="button" className="st-row2 hit-44" onClick={() => { if (t !== 'Mute') setMode(t); else T(api, 'Mute times'); }}>
            <span className={`st-ico ${t === 'All messages' ? 'on-soft' : ''}`} style={{ background: t === 'All messages' ? 'var(--st-green)' : t === 'Mentions only' ? '#007aff' : '#ff9500' }} aria-hidden="true"><Ico size={16} /></span>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 600 }}>{t}</span>{s ? <span className="st-row2-s">{s}</span> : null}</span>
            {t === 'All messages' && mode === 'All messages' ? <Check size={20} style={{ color: 'var(--st-green)' }} aria-hidden="true" /> : null}
            {t === 'Mute' ? <ChevronRight size={18} className="st-chev" aria-hidden="true" /> : null}
          </button>
        ))}
        <button type="button" className="st-row2 hit-44" onClick={() => T(api, 'Notification sound · Pop')}>
          <span className="st-ico" style={{ background: '#ff2d55' }} aria-hidden="true"><Music size={16} /></span>
          <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 600 }}>Notification sound</span></span>
          <span className="st-muted">Pop</span>
          <ChevronRight size={18} className="st-chev" aria-hidden="true" />
        </button>
        <div className="st-row2 st-static-row">
          <span className="st-ico" style={{ background: '#5856d6' }} aria-hidden="true"><Smartphone size={16} /></span>
          <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 600 }}>Vibrate</span></span>
          <Toggle on={vibe} onChange={setVibe} label="Vibrate" />
        </div>
      </div>
    </div>
  );
}
