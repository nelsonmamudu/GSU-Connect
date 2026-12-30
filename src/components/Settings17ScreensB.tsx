import React, { useState } from 'react';
import {
  ArrowLeft, Ban, BadgeCheck, Bell, Check, ChevronRight, AlertCircle as CircleAlert, Clock, Download, Eye, FileText, Flag, Scale as Gavel, HandHeart as HeartHandshake, HeartPulse, Contact as HelpCircle, Info, Globe as Languages, CheckCheck as ListChecks, Lock, Mail, MessageCircle, Phone, Play, IdCard as ScanFace, Search, ShieldCheck, ShieldAlert as Siren, Phone as Smartphone, Sparkles, TriangleAlert, UserRound as User, UserCheck, X,
} from './system/icons/final';
import {
  Avatar, Badge, Btn, CheckDot, Field, Modal, Nav, Radio, Row, Rows, SearchBox, Sheet, Toggle, type Api, type Icon,
} from './Settings17Base';

const T = (api: Api, m: string) => api.act(m);

export function SettingsApplock({ api }: { api: Api }) {
  const [on, setOn] = useState(true);
  const [when, setWhen] = useState('After 1 minute');
  const [pw, setPw] = useState(true);
  const [del, setDel] = useState(true);
  const [lists, setLists] = useState(false);
  const [hide, setHide] = useState(true);
  const times = ['Immediately', 'After 1 minute', 'After 5 minutes', 'After 1 hour'];
  return (
    <div className="st-page st-scroll">
      <Nav title="App Lock" leftText="Privacy" onBack={api.back} />
      <Rows style={{ marginTop: 12 }}>
        <Row icon={ScanFace} color="#34c759" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Use Face ID</span>} right={<Toggle on={on} onChange={setOn} label="Use Face ID" />} staticRow />
      </Rows>
      <div className="st-muted" style={{ padding: '8px 32px 0' }}>You stay signed in. App Lock only protects this phone. If Face ID fails three times you can use your phone’s passcode.</div>
      <div className="st-group-h" style={{ marginTop: 20, paddingLeft: 20 }}>Require Face ID</div>
      <Rows>
        {times.map((t) => (
          <button key={t} type="button" className="st-row2 hit-44" onClick={() => setWhen(t)}>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>{t}</span></span>
            <Radio on={when === t} />
          </button>
        ))}
      </Rows>
      <div className="st-group-h" style={{ marginTop: 20, paddingLeft: 20 }}>Also ask before</div>
      <Rows>
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Changing my password</span>} right={<Toggle on={pw} onChange={setPw} label="Changing my password" />} staticRow />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Deleting my account</span>} right={<Toggle on={del} onChange={setDel} label="Deleting my account" />} staticRow />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Opening Blocked & Muted lists</span>} right={<Toggle on={lists} onChange={setLists} label="Opening Blocked and Muted lists" />} staticRow />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Hide preview in app switcher</span>} right={<Toggle on={hide} onChange={setHide} label="Hide preview in app switcher" />} staticRow />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Preview the lock screen</span>} chev onClick={() => T(api, 'Lock screen preview')} />
      </Rows>
    </div>
  );
}

export function SettingsSafety({ api }: { api: Api }) {
  return (
    <div className="st-page st-scroll">
      <Nav title="Safety center" leftText="Settings" onBack={api.back} />
      <div className="st-center-hero" style={{ paddingTop: 18 }}>
        <span className="st-hero-ico" style={{ background: 'linear-gradient(135deg,#1fa855,#0c6e3a)' }} aria-hidden="true"><ShieldCheck size={34} /></span>
        <div className="st-hero-t" style={{ fontSize: 21 }}>How we keep you safe</div>
      </div>
      <Rows style={{ marginTop: 8 }}>
        <Row icon={HeartHandshake} color="#ff3b30" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Get help now</span>} sub="Counselling & emergency lines" chev onClick={() => api.go('get-help')} />
        <Row icon={Flag} color="#ff3b30" title={<span style={{ fontSize: 15, fontWeight: 500 }}>My reports</span>} sub="2 resolved · 1 in review" chev onClick={() => api.go('my-reports')} />
        <Row icon={Gavel} color="#5856d6" title={<span style={{ fontSize: 15, fontWeight: 500 }}>How moderation works</span>} chev onClick={() => api.go('moderation-how')} />
        <Row icon={HeartPulse} color="#007aff" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Support & counselling</span>} chev onClick={() => api.go('get-help')} />
        <Row icon={FileText} color="#8e8e93" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Community guidelines</span>} chev onClick={() => ext(api, 'legal-guidelines', 'Guidelines')} />
      </Rows>
      <div className="st-sec-h">This month</div>
      <div className="st-kvbox" style={{ marginTop: 0 }}>
        <button type="button" className="st-kv st-kv-btn hit-44" onClick={() => api.go('moderation-how')}><span className="st-kv-l">Reports reviewed</span><span className="st-kv-v" style={{ color: 'var(--st-l2)' }}>1,204</span></button>
        <button type="button" className="st-kv st-kv-btn hit-44" onClick={() => api.go('moderation-how')}><span className="st-kv-l">Median review time</span><span className="st-kv-v" style={{ color: 'var(--st-l2)' }}>3.1 hours</span></button>
      </div>
    </div>
  );
}

