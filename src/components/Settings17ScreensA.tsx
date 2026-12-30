import React, { useState } from 'react';
import {
  ArrowLeft, Ban, Bell, BellOff, Briefcase, Check, ChevronRight, AlertCircle as CircleAlert, Download, Eye, EyeOff, Archive as FileArchive, FileText, Flag, Scale as Gavel, Ghost, HardDriveDownload as HardDrive, HandHeart as HeartHandshake, HeartPulse, Contact as HelpCircle, Info, KeyRound, Globe as Languages, CheckCheck as ListChecks, Lock, Mail, MessageCircle, Moon, Contrast as Palette, Phone, Play, IdCard as ScanFace, Search, ShieldCheck, ShieldAlert as Siren, Phone as Smartphone, Sparkles, TriangleAlert, UserRound as User, UserCheck, Users, Volume2, X, BadgeCheck, CheckCircle2,
} from './system/icons/final';
import {
  Avatar, Badge, BarFill, Btn, CheckDot, Field, Modal, Nav, Progress, Radio, Row, Rows, SearchBox, Sheet, Toggle,
  type Api, type Icon,
} from './Settings17Base';

const T = (api: Api, m: string) => api.act(m);

export function SettingsHome({ api }: { api: Api }) {
  const [saver, setSaver] = useState(true);
  return (
    <div className="st-page">
      <Nav title="Settings" leftText="Profile" onBack={api.back} />
      <Rows>
        <Row title="Ibrahim Musa" sub="Student · GSU/21/CSC/••••" avatar={<Avatar name="Ibrahim Musa" size={42} />} chev onClick={api.back} />
      </Rows>
      <Rows className="st-gap">
        <Row icon={User} color="#007aff" title="Account" chev onClick={() => api.go('settings-account')} />
        <Row icon={Lock} color="#5856d6" title="Privacy & anonymity" chev onClick={() => api.go('settings-privacy')} />
        <Row icon={Bell} color="#ff3b30" title="Notifications" chev onClick={() => api.go('settings-notifs')} />
        <Row icon={Moon} color="#1c1c1e" title="Appearance" chev onClick={() => api.go('settings-appearance')} />
        <Row icon={HardDrive} color="#34c759" title="Data saver" right={saver ? 'On' : 'Off'} chev onClick={() => api.go('settings-data')} />
        <Row icon={ShieldCheck} color="#2f9e6e" title="Safety center" chev onClick={() => api.go('settings-safety')} />
        <Row icon={HelpCircle} color="#ff9500" title="Help & feedback" chev onClick={() => api.go('settings-help')} />
      </Rows>
      <Rows style={{ marginTop: 24 }}>
        <Row icon={Languages} color="#19a7b8" title="Language" right="English" chev onClick={() => api.go('settings-sheet-lang')} />
        <Row icon={Briefcase} color="#af52de" title="Role tools" chev onClick={() => api.go('settings-verify')} />
        <Row icon={BadgeCheck} color="#007aff" title="Request verification" chev onClick={() => api.go('settings-verify')} />
        <Row icon={Info} color="#8e8e93" title="About & independence" chev onClick={() => api.go('settings-about')} />
      </Rows>
      <div className="st-foot" style={{ paddingTop: 8 }}>
        <Btn v="gray" onClick={() => { setSaver(false); api.go('signout-alert'); }}>Sign out</Btn>
      </div>
    </div>
  );
}

