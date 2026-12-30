import React, { useState } from 'react';
import {
  AlertCircle, BellOff, Bookmark, Camera, CheckCircle2, ChevronLeft, Download, FileText, ImageOff, Link2,
  MessageCircle, Pause, RefreshCw, Repeat2, Send, Settings, ShieldCheck, Timer, Trash2, Trophy, UserX, WifiOff,
} from 'lucide-react';
import { Btn, Nav, type Api, type Icon } from './StatesBase';
import type { State18ScreenId } from '../lib/statesMotion';

const ext = (api: Api, id: string, title: string) => api.external(id, title);

/** Full-screen centred state: coloured icon tile, title, copy, actions. */
function BigState({
  icon: Ico,
  tone,
  title,
  sub,
  children,
  errorCode,
}: {
  icon: Icon;
  tone: string;
  title: string;
  sub: string;
  children?: React.ReactNode;
  errorCode?: string;
}) {
  return (
    <div className="sn-page sn-state">
      <div className="sn-state-body">
        <span className="sn-state-ico" style={{ background: tone }} aria-hidden="true"><Ico size={34} /></span>
        <div className="sn-state-t">{title}</div>
        <div className="sn-state-s">{sub}</div>
        {children}
        {errorCode ? <div className="sn-state-code">{errorCode}</div> : null}
      </div>
    </div>
  );
}

export function StateOffline({ api }: { api: Api }) {
  return (
    <BigState icon={WifiOff} tone="linear-gradient(135deg,#ffb340,#ff9500)" title="No connection" sub="Check your data or Wi-Fi. Your timetable and saved posts still work.">
      <div className="sn-state-actions">
        <Btn icon={RefreshCw} onClick={() => api.act('Still offline · Try again soon')}>Try again</Btn>
      </div>
    </BigState>
  );
}

export function StateError({ api }: { api: Api }) {
  return (
    <BigState icon={AlertCircle} tone="linear-gradient(135deg,#ff6961,#ff3b30)" title="That didn’t work" sub="We’re on it. Try again in a moment." errorCode="Error GC-4302">
      <div className="sn-state-actions">
        <Btn onClick={() => api.act('Trying again…')}>Try again</Btn>
        <button type="button" className="sn-state-link hit-44" onClick={() => ext(api, 'settings-help', 'Help')}>Contact support</button>
      </div>
    </BigState>
  );
}

export function StateSlow({ api }: { api: Api }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="sn-page sn-tab">
      <div className="sn-banner">
        <WifiOff size={16} aria-hidden="true" />
        Slow connection. Photos load when you tap them.
      </div>
      <button type="button" className="sn-photo-ph sn-press hit-44" onClick={() => { setLoaded(true); api.act('Photo loaded'); }}>
        {loaded ? <span className="sn-photo-loaded" aria-hidden="true" /> : (
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <ImageOff size={26} aria-hidden="true" />
            <span>Tap to load photo · 240 KB</span>
          </span>
        )}
      </button>
    </div>
  );
}

export function StateMaintenance() {
  return (
    <BigState icon={Settings} tone="linear-gradient(135deg,#4da3ff,#007aff)" title="Quick tune-up" sub="GSU Connect is back at 3:00 AM. Nothing is lost." />
  );
}

export function StateUpdate({ api }: { api: Api }) {
  return (
    <BigState icon={Download} tone="linear-gradient(135deg,#34d17a,#1fa855)" title="Update available" sub="Version 2.1 brings faster chats and a security fix.">
      <div className="sn-state-actions">
        <Btn onClick={() => api.go('update-progress')}>Update in App Store</Btn>
      </div>
    </BigState>
  );
}

export function StateBlocked({ api }: { api: Api }) {
  return (
    <BigState icon={UserX} tone="linear-gradient(135deg,#ff6961,#ff3b30)" title="Account paused" sub="Your account is paused for 3 days for repeated harassment. You can appeal below.">
      <div className="sn-state-actions">
        <Btn v="gray" onClick={() => ext(api, 'legal-guidelines', 'Guidelines')}>Read guidelines</Btn>
        <Btn onClick={() => ext(api, 'appeal-write', 'Appeal')}>Appeal decision</Btn>
      </div>
    </BigState>
  );
}