function ext(api: Api, id: string, title: string) { api.external(id, title); }

export function ModerationHow({ api }: { api: Api }) {
  const steps: [Icon, string, string][] = [
    [Flag, '1 · You report', 'Anyone can report a post, comment, chat or person. They’re never told it was you.'],
    [Eye, '2 · A person looks', 'A trained moderator reads it, usually within 24 hours.'],
    [Gavel, '3 · A decision', 'Dismissed, removed, or removed with a strike. You’ll see the result.'],
    [HeartHandshake, '4 · You can appeal', 'If your content was removed you can ask for a second look.'],
  ];
  return (
    <div className="st-page">
      <Nav title="How moderation works" leftText="Safety" onBack={api.back} />
      <div className="st-steps">
        {steps.map(([Ico, t, s]) => (
          <div key={t} className="st-step">
            <span className="st-step-ico" aria-hidden="true"><Ico size={18} /></span>
            <span><span className="st-step-t">{t}</span><span className="st-step-s">{s}</span></span>
          </div>
        ))}
      </div>
      <Rows style={{ marginTop: 18 }}>
        <Row icon={ListChecks} color="#34c759" title="My reports" chev onClick={() => api.go('my-reports')} />
        <Row icon={TriangleAlert} color="#ff9500" title="My strikes" chev onClick={() => api.go('my-strikes')} />
      </Rows>
    </div>
  );
}

export function MyReports({ api }: { api: Api }) {
  const reps: [string, string, string, string][] = [
    ['Post by @sani', 'Action taken · post removed', 'green', 'report-done'],
    ['Comment on Clash', 'No action needed', 'gray', 'report-done'],
    ['Chat with @unknown', 'Reviewing', 'orange', 'report-done'],
  ];
  return (
    <div className="st-page">
      <Nav title="My reports" leftText="Safety" onBack={api.back} />
      <div style={{ marginTop: 8 }}>
        {reps.map(([t, s, tone, to]) => (
          <button key={t} type="button" className="st-row2 hit-44" style={{ alignItems: 'center' }} onClick={() => { if (to === 'report-done') T(api, s); else api.go(to as never); }}>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 600 }}>{t}</span><span style={{ display: 'inline-block', marginTop: 6 }}><span className={`st-tag ${tone}`}>{s}</span></span></span>
            <ChevronRight size={18} className="st-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function MyStrikes({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="My strikes" leftText="Safety" onBack={api.back} />
      <div className="st-strikes-row">
        {[0, 1, 2].map((i) => <span key={i} className={`st-strike-tile${i === 0 ? ' on' : ''}`} aria-hidden="true">{i === 0 ? '!' : '—'}</span>)}
      </div>
      <div className="st-center" style={{ fontWeight: 600 }}>1 of 3 strikes</div>
      <div style={{ marginTop: 18 }}>
        <button type="button" className="st-row2 hit-44" onClick={() => T(api, 'Removed post opens')}>
          <span className="st-ico" style={{ background: '#ff9500' }} aria-hidden="true"><TriangleAlert size={18} /></span>
          <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 600 }}>Bullying or harassment</span><span className="st-row2-s">12 Dec 2026 · ends 12 Mar 2027</span></span>
          <ChevronRight size={18} className="st-chev" aria-hidden="true" />
        </button>
      </div>
      <div className="st-muted" style={{ padding: '12px 20px 0' }}>Strikes expire after 90 days. Three strikes within that time pause your account for 7 days.</div>
    </div>
  );
}