export function SettingsAccount({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="Account" leftText="Settings" onBack={api.back} />
      <Rows style={{ marginTop: 12 }}>
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Matric number</span>} right={<span style={{ fontSize: 14 }}>GSU/21/CSC/1042</span>} onClick={() => api.go('account-correct')} chev />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Recovery email</span>} right={<span style={{ fontSize: 14 }}>i••••@gmail.com</span>} chev onClick={() => api.go('settings-devices')} />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Password</span>} right={<span style={{ fontSize: 14 }}>Changed 2 months ago</span>} chev onClick={() => api.go('settings-password')} />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>App Lock · Face ID</span>} sub="Locks the app when you leave. You stay signed in." onClick={() => api.go('settings-applock')} chev />
      </Rows>
      <div className="st-group-h" style={{ marginTop: 24, paddingLeft: 20 }}>Devices</div>
      <Rows>
        <Row icon={Smartphone} color="#007aff" title="iPhone 15 · This device" sub="Gombe · active now" onClick={() => api.go('settings-devices')} chev />
        <Row icon={Smartphone} color="#8e8e93" title="Tecno Spark 10" sub="Last active 3 days ago" right={<span className="st-row-link" onClick={(e) => { e.stopPropagation(); T(api, 'Device removed'); }}>Remove</span>} onClick={() => api.go('settings-devices')} />
        <Row icon={FileArchive} color="#007aff" title="Download my data" chev onClick={() => api.go('settings-download-data')} />
      </Rows>
      <Rows style={{ marginTop: 24 }}>
        <Row title={<span className="st-danger-t">Delete account</span>} sub="Deleting removes your posts, chats and profile. This can’t be undone." chev onClick={() => api.go('delete-account')} />
      </Rows>
    </div>
  );
}

export function SettingsDevices({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <Nav title="Devices" leftText="Account" onBack={api.back} />
      <div className="st-group-h" style={{ paddingTop: 16 }}>This device</div>
      <Rows>
        <Row icon={Smartphone} color="#34c759" title="iPhone 14 · Gombe" sub="Active now" right={<Badge tone="acc">This phone</Badge>} staticRow />
      </Rows>
      <div className="st-group-h" style={{ paddingTop: 22 }}>Other devices</div>
      <Rows>
        <Row icon={Smartphone} color="#34c759" title="Infinix Note 30 · Gombe" sub="Last active 2 days ago" right={<button type="button" className="st-icon-btn hit-44" aria-label="Remove Infinix" onClick={() => T(api, 'Remove this device?')}><span style={{ color: '#ff3b30' }}><X size={16} /></span></button>} />
        <Row icon={Smartphone} color="#007aff" title="Chrome on Windows · Abuja" sub="Last active 3 weeks ago" right={<button type="button" className="st-icon-btn hit-44" aria-label="Remove Chrome" onClick={() => T(api, 'Remove this device?')}><span style={{ color: '#ff3b30' }}><X size={16} /></span></button>} />
        <Row icon={Mail} color="#007aff" title="Recovery email" sub="i••••m@gmail.com" right={<span className="st-row-link">Change</span>} chev onClick={() => T(api, 'Code sent to the new address')} />
      </Rows>
      <div className="st-foot">
        <Btn v="gray" onClick={() => T(api, 'Signed out everywhere else')}>Sign out everywhere else</Btn>
      </div>
    </div>
  );
}

export function TwoStepSetup({ api }: { api: Api }) {
  const [codes] = useState(['4', '8', '2', '9', '1', '0']);
  const spare = ['7F3K-92QA', 'L8D2-X4MP', 'B6TW-3NHE', 'Q9ZC-5RJV'];
  return (
    <div className="st-page">
      <Nav title="Two-step sign-in" leftText="Account" onBack={api.back} />
      <div className="st-pad" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div className="st-qr" aria-label="QR code"><span className="st-qr-i" /></div>
          <div>
            <div className="st-step-t">1. Scan with your authenticator</div>
            <div className="st-muted" style={{ marginTop: 4 }}>Google Authenticator, Authy or Microsoft Authenticator.</div>
          </div>
        </div>
        <div className="st-step-t" style={{ marginTop: 22 }}>2. Type the 6-digit code</div>
        <div className="st-codes">
          {codes.map((c, i) => <span key={i} className="st-code">{c}</span>)}
        </div>
        <div className="st-step-t" style={{ marginTop: 22 }}>3. Save your spare codes</div>
        <div className="st-spare">
          {spare.map((c) => <span key={c} className="st-spare-i">{c}</span>)}
        </div>
      </div>
      <div className="st-foot">
        <Btn onClick={() => T(api, 'Two-step sign-in is on')}>Turn on</Btn>
      </div>
    </div>
  );
}