export function StateRatelimit({ api }: { api: Api }) {
  return (
    <BigState icon={Timer} tone="linear-gradient(135deg,#ffb340,#ff9500)" title="Take a short break" sub="Too many sign-in attempts. Try again in 04:32 or reset your password.">
      <div className="sn-state-actions">
        <Btn v="gray" onClick={() => ext(api, 'forgot', 'Reset password')}>Reset password</Btn>
      </div>
    </BigState>
  );
}

export function StateCameraDenied({ api }: { api: Api }) {
  return (
    <BigState icon={Camera} tone="linear-gradient(135deg,#a678f5,#7b4fe0)" title="Camera is off" sub="Allow camera access in Settings to post Moments.">
      <div className="sn-state-actions">
        <Btn icon={Settings} onClick={() => api.act('Opened Settings')}>Open Settings</Btn>
        <button type="button" className="sn-state-link hit-44" onClick={() => ext(api, 'create-gallery', 'Gallery')}>Choose from gallery</button>
      </div>
    </BigState>
  );
}

export function State404({ api }: { api: Api }) {
  return (
    <div className="sn-page">
      <div className="sn-nav-abs">
        <button type="button" className="sn-back sn-press hit-44" aria-label="Back" onClick={api.back}><ChevronLeft size={28} strokeWidth={2.6} aria-hidden="true" /></button>
      </div>
      <div className="sn-state-body" style={{ paddingTop: 120 }}>
        <span className="sn-state-ico" style={{ background: 'var(--sn-fill)', color: 'var(--sn-l2)' }} aria-hidden="true"><FileText size={32} /></span>
        <div className="sn-state-t">This post isn’t available</div>
        <div className="sn-state-s">It may have been deleted, or the account is private.</div>
        <div className="sn-state-actions">
          <Btn onClick={() => ext(api, 'home-foryou', 'Home')}>Go to Home</Btn>
        </div>
      </div>
    </div>
  );
}

function ToastPill({ icon: Ico, color, children }: { icon: Icon; color: string; children: React.ReactNode }) {
  return (
    <div className="sn-toastpill">
      <span className="sn-toastpill-i" style={{ color }} aria-hidden="true"><Ico size={18} /></span>
      <span>{children}</span>
    </div>
  );
}

export function StateToasts() {
  return (
    <div className="sn-page">
      <Nav title="Toasts" />
      <div className="sn-sec-h" style={{ paddingTop: 8 }}>Toasts</div>
      <div className="sn-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <ToastPill icon={CheckCircle2} color="#34c759">Link copied</ToastPill>
        <ToastPill icon={AlertCircle} color="#ff3b30">Couldn’t send. Will retry</ToastPill>
        <ToastPill icon={Repeat2} color="#ff9500">Post deleted · Undo</ToastPill>
        <ToastPill icon={RefreshCw} color="#007aff">Back online. Syncing…</ToastPill>
      </div>
      <div className="sn-sec-h">In-app banner</div>
      <div className="sn-pad">
        <div className="sn-bannercard">
          <span className="sn-bannercard-i" aria-hidden="true"><MessageCircle size={18} /></span>
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600 }}>Amina</span><span className="sn-muted" style={{ fontSize: 13 }}>sent you a message</span></span>
          <span className="sn-muted">now</span>
        </div>
      </div>
    </div>
  );
}