export function AppealWrite({ api }: { api: Api }) {
  const [text, setText] = useState('I was quoting a joke from the group chat and never meant to target anyone.');
  const [sent, setSent] = useState(false);
  return (
    <div className="st-page">
      <Nav title="Appeal" right={<button type="button" className="st-nav-save hit-44" onClick={() => { setSent(true); T(api, 'Appeal sent · we’ll answer in 2 days'); }}>Send</button>} />
      <div className="st-muted" style={{ padding: '6px 20px 0' }}>Tell the reviewer why this was a mistake. A different person will look.</div>
      <div className="st-pad" style={{ marginTop: 12 }}>
        <textarea className="st-textarea" aria-label="Appeal" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="st-muted" style={{ textAlign: 'right', fontSize: 11, marginTop: 4 }}>{text.length} / 500</div>
        <button type="button" className="st-link-btn hit-44" style={{ marginTop: 10 }} onClick={() => T(api, 'Proof added')}><span style={{ color: 'var(--st-green)', fontWeight: 600 }}>＋ Add proof</span></button>
      </div>
      {sent ? <div className="st-note fill">Sent · under review. We’ll answer in 2 days.</div> : null}
    </div>
  );
}

export function VerifyRequest({ api }: { api: Api }) {
  const [sent, setSent] = useState(true);
  return (
    <div className="st-page">
      <Nav title="Get Verified" leftText="Settings" onBack={api.back} />
      <div className="st-pad" style={{ marginTop: 10 }}>
        <div className="st-verify-step"><CheckDot on /><span><span className="st-row2-t" style={{ fontWeight: 600 }}>Two classmates vouch for you</span><span className="st-row2-s">Hauwa · Chidi waiting</span></span></div>
        <div className="st-verify-step"><CheckDot on={false} /><span><span className="st-row2-t" style={{ fontWeight: 600 }}>Add a student ID photo</span><span className="st-row2-s">Optional, speeds it up</span></span></div>
        <div className="st-verify-step"><CheckDot on={false} /><span><span className="st-row2-t" style={{ fontWeight: 600 }}>We review it</span><span className="st-row2-s">Usually within 2 days</span></span></div>
        {sent ? (
          <div className="st-refused">
            <div style={{ color: 'var(--st-red)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}><CircleAlert size={16} aria-hidden="true" /> Not yet</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>The ID photo was blurry. Try again with a clearer one. You can ask again in 14 days.</div>
          </div>
        ) : null}
      </div>
      <div className="st-foot"><Btn onClick={() => { setSent(true); T(api, 'Verification request sent'); }}>Submit request</Btn></div>
    </div>
  );
}

export function AccountCorrect({ api }: { api: Api }) {
  const [level, setLevel] = useState('200L');
  const [dept, setDept] = useState('Computer Science');
  const [name, setName] = useState('Ibrahim Musa');
  return (
    <div className="st-page">
      <Nav title="Correct my details" leftText="Edit profile" right={<button type="button" className="st-nav-save hit-44" onClick={() => T(api, 'Changes saved')}>Save</button>} onBack={api.back} />
      <div className="st-field-label" style={{ padding: '8px 20px 0' }}>Level</div>
      <div className="st-pad" style={{ display: 'flex', gap: 8, marginTop: 6 }}>
        {['200L', '300L'].map((l) => <button key={l} type="button" className={`st-choice hit-44${level === l ? ' on' : ''}`} onClick={() => setLevel(l)}>{l}</button>)}
      </div>
      <div className="st-muted" style={{ padding: '6px 20px 0' }}>Changes apply immediately</div>
      <div className="st-field-label" style={{ padding: '16px 20px 0' }}>Department</div>
      <div className="st-pad" style={{ marginTop: 6 }}>
        <div className="st-input-box"><span aria-hidden="true">▤</span><span>{dept}</span></div>
        <button type="button" className="st-link-btn hit-44" style={{ marginTop: 4 }} onClick={() => setDept(dept === 'Computer Science' ? 'Software Engineering' : 'Computer Science')}><span style={{ fontSize: 12 }}>Change department</span></button>
      </div>
      <div className="st-field-label" style={{ padding: '14px 20px 0' }}>Full name</div>
      <div className="st-pad" style={{ marginTop: 6 }}>
        <div className="st-input-box"><User size={16} aria-hidden="true" /><span>{name}</span></div>
        <div className="st-muted" style={{ marginTop: 6 }}>Name changes need a photo of your ID</div>
      </div>
      <div className="st-note fill" style={{ marginTop: 16 }}>Each change is saved in your account history so we can keep you safe.</div>
    </div>
  );
}

export function SettingsMistakes({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="States" onBack={api.back} />
      <div className="st-mistakes">
        <div className="st-mistake">
          <div className="st-mistake-h"><span className="st-ico" style={{ background: '#ff3b30' }} aria-hidden="true"><Lock size={16} /></span> Change password</div>
          <div className="st-muted" style={{ fontSize: 11 }}>Current one is wrong · new ones don’t match</div>
          <div style={{ color: 'var(--st-red)', fontSize: 11, marginTop: 4 }}>That isn’t your current password.</div>
          <div style={{ color: 'var(--st-red)', fontSize: 11 }}>The new passwords don’t match.</div>
        </div>
        <div className="st-mistake">
          <div className="st-mistake-h"><span className="st-ico" style={{ background: '#007aff' }} aria-hidden="true"><Ban size={16} /></span> Blocked accounts</div>
          <div className="st-muted" style={{ fontSize: 11 }}>You haven’t blocked anyone</div>
        </div>
        <div className="st-mistake">
          <div className="st-mistake-h"><span className="st-ico" style={{ background: '#ff9500' }} aria-hidden="true"><Lock size={16} /></span> Privacy · under 18</div>
          <div className="st-muted" style={{ fontSize: 11 }}>Locked rows</div>
          <div className="st-lockrow">▮ Who can message me · connections only</div>
          <div className="st-lockrow">▮ Anonymous posting · off</div>
          <div className="st-lockrow">▮ Location sharing · off</div>
        </div>
        <div className="st-mistake">
          <div className="st-mistake-h"><span className="st-ico" style={{ background: '#5856d6' }} aria-hidden="true"><ScanFace size={16} /></span> App Lock</div>
          <div className="st-muted" style={{ fontSize: 11 }}>Face ID not recognised · no biometrics</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <Btn size="sm" onClick={() => T(api, 'Use phone passcode')}>Use phone passcode</Btn>
            <Btn size="sm" v="gray" onClick={() => T(api, 'Try Face ID again')}>Try again</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GetHelp({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="Get help now" onBack={api.back} />
      <div className="st-center-hero" style={{ paddingTop: 30 }}>
        <span className="st-hero-ico" style={{ background: 'linear-gradient(135deg,#ff6961,#ff3b30)', width: 70, height: 70 }} aria-hidden="true"><HeartHandshake size={34} /></span>
        <div className="st-hero-t" style={{ fontSize: 24 }}>You’re not alone</div>
        <div className="st-hero-s">Talk to someone right now. It’s free and private.</div>
      </div>
      <Rows style={{ marginTop: 22 }}>
        <Row icon={Phone} color="#34c759" title={<span style={{ fontSize: 15, fontWeight: 600 }}>Call the counselling line</span>} sub="Mon–Fri · 8 AM – 6 PM" chev onClick={() => T(api, 'Opening phone dialler')} />
        <Row icon={MessageCircle} color="#007aff" title={<span style={{ fontSize: 15, fontWeight: 600 }}>Chat with a counsellor</span>} chev onClick={() => ext(api, 'chat-new', 'Chat')} />
        <Row icon={Siren} color="#ff3b30" title={<span style={{ fontSize: 15, fontWeight: 600 }}>Campus security (emergency)</span>} chev onClick={() => T(api, 'Calling campus security')} />
      </Rows>
    </div>
  );
}

export function SettingsHelp({ api }: { api: Api }) {
  const items = ['I forgot my password', 'Why is my account in review?', 'How do I check in to class?'];
  return (
    <div className="st-page">
      <Nav title="Help" leftText="Settings" onBack={api.back} />
      <SearchBox placeholder="Search help" />
      <div className="st-sec-h">Popular</div>
      <div>
        {items.map((it) => (
          <button key={it} type="button" className="st-row2 hit-44" onClick={() => api.go('help-rest')}>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>{it}</span></span>
            <ChevronRight size={18} className="st-chev" aria-hidden="true" />
          </button>
        ))}
        <button type="button" className="st-row2 hit-44" onClick={() => api.go('help-rest')}>
          <span className="st-ico" style={{ background: '#34c759' }} aria-hidden="true"><MessageCircle size={18} /></span>
          <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>Contact support</span></span>
          <ChevronRight size={18} className="st-chev" aria-hidden="true" />
        </button>
        <button type="button" className="st-row2 hit-44" onClick={() => api.go('help-rest')}>
          <span className="st-ico" style={{ background: '#ff9500' }} aria-hidden="true"><MessageCircle size={18} /></span>
          <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>Report a bug</span></span>
          <ChevronRight size={18} className="st-chev" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function HelpRest({ api }: { api: Api }) {
  const [topic, setTopic] = useState('My account');
  const [msg, setMsg] = useState('I can’t see my courses after changing level...');
  const [sent, setSent] = useState(false);
  return (
    <div className="st-page">
      <Nav title="Contact support" right={<button type="button" className="st-nav-save hit-44" onClick={() => { setSent(true); T(api, 'Sent · ticket #48213'); }}>Send</button>} onBack={api.back} />
      <div className="st-field-label" style={{ padding: '6px 20px 0' }}>Topic</div>
      <div className="st-pad" style={{ marginTop: 6 }}>
        <button type="button" className="st-input-box hit-44" style={{ width: '100%' }} onClick={() => setTopic(topic === 'My account' ? 'Courses' : 'My account')}><User size={16} aria-hidden="true" /><span>{topic}</span></button>
      </div>
      <div className="st-pad" style={{ marginTop: 12 }}>
        <textarea className="st-textarea" aria-label="Message" value={msg} onChange={(e) => setMsg(e.target.value)} style={{ minHeight: 86 }} />
        <button type="button" className="st-link-btn hit-44" style={{ marginTop: 8, color: 'var(--st-green)' }} onClick={() => T(api, 'Screenshot added')}><span style={{ fontWeight: 600 }}>＋ Add a screenshot</span></button>
        <div className="st-diag">Includes: app 3.0.2 · iOS 17 · iPhone 14 <span style={{ color: 'var(--st-green)', fontWeight: 600 }}>Remove</span></div>
      </div>
      {sent ? <div className="st-note fill">Sent · ticket #48213 · we usually reply within 1 day.</div> : null}
    </div>
  );
}

export function SettingsAbout({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="About" leftText="Settings" onBack={api.back} />
      <div className="st-center-hero" style={{ paddingTop: 16 }}>
        <span className="st-about-logo" aria-hidden="true"><span className="st-about-ring" /></span>
        <div style={{ fontWeight: 700, fontSize: 17, marginTop: 8 }}>GSU Connect</div>
        <div className="st-muted" style={{ fontSize: 11 }}>Version 2.0 (build 118)</div>
      </div>
      <Rows style={{ marginTop: 16 }}>
        <Row icon={FileText} color="#007aff" title={<span style={{ fontSize: 15, fontWeight: 600 }}>Terms, Privacy & Guidelines</span>} chev onClick={() => api.go('terms-page')} />
      </Rows>
      <div className="st-independence">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13 }}><span style={{ color: 'var(--st-green)' }}>◆</span> Independent by design</div>
        <div className="st-muted" style={{ fontSize: 12, marginTop: 4 }}>GSU Connect is not sponsored by, affiliated with, or run by Gombe State University. We keep moderation and the anonymous side exclusively ours.</div>
      </div>
      <Rows style={{ marginTop: 16 }}>
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Terms of service</span>} chev onClick={() => api.go('terms-page')} />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Privacy policy</span>} chev onClick={() => api.go('terms-page')} />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Open-source licences</span>} chev onClick={() => T(api, 'Licences')} />
      </Rows>
    </div>
  );
}

export function TermsPage({ api }: { api: Api }) {
  const [contents, setContents] = useState(false);
  return (
    <div className="st-page">
      <Nav title="Terms of Service" right={<button type="button" className="st-nav-ico hit-44" aria-label="Contents" onClick={() => setContents(true)}><ListChecks size={20} /></button>} onBack={api.back} />
      <div className="st-muted" style={{ padding: '4px 20px 0', fontSize: 11 }}>Last updated 1 December 2026</div>
      <div className="st-doc">
        <h2>1. Anonymous posts</h2>
        <p>Other students never see who wrote an anonymous post. GSU Connect staff cannot browse authors either. In a threat to safety or a legal order, two senior team members may approve a reveal, and every reveal is recorded.</p>
        <h2>2. Your account</h2>
        <p>You must be 16 or older. Under-18 accounts are private by default…</p>
      </div>
      {contents ? (
        <Sheet title="Contents" onClose={() => setContents(false)}>
          <div className="st-sheet-opts">
            {['1. Anonymous posts', '2. Your account', '3. Reporting and appeals', '4. Data and deletion'].map((s) => (
              <button key={s} type="button" className="st-row2 hit-44" onClick={() => setContents(false)}><span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>{s}</span></span></button>
            ))}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