export function DataSaverChoices({ api }: { api: Api }) {
  const [auto, setAuto] = useState('Wi-Fi only');
  const [upload, setUpload] = useState('Standard');
  return (
    <div className="st-page">
      <Nav title="Data and storage" onBack={api.back} />
      <div className="st-sec-h">Auto-play videos</div>
      <div className="st-rows" style={{ marginLeft: 16, marginRight: 16, background: 'var(--st-card)' }}>
        {['Wi-Fi only', 'Always', 'Never'].map((v) => (
          <button key={v} type="button" className="st-row2 hit-44" onClick={() => setAuto(v)}>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>{v}</span></span>
            {auto === v ? <Check size={20} style={{ color: 'var(--st-green)' }} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
      <div className="st-sec-h">Upload quality</div>
      <div className="st-rows" style={{ marginLeft: 16, marginRight: 16, background: 'var(--st-card)' }}>
        {['Standard · saves data', 'High'].map((v) => (
          <button key={v} type="button" className="st-row2 hit-44" onClick={() => setUpload(v)}>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>{v}</span></span>
            {upload === v ? <Check size={20} style={{ color: 'var(--st-green)' }} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
      <div className="st-sec-h">Storage</div>
      <div className="st-pad">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span className="st-big">312 MB</span>
          <span className="st-muted" style={{ marginLeft: 'auto' }}>cache 128 · downloads 184</span>
        </div>
        <div style={{ marginTop: 8 }}><Progress pct={61} height={6} /></div>
        <button type="button" className="st-pill-btn hit-44" style={{ marginTop: 12 }} onClick={() => T(api, 'Cache cleared · downloads kept')}>Clear cache</button>
      </div>
    </div>
  );
}

export function DownloadDataStates({ api }: { api: Api }) {
  const [ready, setReady] = useState(true);
  return (
    <div className="st-page">
      <Nav title="Download my data" onBack={api.back} />
      <div className="st-pad" style={{ marginTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14 }}>
          <span className="st-spin" aria-hidden="true" /> {ready ? 'Preparing your data' : 'Preparing your data'}
        </div>
        <div style={{ marginTop: 10 }}><Progress pct={ready ? 100 : 40} height={4} /></div>
        <div className="st-muted" style={{ marginTop: 6 }}>Usually done within 24 hours. We’ll tell you.</div>
        {ready ? (
          <div className="st-ready-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--st-green)' }}><Check size={18} aria-hidden="true" /> Your data is ready</div>
            <div className="st-muted" style={{ marginTop: 3 }}>184 MB · available until 20 Mar</div>
            <div style={{ marginTop: 10 }}><Btn size="sm" icon={Download} onClick={() => T(api, 'Download started')}>Download</Btn></div>
          </div>
        ) : (
          <div style={{ marginTop: 14 }}><Btn size="sm" v="gray" onClick={() => setReady(true)}>Ask again</Btn></div>
        )}
      </div>
    </div>
  );
}

export function SettingsPrivacy({ api }: { api: Api }) {
  const [priv, setPriv] = useState(false);
  const [status, setStatus] = useState(true);
  const [receipts, setReceipts] = useState(true);
  const [who, setWho] = useState('Everyone');
  return (
    <div className="st-page">
      <Nav title="Privacy" leftText="Settings" onBack={api.back} />
      <Rows style={{ marginTop: 12 }}>
        <Row icon={Lock} color="#5856d6" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Private account</span>} right={<Toggle on={priv} onChange={setPriv} label="Private account" />} staticRow />
        <Row icon={Eye} color="#34c759" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Show online status</span>} right={<Toggle on={status} onChange={setStatus} label="Show online status" />} staticRow />
        <Row icon={Check} color="#007aff" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Read receipts</span>} right={<Toggle on={receipts} onChange={setReceipts} label="Read receipts" />} staticRow />
      </Rows>
      <div className="st-group-h" style={{ marginTop: 22, paddingLeft: 32 }}>Who can message me</div>
      <Rows>
        {['Everyone', 'People I’m connected to', 'No one'].map((v) => (
          <button key={v} type="button" className="st-row2 hit-44" onClick={() => setWho(v)}>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>{v}</span></span>
            {who === v ? <Check size={20} style={{ color: 'var(--st-green)' }} aria-hidden="true" /> : null}
          </button>
        ))}
      </Rows>
      <Rows style={{ marginTop: 24 }}>
        <Row icon={Ghost} color="#5856d6" title="How anonymity works" chev onClick={() => T(api, 'Anonymity explainer')} />
        <Row icon={UserCheck} color="#34c759" title="Connection requests" right="3" chev onClick={() => T(api, 'Connection requests')} />
        <Row icon={Ban} color="#ff3b30" title="Blocked accounts" right="2" chev onClick={() => api.go('settings-blocked')} />
        <Row icon={BellOff} color="#8e8e93" title="Muted accounts" right="2" chev onClick={() => api.go('settings-muted')} />
        <Row icon={EyeOff} color="#5856d6" title="Anonymous posts in For You" right="Show" chev onClick={() => api.go('settings-anon-feed')} />
        <Row icon={ScanFace} color="#34c759" title="App Lock · Face ID" right="After 1 min" chev onClick={() => api.go('settings-applock')} />
      </Rows>
    </div>
  );
}

export function SettingsAnonFeed({ api }: { api: Api }) {
  const [mode, setMode] = useState('Show');
  const opts: [string, string][] = [
    ['Show', 'About 1 in every 6 items'],
    ['Fewer', 'About 1 in every 15 items'],
    ['None', 'Hide them from For You. You can still open the Anonymous tab'],
  ];
  return (
    <div className="st-page st-dim">
      <div className="st-mock-feed" aria-hidden="true">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}><span style={{ fontWeight: 700 }}>GSU Connect</span></div>
        <div style={{ display: 'flex', gap: 18, padding: '4px 16px', fontSize: 12, fontWeight: 700 }}><span style={{ borderBottom: '2px solid var(--st-green)', paddingBottom: 4 }}>For You</span><span style={{ color: 'var(--st-l2)' }}>Connections</span><span style={{ color: 'var(--st-l2)' }}>Campus</span></div>
        <div className="st-anon-card">
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.06em' }}>ANONYMOUS</div>
          <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.2, marginTop: 6 }}>Whoever keeps playing Burna Boy at the library...</div>
          <div style={{ display: 'flex', gap: 12, fontSize: 11, marginTop: 14, opacity: 0.85 }}><span>214 likes</span><span>98 comments</span><span>41 shares</span></div>
        </div>
      </div>
      <Sheet title="Anonymous posts in For You" onClose={() => api.go('settings-privacy')}>
        <div className="st-sheet-opts">
          {opts.map(([t, s]) => (
            <button key={t} type="button" className="st-row2 hit-44" onClick={() => setMode(t)} style={{ background: 'transparent', alignItems: 'center' }}>
              <span className="st-row2-b"><span className="st-row2-t">{t}</span><span className="st-row2-s">{s}</span></span>
              <CheckDot on={mode === t} />
            </button>
          ))}
        </div>
        <div style={{ marginTop: 14 }}><Btn onClick={() => { T(api, 'Feed preference saved'); api.go('settings-privacy'); }}>Done</Btn></div>
      </Sheet>
    </div>
  );
}

export function SettingsNotifs({ api }: { api: Api }) {
  const [msg, setMsg] = useState(true);
  const [mentions, setMentions] = useState(true);
  const [bundle, setBundle] = useState(true);
  const [classRem, setClassRem] = useState(true);
  const [official, setOfficial] = useState(true);
  const [checkin, setCheckin] = useState(true);
  return (
    <div className="st-page st-scroll">
      <Nav title="Notifications" leftText="Settings" onBack={api.back} />
      <div className="st-sec-h">Messages · never limited</div>
      <Rows>
        <Row icon={Bell} color="#34c759" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Message notifications</span>} right={<Toggle on={msg} onChange={setMsg} label="Message notifications" />} staticRow />
        <Row icon={Eye} color="#007aff" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Show previews</span>} right="When unlocked" chev onClick={() => T(api, 'Previews')} />
        <Row icon={MessageCircle} color="#ff9500" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Mentions & replies</span>} sub="Always instant, even in muted groups" right={<Toggle on={mentions} onChange={setMentions} label="Mentions and replies" />} staticRow />
        <Row icon={Users} color="#5856d6" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Bundle busy groups</span>} sub="One summary when a group has 15+ new" right={<Toggle on={bundle} onChange={setBundle} label="Bundle busy groups" />} staticRow />
        <Row icon={MessageCircle} color="#af52de" title="Per-chat settings" chev onClick={() => api.go('settings-notifs-chats')} />
        <Row icon={Smartphone} color="#8e8e93" title="Preview on lock screen" chev onClick={() => T(api, 'Lock screen preview')} />
      </Rows>
      <div className="st-group-h" style={{ marginTop: 22, paddingLeft: 20 }}>Always on</div>
      <Rows>
        <Row icon={FileText} color="#007aff" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Class reminders</span>} right={<Toggle on={classRem} onChange={setClassRem} label="Class reminders" />} staticRow />
        <Row icon={Bell} color="#ff9500" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Official notices</span>} right={<Toggle on={official} onChange={setOfficial} label="Official notices" />} staticRow />
        <Row icon={Flag} color="#ff2d55" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Check-in is open</span>} right={<Toggle on={checkin} onChange={setCheckin} label="Check-in is open" />} staticRow />
      </Rows>
      <div className="st-sec-h">Nudges · limited</div>
      <Rows>
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Max nudges per day</span>} right="3" chev onClick={() => T(api, '3 nudges per day')} />
      </Rows>
      <div className="st-muted" style={{ padding: '8px 20px 0' }}>Chats are never capped or delayed. Important things are never held back.</div>
    </div>
  );
}