export function StateEmptySaved() {
  const tiles: [Icon, string, string][] = [
    [Bookmark, 'Nothing saved', 'Tap the bookmark on any post.'],
    [FileText, 'No requests', 'You’re all clear.'],
    [Camera, 'No moments yet', 'Post your first one.'],
    [Trophy, 'No clash yet', 'Starts Monday.'],
  ];
  return (
    <div className="sn-page">
      <Nav title="Empty states" />
      <div className="sn-empty-grid">
        {tiles.map(([Ico, t, s]) => (
          <div key={t} className="sn-empty-tile">
            <span className="sn-empty-ico" aria-hidden="true"><Ico size={22} /></span>
            <span style={{ display: 'block', fontWeight: 600, fontSize: 14 }}>{t}</span>
            <span className="sn-muted" style={{ fontSize: 12 }}>{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StateSkeletonChat() {
  return (
    <div className="sn-page sn-tab">
      <div className="sn-head" style={{ padding: '8px 16px 4px' }}><div className="sn-head-t">Chats</div></div>
      <div className="sn-skel-list" aria-label="Chats loading">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="sn-skel-row">
            <span className="sn-skel sn-skel-av" aria-hidden="true" />
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="sn-skel sn-skel-line" style={{ width: '62%' }} aria-hidden="true" />
              <span className="sn-skel sn-skel-line sn-skel-shimmer" style={{ width: '84%' }} aria-hidden="true" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LibLoading({ api }: { api: Api }) {
  return (
    <div className="sn-page">
      <Nav title="Loading skeletons" onBack={api.back} />
      <div className="sn-sec-h" style={{ paddingTop: 2 }}>Post card</div>
      <div className="sn-pad">
        <div className="sn-skel-card">
          <span className="sn-skel sn-skel-av" style={{ borderRadius: 999 }} aria-hidden="true" />
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="sn-skel sn-skel-line" style={{ width: '42%' }} aria-hidden="true" />
            <span className="sn-skel sn-skel-line sn-skel-shimmer" style={{ width: '76%' }} aria-hidden="true" />
          </span>
        </div>
        <div className="sn-skel sn-skel-block" style={{ height: 74, marginTop: 12 }} aria-hidden="true" />
      </div>
      <div className="sn-sec-h">Person row</div>
      <div className="sn-pad">
        <div className="sn-skel-card">
          <span className="sn-skel sn-skel-av" aria-hidden="true" />
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="sn-skel sn-skel-line" style={{ width: '52%' }} aria-hidden="true" />
            <span className="sn-skel sn-skel-line sn-skel-shimmer" style={{ width: '70%' }} aria-hidden="true" />
          </span>
        </div>
      </div>
      <div className="sn-sec-h">Grid</div>
      <div className="sn-pad" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
        {[0, 1, 2].map((i) => <span key={i} className="sn-skel" style={{ height: 64, borderRadius: 12 }} aria-hidden="true" />)}
      </div>
      <div className="sn-sec-h">Settings list</div>
      <div className="sn-pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[0, 1, 2].map((i) => <span key={i} className="sn-skel sn-skel-line" style={{ width: '100%' }} aria-hidden="true" />)}
      </div>
    </div>
  );
}

export function LibErrors({ api }: { api: Api }) {
  return (
    <div className="sn-page">
      <Nav title="Error and offline" onBack={api.back} />
      <div className="sn-offline-strip" style={{ margin: '4px 16px 0' }}><WifiOff size={15} aria-hidden="true" /> You’re offline. Showing saved content.</div>
      <div className="sn-inline-err">
        <WifiOff size={22} aria-hidden="true" />
        <div style={{ fontWeight: 600, marginTop: 6 }}>Couldn’t load</div>
        <div className="sn-muted" style={{ marginTop: 2 }}>Check your connection and try again.</div>
        <div style={{ marginTop: 10 }}><Btn size="sm" onClick={() => api.act('Trying again…')}>Try again</Btn></div>
      </div>
      <div className="sn-state-actions" style={{ marginTop: 14 }}>
        <div className="sn-warn-strip"><WifiOff size={15} aria-hidden="true" /> Slow connection. Some things may take longer.</div>
        <div className="sn-ok-strip"><RefreshCw size={15} aria-hidden="true" /> Back online. Syncing…</div>
      </div>
    </div>
  );
}

function ErrField({ label, value, focused, error, password }: { label: string; value: string; focused?: boolean; error?: string; password?: boolean }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div className="sn-field-label">{label}</div>
      <div className={`sn-field${focused ? ' focus' : ''}${error ? ' err' : ''}`}>
        {password ? <Settings size={18} aria-hidden="true" /> : label === 'Email' ? <span style={{ color: 'var(--sn-l2)' }}>@</span> : <FileText size={18} aria-hidden="true" />}
        <span className="sn-field-v">{password ? '••••••••' : value}</span>
      </div>
      {error ? <div className="sn-field-err"><AlertCircle size={14} aria-hidden="true" /> {error}</div> : null}
    </div>
  );
}

export function LibForms({ api }: { api: Api }) {
  return (
    <div className="sn-page">
      <Nav title="Forms" onBack={api.back} />
      <div className="sn-pad" style={{ marginTop: 4 }}>
        <ErrField label="Email" value="ibrahim@" focused error="Enter a full email like name@gmail.com" />
        <ErrField label="Matric number" value="GSU/21/CSC/1042" error="This field can’t be empty" />
        <ErrField label="Password" value="" password error="Use at least 8 characters" />
      </div>
      <div className="sn-foot" style={{ gap: 10 }}>
        <button type="button" className="sn-btn fill hit-44" disabled aria-label="Signing in"><span className="sn-spin" aria-hidden="true" /> Signing in…</button>
        <button type="button" className="sn-btn gray hit-44" disabled aria-label="Sending"><span className="sn-spin" aria-hidden="true" /> Sending…</button>
      </div>
    </div>
  );
}

export function LibConfirms({ api }: { api: Api }) {
  const boxes: [string, string, boolean][] = [
    ['Stop connecting with Amina?', 'Disconnect', true],
    ['Delete comment?', 'Delete', true],
    ['Remove this device?', 'Remove', true],
    ['Leave group?', 'Leave', true],
    ['End this session?', 'End now', true],
    ['Publish to everyone?', 'Publish', false],
    ['Switch Rides off?', 'Switch off', true],
    ['Refuse this sign-up?', 'Refuse', true],
    ['Suspend @sani?', 'Suspend', true],
  ];
  return (
    <div className="sn-page">
      <Nav title="Confirm boxes" onBack={api.back} />
      <div className="sn-confirm-grid">
        {boxes.map(([q, action, danger]) => (
          <div key={q} className="sn-confirm-box">
            <div className="sn-confirm-q">{q}</div>
            <div className="sn-confirm-btns">
              <span className="sn-confirm-cancel">Cancel</span>
              <span className={danger ? 'sn-confirm-danger' : 'sn-confirm-safe'}>{action}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LibToasts({ api }: { api: Api }) {
  const rows: [Icon, string, string][] = [
    [CheckCircle2, '#34c759', 'Saved to your collection'],
    [Link2, '#34c759', 'Link copied'],
    [BellOff, '#ff9500', 'Amina muted · Undo'],
    [Repeat2, '#34c759', 'Reshared to your profile'],
    [Trash2, '#ff9500', 'Post moved to Recently deleted · Undo'],
    [Send, '#34c759', 'Message sent'],
    [AlertCircle, '#ff3b30', 'Couldn’t send. Tap to retry'],
    [WifiOff, '#34c759', 'Back online'],
  ];
  return (
    <div className="sn-page">
      <Nav title="Toasts" onBack={api.back} />
      <div className="sn-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
        {rows.map(([Ico, color, text]) => (
          <div key={text} className="sn-toastpill">
            <span className="sn-toastpill-i" style={{ color }} aria-hidden="true"><Ico size={18} /></span>
            <span>{text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function UpdateProgress({ api }: { api: Api }) {
  const [done, setDone] = useState(false);
  return (
    <div className="sn-page">
      <Nav title="Downloading update" />
      <div className="sn-pad" style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--sn-green)' }}><Download size={18} aria-hidden="true" /> Downloading update</div>
        <span className="sn-progress" style={{ marginTop: 12, height: 10 }} aria-hidden="true"><span className="sn-progress-i" style={{ width: done ? '100%' : '61%' }} /></span>
        <div className="sn-muted" style={{ marginTop: 8 }}>{done ? '100%' : '61%'} · {done ? '5 MB of 5 MB' : '3.1 MB of 5 MB'}</div>
      </div>
      <div className="sn-pad" style={{ marginTop: 18 }}>
        <div className="sn-update-ok">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--sn-green)' }}><CheckCircle2 size={18} aria-hidden="true" /> Update ready</div>
          <div style={{ marginTop: 10 }}><Btn size="sm" onClick={() => { setDone(true); api.act('Restarting…'); }}>Restart to update</Btn></div>
        </div>
        <div className="sn-update-fail">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--sn-red)' }}><AlertCircle size={18} aria-hidden="true" /> Update failed</div>
          <div style={{ marginTop: 10 }}><Btn size="sm" v="gray" onClick={() => { setDone(false); api.act('Downloading again…'); }}>Try again</Btn></div>
        </div>
      </div>
    </div>
  );
}

export function FeatureOff({ api }: { api: Api }) {
  return (
    <div className="sn-page">
      <Nav title="Rides" onBack={api.back} />
      <div className="sn-state-body" style={{ paddingTop: 70 }}>
        <span className="sn-state-ico" style={{ background: 'var(--sn-fill)', color: 'var(--sn-l2)' }} aria-hidden="true"><Pause size={30} /></span>
        <div className="sn-state-t">Rides is paused</div>
        <div className="sn-state-s">We’ve switched it off for now. Anything you started is saved.</div>
      </div>
      <div className="sn-foot">
        <Btn onClick={() => ext(api, 'home-foryou', 'Home')}>Back to Home</Btn>
      </div>
    </div>
  );
}

export function LibLayouts({ api }: { api: Api }) {
  return (
    <div className="sn-page">
      <Nav title="Responsive layout" onBack={api.back} />
      <div className="sn-pad" style={{ marginTop: 6 }}>
        <div className="sn-layout-card">
          <div className="sn-layout-cols">
            <div className="sn-layout-col sn-layout-nav"><Settings size={12} aria-hidden="true" /><span className="sn-skel sn-skel-line" style={{ width: 16 }} /><span className="sn-skel sn-skel-line" style={{ width: 16 }} /></div>
            <div className="sn-layout-col" style={{ flex: 1.4 }}><span className="sn-skel sn-skel-line" style={{ width: '70%' }} /><div className="sn-skel" style={{ height: 46, borderRadius: 8, marginTop: 6 }} /></div>
            <div className="sn-layout-col" style={{ flex: 1 }}><span className="sn-skel sn-skel-line" style={{ width: '80%' }} /><div className="sn-skel" style={{ height: 34, borderRadius: 8, marginTop: 6 }} /></div>
          </div>
          <div className="sn-muted sn-center" style={{ fontSize: 11, marginTop: 6 }}>Computer · navigation · feed · detail</div>
        </div>
        <div className="sn-row2" style={{ marginTop: 14, borderRadius: 16, background: 'var(--sn-card)', boxShadow: '0 0 0 1px var(--sn-sep)' }}>
          <span className="sn-ico" style={{ background: '#007aff' }} aria-hidden="true"><FileText size={18} /></span>
          <span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 600 }}>Largest text</span><span className="sn-muted">Rows grow, nothing is cut off</span></span>
        </div>
        <div className="sn-row2" style={{ marginTop: 8, borderRadius: 16, background: 'var(--sn-card)', boxShadow: '0 0 0 1px var(--sn-sep)' }}>
          <span className="sn-ico" style={{ background: '#34c759' }} aria-hidden="true"><Settings size={18} /></span>
          <span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 600 }}>Small phones (320 px)</span><span className="sn-muted">Tab labels hide, icons stay</span></span>
        </div>
      </div>
    </div>
  );
}

export function OutsideEmails() {
  const emails: [string, string, string][] = [
    ['Your code is 482910', 'This code works for 10 minutes. Never share it.', 'Open GSU Connect'],
    ['Approved · welcome to GSU Connect', 'Your account is approved. Open the app and start connecting.', 'Open the app'],
    ['Your reset link', 'Tap the button within 30 minutes to choose a new password.', 'Reset password'],
  ];
  const more = ['Not approved', 'Reminder', 'Confirm staff email', 'Confirm recovery email', 'Data ready', 'Ticket'];
  return (
    <div className="sn-page">
      <div className="sn-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 22 }}>
        {emails.map(([t, s, b]) => (
          <div key={t} className="sn-mail">
            <div className="sn-mail-h">GSU Connect</div>
            <div className="sn-mail-b">
              <div style={{ fontWeight: 700, fontSize: 15 }}>{t}</div>
              <div className="sn-muted" style={{ marginTop: 3 }}>{s}</div>
              <div style={{ marginTop: 10 }}><span className="sn-mail-btn">{b}</span></div>
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
          {more.map((m) => <span key={m} className="sn-tag gray" style={{ fontSize: 10 }}>{m}</span>)}
        </div>
      </div>
    </div>
  );
}

export function OutsideWebsite() {
  return (
    <div className="sn-page">
      <div className="sn-pad" style={{ paddingTop: 22 }}>
        <div className="sn-web-hero">
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', opacity: 0.85 }}>GSUCONNECT.APP</div>
          <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.15, marginTop: 8 }}>Your whole campus, in one app.</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <span className="sn-store-btn">App Store</span>
            <span className="sn-store-btn" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}>Google Play</span>
          </div>
        </div>
        <div className="sn-web-cards">
          {([
            [Download, 'Download'],
            [Trash2, 'Delete account'],
            [AlertCircle, '404'],
          ] as [Icon, string][]).map(([Ico, label]) => (
            <div key={label} className="sn-web-card">
              <Ico size={20} aria-hidden="true" className="sn-web-ico" />
              <span style={{ fontSize: 11, fontWeight: 600, marginTop: 6 }}>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OutsideSafetyIcons() {
  const icons: [string, string][] = [['Light', 'linear-gradient(135deg,#34c759,#0f8a45)'], ['Dark', '#111'], ['Tinted', 'linear-gradient(135deg,#7a7a7a,#3a3a3a)']];
  return (
    <div className="sn-page">
      <div className="sn-pad" style={{ paddingTop: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 22 }}>
          {icons.map(([label, bg]) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <span className="sn-appicon" style={{ background: bg }} aria-hidden="true"><span className="sn-appicon-ring" /></span>
              <div className="sn-muted" style={{ fontSize: 11, marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>
        <div className="sn-safety-card">
          <div className="sn-safety-h"><ShieldCheck size={18} aria-hidden="true" /> How GSU Connect keeps you safe</div>
          <div className="sn-muted" style={{ marginTop: 6 }}>Real students only · every report is read by a person · anonymous isn’t a free pass · you control your data.</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8, marginTop: 14 }}>
          {[0, 1, 2, 3, 4].map((i) => <span key={i} className="sn-shot" aria-hidden="true" />)}
        </div>
        <div style={{ textAlign: 'center', marginTop: 18, fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: 'var(--sn-l2)' }}>FROM KILURO</div>
      </div>
    </div>
  );
}

export const STATE_SCREENS: Record<string, React.FC<{ api: Api }>> = {
  'state-offline': StateOffline,
  'state-error': StateError,
  'state-slow': StateSlow,
  'state-maintenance': StateMaintenance,
  'state-update': StateUpdate,
  'state-blocked': StateBlocked,
  'state-ratelimit': StateRatelimit,
  'state-camera-denied': StateCameraDenied,
  'state-404': State404,
  'state-toasts': StateToasts,
  'state-empty-saved': StateEmptySaved,
  'state-skeleton-chat': StateSkeletonChat,
  'lib-loading': LibLoading,
  'lib-errors': LibErrors,
  'lib-forms': LibForms,
  'lib-confirms': LibConfirms,
  'lib-toasts': LibToasts,
  'update-progress': UpdateProgress,
  'feature-off': FeatureOff,
  'lib-layouts': LibLayouts,
  'outside-emails': OutsideEmails,
  'outside-website': OutsideWebsite,
  'outside-safety-icons': OutsideSafetyIcons,
};

export function renderStateScreen(id: State18ScreenId, api: Api): React.ReactNode {
  const C = STATE_SCREENS[id];
  return C ? <C api={api} /> : null;
}