export function SettingsNotifsChats({ api }: { api: Api }) {
  const chats: [string, string, string][] = [
    ['CSC 301 · Class group', 'Mentions only', '#ff9500'],
    ['Hostel A Crew', 'Muted · 1 week', '#8e8e93'],
    ['Amina Bello', 'All messages', '#34c759'],
    ['Gist Squad', 'Muted · always', '#8e8e93'],
    ['Dr. Abdullahi', 'All messages', '#34c759'],
  ];
  return (
    <div className="st-page">
      <Nav title="Chat notifications" onBack={api.back} />
      <SearchBox placeholder="Search chats" />
      <div style={{ marginTop: 10 }}>
        {chats.map(([name, sub, c]) => (
          <button key={name} type="button" className="st-row2 hit-44" onClick={() => api.go('chat-notifs-one')}>
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 500 }}>{name}</span><span className="st-row2-s">{sub}</span></span>
            <span className="st-dot" style={{ background: c }} aria-hidden="true" />
            <ChevronRight size={18} className="st-chev" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsQuiet({ api }: { api: Api }) {
  const [on, setOn] = useState(true);
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const [active, setActive] = useState([0, 1, 2, 3, 4]);
  const [friends, setFriends] = useState(true);
  const [calls, setCalls] = useState(true);
  const [checkin, setCheckin] = useState(false);
  const toggle = (i: number) => setActive((a) => (a.includes(i) ? a.filter((x) => x !== i) : [...a, i]));
  return (
    <div className="st-page">
      <Nav title="Quiet hours" onBack={api.back} />
      <Rows style={{ marginTop: 12 }}>
        <Row icon={Moon} color="#5856d6" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Quiet hours</span>} right={<Toggle on={on} onChange={setOn} label="Quiet hours" />} staticRow />
        <Row title="Start" right="10:00 PM" chev onClick={() => T(api, 'Pick start time')} />
        <Row title="End" right="7:00 AM" chev onClick={() => T(api, 'Pick end time')} />
      </Rows>
      <div className="st-days">
        {days.map((d, i) => (
          <button key={i} type="button" aria-label={`Day ${i + 1}`} className={`st-day hit-44${active.includes(i) ? ' on' : ''}`} onClick={() => toggle(i)}>{d}</button>
        ))}
      </div>
      <div className="st-group-h" style={{ marginTop: 22, paddingLeft: 20 }}>Still reach me</div>
      <Rows>
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Close friends</span>} right={<Toggle on={friends} onChange={setFriends} label="Close friends" />} staticRow />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Calls</span>} right={<Toggle on={calls} onChange={setCalls} label="Calls" />} staticRow />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Class check-in alerts</span>} right={<Toggle on={checkin} onChange={setCheckin} label="Class check-in alerts" />} staticRow />
      </Rows>
      <div className="st-muted" style={{ padding: '8px 20px 0' }}>Emergency broadcasts from the university always get through.</div>
    </div>
  );
}

export function SettingsAppearance({ api }: { api: Api }) {
  const [mode, setMode] = useState('Light');
  const accents = ['#1e8f55', '#007aff', '#5856d6', '#ff3b30', '#ff9500'];
  const [accent, setAccent] = useState(0);
  const [motion, setMotion] = useState(false);
  const [haptics, setHaptics] = useState(true);
  const [big, setBig] = useState(false);
  return (
    <div className="st-page">
      <Nav title="Appearance" leftText="Settings" onBack={api.back} />
      <div className="st-theme-row">
        {(['Light', 'Dark', 'Auto'] as const).map((m) => (
          <button key={m} type="button" className="st-theme-btn hit-44" onClick={() => setMode(m)} aria-pressed={mode === m}>
            <span className={`st-theme-card ${m.toLowerCase()}${mode === m ? ' on' : ''}`}>{m === 'Auto' ? <span className="st-theme-half" /> : null}</span>
            <span className="st-theme-l">{m}</span>
          </button>
        ))}
      </div>
      <div className="st-sec-h">Accent colour</div>
      <div className="st-swatches">
        {accents.map((c, i) => (
          <button key={c} type="button" aria-label={`Accent ${i + 1}`} className={`st-swatch hit-44${accent === i ? ' on' : ''}`} style={{ background: c }} onClick={() => setAccent(i)} />
        ))}
      </div>
      <div className="st-sec-h">Text size</div>
      <div className="st-pad" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 12 }}>Aa</span>
        <input className="st-slider" type="range" min={0} max={100} value={big ? 80 : 35} aria-label="Text size" onChange={(e) => setBig(Number(e.target.value) > 50)} />
        <span style={{ fontSize: 18 }}>Aa</span>
      </div>
      <Rows style={{ marginTop: 22 }}>
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Reduce motion</span>} right={<Toggle on={motion} onChange={setMotion} label="Reduce motion" />} staticRow />
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Haptics</span>} right={<Toggle on={haptics} onChange={setHaptics} label="Haptics" />} staticRow />
        <Row icon={Palette} color="#34c759" title="Widgets" chev onClick={() => T(api, 'Widgets')} />
      </Rows>
      <Rows style={{ marginTop: 24 }}>
        <Row title="Reduce motion" right="Visual" chev onClick={() => api.go('settings-visual')} />
        <Row title="Sound & contrast" right="Visual" chev onClick={() => api.go('settings-visual')} />
      </Rows>
    </div>
  );
}

export function SettingsVisual({ api }: { api: Api }) {
  const [see, setSee] = useState(true);
  const [contrast, setContrast] = useState(false);
  const [sounds, setSounds] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [motion, setMotion] = useState(false);
  return (
    <div className="st-page">
      <Nav title="Accessibility" leftText="Appearance" onBack={api.back} />
      <Rows style={{ marginTop: 12 }}>
        <Row icon={Eye} color="#5856d6" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Less see-through</span>} sub="Solid bars and sheets instead of glass" right={<Toggle on={see} onChange={setSee} label="Less see-through" />} staticRow />
        <Row icon={Eye} color="#5856d6" title={<span style={{ fontSize: 15, fontWeight: 500 }}>High contrast</span>} sub="Stronger text and borders" right={<Toggle on={contrast} onChange={setContrast} label="High contrast" />} staticRow />
        <Row icon={Volume2} color="#ff2d55" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Sounds</span>} sub="Sent, received and reactions" right={<Toggle on={sounds} onChange={setSounds} label="Sounds" />} staticRow />
        <Row icon={Sparkles} color="#ff9500" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Haptics</span>} right={<Toggle on={haptics} onChange={setHaptics} label="Haptics" />} staticRow />
        <Row icon={Play} color="#007aff" title={<span style={{ fontSize: 15, fontWeight: 500 }}>Reduce motion</span>} right={<Toggle on={motion} onChange={setMotion} label="Reduce motion" />} staticRow />
      </Rows>
      <div className="st-preview-card">
        <div className="st-muted" style={{ fontSize: 12 }}>Preview · glass (default)</div>
        <div style={{ fontWeight: 600, marginTop: 8 }}>Preview · solid (Less see-through on)</div>
      </div>
    </div>
  );
}

export function SettingsData({ api }: { api: Api }) {
  const [on, setOn] = useState(true);
  return (
    <div className="st-page">
      <Nav title="Data saver" leftText="Settings" onBack={api.back} />
      <div className="st-saver-card">
        <div className="st-muted" style={{ fontSize: 12, color: '#1e8f45' }}>This month</div>
        <div className="st-big" style={{ marginTop: 2 }}>184 MB</div>
        <div className="st-muted" style={{ fontSize: 12 }}>You saved about 420 MB with Data saver</div>
      </div>
      <Rows style={{ marginTop: 16 }}>
        <Row title={<span style={{ fontSize: 15, fontWeight: 500 }}>Data saver</span>} right={<Toggle on={on} onChange={setOn} label="Data saver" />} staticRow />
        <Row title="Auto-play videos" right="Wi-Fi only" chev onClick={() => api.go('data-saver-choices')} />
        <Row title="Upload quality" right="Standard" chev onClick={() => api.go('data-saver-choices')} />
        <Row title="Download media" right="Photos only" chev onClick={() => api.go('data-saver-choices')} />
      </Rows>
    </div>
  );
}

export function SettingsBlocked({ api }: { api: Api }) {
  const [list, setList] = useState(['Sani Garba', 'Blessing Eze']);
  return (
    <div className="st-page">
      <Nav title="Blocked" leftText="Privacy" onBack={api.back} />
      <div style={{ marginTop: 10 }}>
        {list.map((n) => (
          <div key={n} className="st-row2 st-static-row">
            <Avatar name={n} size={36} />
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 600 }}>{n}</span></span>
            <button type="button" className="st-pill-btn hit-44" onClick={() => { setList((x) => x.filter((v) => v !== n)); T(api, `${n} unblocked`); }}>Unblock</button>
          </div>
        ))}
      </div>
      <div className="st-muted" style={{ padding: '8px 20px 0' }}>Blocked people are never notified.</div>
    </div>
  );
}

export function SettingsMuted({ api }: { api: Api }) {
  const [list, setList] = useState([['Sani Garba', 'Posts and Moments muted'], ['Zainab Aliyu', 'Moments muted']]);
  return (
    <div className="st-page">
      <Nav title="Muted" onBack={api.back} />
      <div style={{ marginTop: 10 }}>
        {list.map(([n, s]) => (
          <div key={n} className="st-row2 st-static-row">
            <Avatar name={n} size={36} />
            <span className="st-row2-b"><span className="st-row2-t" style={{ fontWeight: 600 }}>{n}</span><span className="st-row2-s">{s}</span></span>
            <button type="button" className="st-link-btn hit-44" onClick={() => { setList((x) => x.filter((v) => v[0] !== n)); T(api, `${n} unmuted`); }}>Unmute</button>
          </div>
        ))}
      </div>
      {list.length === 0 ? <div className="st-empty-note">Nobody muted</div> : null}
    </div>
  );
}

export function SettingsDownloadData({ api }: { api: Api }) {
  return (
    <div className="st-page">
      <div className="st-center-hero">
        <span className="st-hero-ico" style={{ background: 'linear-gradient(135deg,#0a84ff,#0060df)' }} aria-hidden="true"><Download size={34} /></span>
        <div className="st-hero-t">Get a copy of your data</div>
        <div className="st-hero-s">Posts, profile, settings and your own messages in a ZIP file.</div>
      </div>
      <div className="st-kvbox" style={{ marginTop: 8 }}>
        <div className="st-kv"><span className="st-kv-l">Format</span><span className="st-kv-v">ZIP · JSON + media</span></div>
        <div className="st-kv"><span className="st-kv-l">Ready in</span><span className="st-kv-v">Up to 24 hours</span></div>
      </div>
      <div className="st-foot">
        <Btn onClick={() => { T(api, 'We’re preparing your copy'); api.go('download-data-states'); }}>Request my data</Btn>
      </div>
    </div>
  );
}
