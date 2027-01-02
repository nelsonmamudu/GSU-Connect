import React, { useState } from 'react';
import {
  X, Timer, Sparkles, ChevronLeft, ChevronRight, ChevronDown,
  Download, Pencil, Ghost, MapPin, Clock, Search,
  Volume2, Image as ImageIcon, Check, Play, Plus, Pause,
  Globe, Users, GraduationCap, Star, BookOpen, Eye, EyeOff,
  Share, Trash2, RotateCcw, CalendarDays, CalendarCheck, UserPlus, ShieldCheck,
  Lock as LockIcon, Camera, Upload, Heart, MessageCircle, Send, Bookmark,
  MoreHorizontal as Ellipsis, Bell, Home, BarChart3, Compass, Repeat2,
  Mic, Megaphone, SmilePlus,
} from 'lucide-react';
import type { Api } from './Create07Base';
import type { Create07ScreenId } from '../lib/create07Door';
import {
  CamBg, CircleBtn, Avatar, Sheet, SearchField, Btn, photoUrl, FeedBg,
  Grid3x3, TypeGlyph, MusicGlyph, CropGlyph, AtGlyph, StickerGlyph, GaugeGlyph,
  UndoGlyph, HighlighterGlyph, BrushGlyph, EraserGlyph, ScissorsGlyph,
  FaceGlyph, QuestionGlyph, ImagesGlyph,
  BoltGlyph, SlidersGlyph, FlipCameraGlyph, RotateArrowGlyph, CameraXGlyph, ListCheckGlyph, ListGlyph,
  LogoGlyph, CrestGlyph,
  NotesTag, StickerFire, StickerLaugh, StickerGrad, StickerBooks, StickerHeart,
  StickerHands, StickerCry, StickerSparkle,
  MessageCircleOffGlyph, PaletteGlyph, AArrowUpGlyph, CloudOffGlyph, FileWarningGlyph,
  UserRoundCheckGlyph, VenetianMaskGlyph, AudioLinesGlyph, ArrowLeftRightGlyph,
  ClapperboardGlyph, LaughGlyph, CalendarPlusGlyph, FileUpGlyph, CircleDashedGlyph,
  CirclePlusGlyph, CircleMinusGlyph, GripVerticalGlyph, WandGlyph,
} from './Create07Base';

/* ================================================================== */
/* 153 · create-camera — the camera, one swipe from Home               */
/* ================================================================== */

const MODES = ['Photo', 'Video', 'Text', 'Poll', 'Voice'];

export function CreateCamera({ api }: { api: Api }) {
  const [mode, setMode] = useState(0);
  return (
    <div className="c07-cam-wrap" style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={6} />
      <div className="c07-grad-top" />
      <div className="c07-grad-bot" />
      <div className="c07-topbar">
        <CircleBtn icon={X} size={42} label="Close" onClick={api.back} />
        <div className="c07-pill auto"><BoltGlyph size={14} /> Auto</div>
        <CircleBtn icon={SlidersGlyph} size={42} label="Camera tools" onClick={() => api.go('cam-tools')} />
      </div>
      {mode !== 1 && (
        <div className="c07-rail">
          {[Timer, Sparkles, Grid3x3].map((Ic, i) => (
            <CircleBtn key={i} icon={Ic as never} size={42} label={['Timer', 'Effects', 'Grid'][i]} onClick={() => api.go('cam-tools')} />
          ))}
        </div>
      )}
      <div className="c07-cam-bottom">
        {mode !== 1 && (
          <div className="c07-modes">
            {MODES.map((m, i) => (
              <button
                key={m}
                type="button"
                className={`c07-mode hit-44 ${i === mode ? 'on' : ''}`}
                onClick={() => setMode(i)}
              >
                {m}
              </button>
            ))}
          </div>
        )}
        <div className="c07-bottom">
          <div className="c07-thumb" style={{ backgroundImage: `url(${photoUrl(2)})` }} />
          <CircleBtn
            icon={FlipCameraGlyph}
            size={48}
            label="Flip camera"
            onClick={() => api.go('cam-tools')}
          />
          <button type="button" className="c07-shutter hit-44" aria-label="Shutter" onClick={() => api.go('create-captured')}>
            <div className="c07-shutter-inner" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 168 · create-video — recording video, red timer pill                 */
/* ================================================================== */

export function CreateVideo({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={6} />
      <div className="c07-grad-top" />
      <div className="c07-grad-bot" />
      <div className="c07-topbar">
        <CircleBtn icon={X} size={42} label="Close" onClick={api.back} />
        <div className="c07-pill rec"><span className="dot" /> 0:12</div>
        <CircleBtn icon={SlidersGlyph} size={42} label="Camera tools" onClick={() => api.go('cam-tools')} />
      </div>
      <div className="c07-bottom">
        <div className="c07-thumb" style={{ backgroundImage: `url(${photoUrl(2)})` }} />
        <button type="button" className="c07-shutter hit-44" aria-label="Stop" onClick={() => api.go('create-captured')}>
          <div className="c07-shutter-rec" />
        </button>
        <CircleBtn icon={FlipCameraGlyph} size={48} label="Flip camera" onClick={() => api.go('cam-tools')} />
      </div>
    </div>
  );
}

/* ================================================================== */
/* 169 · create-captured — Preview & edit                              */
/* ================================================================== */

export function CreateCaptured({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={6} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 140, background: 'linear-gradient(to bottom,rgba(0,0,0,.55),transparent)' }} />
      <div className="c07-grad-bot" style={{ height: 260 }} />
      <div className="c07-topbar">
        <CircleBtn icon={ChevronLeft} size={42} label="Back" onClick={api.back} />
        <CircleBtn icon={Download} size={42} label="Download" onClick={() => api.act('Saved to your phone')} />
      </div>
      <div className="c07-edit-rail">
        {[
          { Ic: TypeGlyph, label: 'Text', to: 'edit-text' as const },
          { Ic: FaceGlyph, label: 'Sticker', to: 'edit-stickers' as const },
          { Ic: Pencil, label: 'Draw', to: 'edit-draw' as const },
          { Ic: MusicGlyph, label: 'Music', to: 'edit-music' as const },
          { Ic: CropGlyph, label: 'Crop', to: 'edit-crop' as const },
        ].map((t) => (
          <CircleBtn key={t.label} icon={t.Ic} size={44} label={t.label} onClick={() => api.go(t.to)} />
        ))}
      </div>
      {/* the design's own text overlay on the captured photo; the cursor is the NOTES tag */}
      <div className="c07-text-badge">Faculty Week<NotesTag style={{ transform: 'none', marginLeft: 4 }} /></div>
      <div className="c07-dest">
        <button type="button" className="c07-dest-pill moment hit-44" onClick={() => api.external('create-posted', 'Your Moment')}>
          <Avatar n={1} /> Your Moment
        </button>
        <button type="button" className="c07-dest-pill post hit-44" onClick={() => api.external('create-share', 'Post details')}>
          Post <ChevronRight size={18} />
        </button>
        <button type="button" className="c07-dest-pill ghost hit-44" aria-label="Anonymous" onClick={() => api.external('pulse-compose', 'Anonymous composer')}>
          <Ghost size={22} />
        </button>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 154 · cam-tools — every camera control in one rail                  */
/* ================================================================== */

export function CamTools({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={4} />
      <div className="c07-scrim" />
      <div className="c07-topbar">
        <CircleBtn icon={X} size={38} label="Close" onClick={api.back} />
        <BoltGlyph size={22} />
        <div style={{ width: 38 }} />
      </div>
      <div className="c07-rail">
        {[
          { Ic: FlipCameraGlyph, label: 'Flip' },
          { Ic: BoltGlyph, label: 'Flash' },
          { Ic: Timer, label: '3s' },
          { Ic: Sparkles, label: 'Effects' },
          { Ic: Grid3x3, label: 'Grid' },
          { Ic: SlidersGlyph, label: 'Settings' },
        ].map((t) => (
          <div key={t.label} className="c07-rail-item">
            <div className="c07-glass hit-44" style={{ width: 42, height: 42 }}>
              <t.Ic size={21} />
            </div>
            <span>{t.label}</span>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 190, display: 'flex', justifyContent: 'center' }}>
        <div style={{ display: 'flex', gap: 4, borderRadius: 9999, background: 'rgba(0,0,0,.45)', padding: 4, color: '#fff', fontSize: 13, fontWeight: 700, backdropFilter: 'blur(12px)' }}>
          {['0.5', '1×', '2', '3'].map((z, i) => (
            <span key={z} className={`c07-speed-i ${i === 1 ? 'on' : ''}`} style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{z}</span>
          ))}
        </div>
      </div>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', left: '33%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,.25)' }} />
        <div style={{ position: 'absolute', left: '66%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,.25)' }} />
        <div style={{ position: 'absolute', top: '33%', left: 0, right: 0, height: 1, background: 'rgba(255,255,255,.25)' }} />
        <div style={{ position: 'absolute', top: '66%', left: 0, right: 0, height: 1, background: 'rgba(255,255,255,.25)' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 62, display: 'flex', justifyContent: 'center' }}>
        <button type="button" className="c07-shutter hit-44" style={{ width: 76, height: 76, borderWidth: 5 }} aria-label="Shutter" onClick={() => api.go('create-captured')}>
          <div className="c07-shutter-inner" />
        </button>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 155 · edit-text — type over the photo                               */
/* ================================================================== */

export function EditText({ api }: { api: Api }) {
  const [font, setFont] = useState(1);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={4} />
      <div className="c07-scrim" />
      <div className="c07-editbar">
        <button type="button" onClick={api.back}>Cancel</button>
        <button type="button" onClick={api.back}>Done</button>
      </div>
      <div className="c07-fonts">
        {['Classic', 'Bold', 'Script', 'Mono'].map((f, i) => (
          <button key={f} type="button" className={`c07-font hit-44 ${i === font ? 'on' : ''}`} onClick={() => setFont(i)}>{f}</button>
        ))}
      </div>
      <div className="c07-text-overlay" style={{ position: 'absolute', left: 24, right: 24, textAlign: 'center', fontWeight: 900, lineHeight: 1.1, letterSpacing: '-0.03em', color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,.6)' }}>
        Faculty Week<br />Day 1<NotesTag />
      </div>
      <div className="c07-colors">
        {['#fff', '#ffd60a', '#ff375f', '#30d158', '#0a84ff', '#bf5af2'].map((c, i) => (
          <button key={c} type="button" className={`c07-color hit-44 ${i === 0 ? 'on' : ''}`} style={{ background: c }} aria-label={`Colour ${c}`} />
        ))}
      </div>
      <div className="c07-edit-bottom" />
    </div>
  );
}

/* ================================================================== */
/* 156 · edit-stickers — sticker tray (sheet)                          */
/* ================================================================== */

export function EditStickers({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={4} />
      <div className="c07-scrim" />
      <div className="c07-topbar">
        <CircleBtn icon={X} size={38} label="Close" onClick={api.back} />
        <div style={{ width: 38 }} />
        <div style={{ width: 38 }} />
      </div>
      <Sheet title="Stickers" onClose={api.back} h={620} close={false}>
        <SearchField placeholder="Search stickers" />
        <div className="c07-pack-row" onClick={() => api.external('sticker-packs', 'Sticker packs')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#2bd68c' }}>
            <StickerGlyph size={18} /> Sticker packs
          </span>
          <ChevronRight size={17} strokeWidth={2.6} />
        </div>
        <div className="c07-emoji-grid">
          {[StickerFire, StickerLaugh, StickerGrad, StickerBooks, StickerHeart, StickerHands, StickerCry, StickerSparkle].map((Ic, i) => (
            <div key={i} className="c07-emoji"><Ic size={34} /></div>
          ))}
        </div>
        <div className="c07-tool-grid">
          {[
            { Ic: MapPin, t: 'Location' },
            { Ic: AtGlyph, t: 'Mention' },
            { Ic: ListCheckGlyph, t: 'Poll' },
            { Ic: Clock, t: 'Time' },
            { Ic: QuestionGlyph, t: 'Question' },
            { Ic: MusicGlyph, t: 'Music' },
          ].map((t) => (
            <div key={t.t} className="c07-tool">
              <t.Ic size={16} /> {t.t}
            </div>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

/* ================================================================== */
/* 157 · edit-draw — drawing                                          */
/* ================================================================== */

export function EditDraw({ api }: { api: Api }) {
  const [tool, setTool] = useState(0);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={4} />
      <div className="c07-scrim" />
      <div className="c07-editbar">
        <UndoGlyph size={24} />
        <button type="button" onClick={api.back}>Done</button>
      </div>
      <svg viewBox="0 0 390 844" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
        <path d="M60 420 C120 340 170 520 240 430 S330 360 340 450" stroke="#ffd60a" strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d="M90 560 q60 -60 130 0" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
      <div className="c07-size-slider">
        <div className="c07-size-handle" />
      </div>
      <div className="c07-draw-tools">
        {[
          { Ic: Pencil, t: 'Pen', on: true },
          { Ic: HighlighterGlyph, t: 'Marker', on: false },
          { Ic: BrushGlyph, t: 'Neon', on: false },
          { Ic: EraserGlyph, t: 'Erase', on: false },
        ].map((t, i) => (
          <button
            key={t.t}
            type="button"
            className={`c07-draw-tool hit-44 ${i === tool ? 'on' : ''}`}
            onClick={() => setTool(i)}
          >
            <t.Ic size={22} />{t.t}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/* 160 · edit-music — music picker (sheet)                             */
/* ================================================================== */

export function EditMusic({ api }: { api: Api }) {
  const [seg, setSeg] = useState(0);
  const tracks = [
    { t: 'Calm Down', a: 'Rema', d: '3:19', c: '#ff375f' },
    { t: 'Last Last', a: 'Burna Boy', d: '2:52', c: '#5856d6' },
    { t: 'Soweto', a: 'Victony', d: '3:05', c: '#00875a' },
    { t: 'Rush', a: 'Ayra Starr', d: '3:08', c: '#ff9500' },
  ];
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={4} />
      <div className="c07-scrim" />
      <div className="c07-topbar">
        <CircleBtn icon={X} size={38} label="Close" onClick={api.back} />
        <div style={{ width: 38 }} />
        <div style={{ width: 38 }} />
      </div>
      <Sheet title="Music" onClose={api.back} h={600} close={false}>
        <SearchField placeholder="Search songs" />
        <div className="c07-seg">
          {['For you', 'Trending', 'Saved'].map((s, i) => (
            <button key={s} type="button" className={`c07-seg-i hit-44 ${i === seg ? 'on' : ''}`} onClick={() => setSeg(i)}>{s}</button>
          ))}
        </div>
        <div>
          {tracks.map((tr) => (
            <div key={tr.t} className="c07-track">
              <div className="c07-track-cover" style={{ background: tr.c }}>
                <MusicGlyph size={22} />
              </div>
              <div className="c07-track-info">
                <div className="c07-track-title">{tr.t}</div>
                <div className="c07-track-sub">{tr.a} · {tr.d}</div>
              </div>
              <Play size={20} className="hit-44" style={{ color: '#2bd68c' }} fill="currentColor" />
            </div>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

/* ================================================================== */
/* 161 · edit-crop — crop and rotate                                    */
/* ================================================================== */

export function EditCrop({ api }: { api: Api }) {
  const [aspect, setAspect] = useState(2);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000' }}>
      <CamBg n={6} />
      <div style={{ position: 'absolute', inset: 0, background: '#000' }} />
      <div className="c07-editbar">
        <button type="button" onClick={api.back}>Cancel</button>
        <span style={{ fontSize: 17, fontWeight: 600 }}>Crop</span>
        <button type="button" style={{ color: '#2bd68c' }} onClick={api.back}>Done</button>
      </div>
      <div className="c07-crop-frame">
        <div className="c07-crop-photo" style={{ backgroundImage: `url(${photoUrl(6)})` }} />
        <div className="c07-crop-box">
          <div className="c07-crop-grid-v" style={{ left: '33%' }} />
          <div className="c07-crop-grid-v" style={{ left: '66%' }} />
          <div className="c07-crop-grid-h" style={{ top: '33%' }} />
          <div className="c07-crop-grid-h" style={{ top: '66%' }} />
          <span className="c07-crop-handle" style={{ left: -2, top: -2, borderWidth: '4px 0 0 4px' }} />
          <span className="c07-crop-handle" style={{ right: -2, top: -2, borderWidth: '4px 4px 0 0' }} />
          <span className="c07-crop-handle" style={{ left: -2, bottom: -2, borderWidth: '0 0 4px 4px' }} />
          <span className="c07-crop-handle" style={{ right: -2, bottom: -2, borderWidth: '0 4px 4px 0' }} />
        </div>
      </div>
      <div className="c07-aspect-row">
        {['Free', '1:1', '4:5', '9:16'].map((a, i) => (
          <button key={a} type="button" className={`c07-aspect hit-44 ${i === aspect ? 'on' : ''}`} onClick={() => setAspect(i)}>{a}</button>
        ))}
      </div>
      <div className="c07-crop-bottom">
        <RotateArrowGlyph size={26} />
        <div className="c07-crop-dial">
          <div className="c07-crop-needle" />
        </div>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#2bd68c' }}>Reset</span>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 162 · create-multi — several photos                                 */
/* ================================================================== */

export function CreateMulti({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={7} />
      <div className="c07-scrim" style={{ background: 'rgba(0,0,0,.2)' }} />
      <div className="c07-multi-top">
        <CircleBtn icon={ChevronLeft} size={38} label="Back" onClick={api.back} />
        <span className="c07-multi-count">2 of 3</span>
        <Btn variant="green" onClick={() => api.external('create-share', 'Post details')}>Next</Btn>
      </div>
      <div className="c07-rail">
        {[
          { Ic: TypeGlyph, label: 'Text' },
          { Ic: FaceGlyph, label: 'Sticker' },
          { Ic: Pencil, label: 'Draw' },
          { Ic: CropGlyph, label: 'Crop' },
        ].map((t) => (
          <div key={t.label} className="c07-rail-item">
            <div className="c07-glass hit-44" style={{ width: 42, height: 42 }}>
              <t.Ic size={21} />
            </div>
            <span>{t.label}</span>
          </div>
        ))}
      </div>
      <div className="c07-multi-strip">
        {[7, 3, 8].map((n, i) => (
          <div key={n}>
            <div className={`c07-multi-thumb ${i === 0 ? 'on' : ''}`} style={{ backgroundImage: `url(${photoUrl(n)})` }}>
              <span className="c07-multi-x"><X size={11} strokeWidth={3} /></span>
            </div>
          </div>
        ))}
        <div className="c07-multi-add"><Plus size={22} /></div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 163 · gallery-albums — albums and limited access                    */
/* ================================================================== */

export function GalleryAlbums({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000' }}>
      <div className="c07-navbar">
        <button type="button" className="c07-nav-btn hit-44" onClick={api.back}>Cancel</button>
        <span className="c07-gal-title">Recents <ChevronDown size={16} /></span>
        <button type="button" className="c07-nav-btn hit-44" onClick={() => api.external('create-share', 'Post details')}>Next</button>
      </div>
      <div className="c07-gal-banner">
        <ImagesGlyph size={16} style={{ color: '#2bd68c' }} />
        <span style={{ flex: 1 }}>GSU Connect can see 12 selected photos</span>
        <button type="button" className="c07-link hit-44" onClick={() => api.act('Opening photo access…')}>Manage</button>
      </div>
      <div className="c07-gal-grid">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="c07-gal-cell" style={{ backgroundImage: `url(${photoUrl(i)})` }}>
            {i < 2 && <span className="c07-gal-num">{i + 1}</span>}
          </div>
        ))}
      </div>
      <div className="c07-gal-note">No access? We show 'Allow photo access' with Open Settings instead of the grid.</div>
    </div>
  );
}

/* ================================================================== */
/* 164 · video-trim — trim and cover                                   */
/* ================================================================== */

export function VideoTrim({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={2} />
      <div className="c07-scrim" style={{ background: 'rgba(0,0,0,.4)' }} />
      <div className="c07-trim-top">
        <button type="button" className="c07-nav-btn hit-44" onClick={api.back}>Cancel</button>
        <button type="button" className="c07-nav-btn hit-44" onClick={() => api.external('create-share', 'Post details')}>Next</button>
      </div>
      <div className="c07-trim-play">
        <div className="c07-glass" style={{ width: 70, height: 70 }}>
          <Play size={32} fill="#fff" />
        </div>
      </div>
      <div className="c07-trim-bar">
        <div className="c07-trim-label">
          <span>Trim</span>
          <span>0:08 – 0:31 · 23 s</span>
        </div>
        <div className="c07-trim-strip">
          {[3, 5, 8, 11, 4, 9, 1].map((n) => (
            <div key={n} className="c07-trim-seg" style={{ backgroundImage: `url(${photoUrl(n)})` }} />
          ))}
        </div>
      </div>
      <div className="c07-trim-cover">
        <div className="c07-trim-cover-label">Cover</div>
        <div className="c07-trim-cover-row">
          {[3, 5, 8, 11].map((n, i) => (
            <div key={n} className={`c07-trim-cover-thumb ${i === 1 ? 'on' : ''}`} style={{ backgroundImage: `url(${photoUrl(n)})` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 165 · clip-tools — sounds, speed, timer, effects                   */
/* ================================================================== */

export function ClipTools({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={4} />
      <div className="c07-scrim" />
      <div className="c07-topbar">
        <CircleBtn icon={X} size={38} label="Close" onClick={api.back} />
        <BoltGlyph size={22} />
        <div style={{ width: 38 }} />
      </div>
      <div className="c07-clip-sound">
        <div className="c07-pill">
          <MusicGlyph size={16} /> Add sound
        </div>
      </div>
      <div className="c07-rail">
        {[
          { Ic: FlipCameraGlyph, label: 'Flip' },
          { Ic: GaugeGlyph, label: 'Speed' },
          { Ic: Timer, label: 'Timer' },
          { Ic: Sparkles, label: 'Effects' },
          { Ic: BoltGlyph, label: 'Flash' },
        ].map((t) => (
          <div key={t.label} className="c07-rail-item">
            <div className="c07-glass hit-44" style={{ width: 42, height: 42 }}>
              <t.Ic size={21} />
            </div>
            <span>{t.label}</span>
          </div>
        ))}
      </div>
      <div className="c07-speed-panel">
        <div className="c07-speed-row">
          {['0.3×', '0.5×', '1×', '2×', '3×'].map((s, i) => (
            <button key={s} type="button" className={`c07-speed-i hit-44 ${i === 2 ? 'on' : ''}`}>{s}</button>
          ))}
        </div>
      </div>
      <div className="c07-length-row">
        <button type="button" className="c07-length-i hit-44">15s</button>
        <button type="button" className="c07-length-i shutter-wrap hit-44" aria-label="Record" onClick={() => api.go('clip-recording')}>
          <div className="c07-shutter-inner" />
        </button>
        <button type="button" className="c07-length-i hit-44">30s</button>
        <button type="button" className="c07-length-i hit-44">60s</button>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 166 · clip-recording — recording in progress                        */
/* ================================================================== */

export function ClipRecording({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={4} />
      <div className="c07-scrim" />
      <div className="c07-topbar">
        <CircleBtn icon={X} size={38} label="Close" onClick={api.back} />
        <div style={{ width: 38 }} />
        <div style={{ width: 38 }} />
      </div>
      <div className="c07-rec-progress">
        {[100, 100, 44].map((w, i) => (
          <div key={i} className="c07-rec-seg">
            <div className="c07-rec-seg-fill" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>
      <div className="c07-rec-timer">
        <span className="c07-rec-pill"><span className="dot" /> 0:21 / 0:30</span>
      </div>
      <div className="c07-rec-bottom">
        <button type="button" className="c07-rec-btn hit-44" aria-label="Delete last segment">
          <CameraXGlyph size={22} />
        </button>
        <div className="c07-rec-shutter">
          <div className="c07-rec-shutter-inner" />
        </div>
        <button type="button" className="c07-rec-check hit-44" aria-label="Finish" onClick={() => api.go('clip-review')}>
          <Check size={24} strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 167 · clip-review — play back, trim, cover                          */
/* ================================================================== */

export function ClipReview({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CamBg n={11} />
      <div className="c07-scrim" style={{ background: 'rgba(0,0,0,.25)' }} />
      <div className="c07-review-top">
        <CircleBtn icon={ChevronLeft} size={38} label="Back" onClick={api.back} />
        <Btn variant="green" onClick={() => api.external('clips-publish', 'Post a Clip')}>Next</Btn>
      </div>
      <div className="c07-rail">
        {[
          { Ic: ScissorsGlyph, label: 'Trim' },
          { Ic: Volume2, label: 'Volume' },
          { Ic: ImageIcon, label: 'Cover' },
          { Ic: TypeGlyph, label: 'Text' },
          { Ic: Sparkles, label: 'Effects' },
        ].map((t) => (
          <div key={t.label} className="c07-rail-item">
            <div className="c07-glass hit-44" style={{ width: 42, height: 42 }}>
              <t.Ic size={21} />
            </div>
            <span>{t.label}</span>
          </div>
        ))}
      </div>
      <div className="c07-review-sound">
        <div className="c07-review-sound-title">
          <MusicGlyph size={15} /> Calm Down · Rema
        </div>
        <div className="c07-review-mix">
          <Volume2 size={15} />
          <div className="c07-review-bar"><div className="c07-review-bar-fill" style={{ width: '70%' }} /></div>
          <MusicGlyph size={15} />
          <div className="c07-review-bar"><div className="c07-review-bar-fill" style={{ width: '40%' }} /></div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Pass 2 · the post details, audience and fun tools (rows 170–185)   */
/* ================================================================== */

/* ================================================================== */
/* 170 · create-share — Post details                                  */
/* ================================================================== */

export function CreateShare({ api }: { api: Api }) {
  return (
    <div className="c07-page">
      <div className="c07-nav">
        <button type="button" className="c07-nav-btn c07-nav-back hit-44" onClick={api.back}>
          <ChevronLeft size={22} />
        </button>
        <span className="c07-nav-title">New post</span>
        <button type="button" className="c07-nav-btn accent hit-44" onClick={() => api.external('create-uploading', 'Posting')}>
          Share
        </button>
      </div>
      <div className="c07-share-cap">
        <div className="c07-share-text">
          Faculty Week day 1 and the energy is unmatched <span style={{ color: 'var(--brand)' }}>#FacultyWeek</span>
          <span style={{ display: 'inline-block', width: 2, height: 24, background: 'var(--brand)', marginLeft: 4, verticalAlign: 'middle' }} />
        </div>
        <div className="c07-share-photo" style={{ backgroundImage: `url(${photoUrl(6)})` }} />
      </div>
      <div className="c07-card" style={{ marginTop: 20 }}>
        <button type="button" className="c07-row hit-44" onClick={() => api.go('create-audience')}>
          <span className="c07-row-ic" style={{ background: 'var(--sky)' }}><Globe size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Audience</span></span>
          <span className="c07-row-right">Everyone <ChevronRight size={18} className="c07-row-chev" /></span>
        </button>
        <button type="button" className="c07-row hit-44">
          <span className="c07-row-ic" style={{ background: 'var(--indigo)' }}><Ghost size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Post anonymously</span></span>
          <button type="button" className="c07-toggle hit-44" aria-label="Post anonymously" onClick={() => api.go('details-anon-on')} />
        </button>
        <button type="button" className="c07-row hit-44" onClick={() => api.go('place-search')}>
          <span className="c07-row-ic" style={{ background: 'var(--red)' }}><MapPin size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Add location</span></span>
          <span className="c07-row-right">GSU Main Campus <ChevronRight size={18} className="c07-row-chev" /></span>
        </button>
        <button type="button" className="c07-row hit-44" onClick={() => api.go('tag-people')}>
          <span className="c07-row-ic" style={{ background: 'var(--gold)' }}><AtGlyph size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Tag people</span></span>
          <ChevronRight size={18} className="c07-row-chev" />
        </button>
        <button type="button" className="c07-row hit-44">
          <span className="c07-row-ic" style={{ background: 'var(--ink-3)' }}><MessageCircleOffGlyph size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Turn off comments</span></span>
          <button type="button" className="c07-toggle hit-44" aria-label="Turn off comments" onClick={() => api.act('Comments turned off')} />
        </button>
        <button type="button" className="c07-row hit-44" onClick={() => api.go('topic-pick')}>
          <span className="c07-row-ic" style={{ background: 'var(--brand)' }}><span style={{ fontSize: 15, fontWeight: 800 }}>#</span></span>
          <span className="c07-row-main"><span className="c07-row-title">Topic</span></span>
          <ChevronRight size={18} className="c07-row-chev" />
        </button>
      </div>
      <div className="c07-share-tip">Tip: anonymous posts can't be edited and don't show on your profile.</div>
    </div>
  );
}

/* ================================================================== */
/* 171 · place-search — Post details · place search (sheet)          */
/* ================================================================== */

const PLACES: [string, string][] = [
  ['GSU Main Campus', '0 m'],
  ['University Library', '120 m'],
  ['Lecture Theatre 2', '180 m'],
  ['Hostel B', '400 m'],
  ['Main Auditorium', '260 m'],
];

export function PlaceSearch({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-page" style={{ background: 'var(--bg)' }} />
      <FeedBg />
      <Sheet title="Add location" tone="light" onClose={api.back} close={false} h={560}>
        <SearchField placeholder="Search places" />
        <div className="c07-place-label">On campus</div>
        <div>
          {PLACES.map(([t, d]) => (
            <button key={t} type="button" className="c07-row c07-place-row hit-44" style={{ margin: '0 8px' }} onClick={() => api.go('create-share')}>
              <span className="c07-row-ic" style={{ background: 'var(--red)' }}><MapPin size={18} /></span>
              <span className="c07-row-main"><span className="c07-row-title">{t}</span></span>
              <span className="c07-row-right">{d}</span>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

/* ================================================================== */
/* 172 · tag-people — Post details · tag people                      */
/* ================================================================== */

const TAG_PEOPLE = [
  { n: 2, name: 'Hauwa Yusuf' },
  { n: 3, name: 'Sani Garba' },
];

export function TagPeople({ api }: { api: Api }) {
  return (
    <div className="c07-page">
      <div className="c07-nav">
        <button type="button" className="c07-nav-btn accent hit-44" onClick={api.back}>Back</button>
        <span className="c07-nav-title">Tag people</span>
        <button type="button" className="c07-nav-btn accent hit-44" onClick={() => api.go('create-share')}>Done</button>
      </div>
      <div className="c07-tag-photo" style={{ backgroundImage: `url(${photoUrl(0)})` }}>
        <span className="c07-tag-chip">Hauwa Yusuf</span>
      </div>
      <div style={{ padding: '0 16px' }}>
        <SearchField placeholder="Search people" />
      </div>
      <div style={{ flex: 1 }}>
        {TAG_PEOPLE.map((p) => (
          <div key={p.name} className="c07-people-row">
            <span className="c07-people-av" style={{ backgroundImage: `url(${photoUrl(p.n)})` }} />
            <span className="c07-people-name">{p.name}</span>
            <Plus size={20} className="c07-people-plus hit-44" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/* 173 · close-friends — Close friends                               */
/* ================================================================== */

const CLOSE_FRIENDS = [
  { n: 2, name: 'Hauwa Yusuf', handle: '@hauwa.y' },
  { n: 3, name: 'Sani Garba', handle: '@sanigarba' },
  { n: 4, name: 'Zainab Aliyu', handle: '@zee.aliyu' },
  { n: 7, name: 'Maryam Isa', handle: '@maryam.isa' },
  { n: 5, name: 'Chidi Okafor', handle: '@chidi.o' },
];

export function CloseFriends({ api }: { api: Api }) {
  const [picked, setPicked] = useState<boolean[]>([true, true, true, true, false]);
  return (
    <div className="c07-page">
      <div className="c07-nav">
        <button type="button" className="c07-nav-btn c07-nav-back hit-44" onClick={api.back} style={{ color: 'var(--accent)' }}>
          <ChevronLeft size={22} />
        </button>
        <span className="c07-nav-title">Close friends</span>
        <button type="button" className="c07-nav-btn accent hit-44" onClick={() => api.go('create-audience')}>Done</button>
      </div>
      <div className="c07-note acc">
        <EyeOff size={18} className="c07-note-ic" />
        <span>Nobody is told they're on this list. Only you can see it.</span>
      </div>
      <div className="c07-cf-label">8 close friends</div>
      <div style={{ flex: 1 }}>
        {CLOSE_FRIENDS.map((p, i) => (
          <div key={p.name} className="c07-people-row">
            <span className="c07-people-av" style={{ backgroundImage: `url(${photoUrl(p.n)})` }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="c07-people-name">{p.name}</div>
              <div className="c07-cf-handle">{p.handle}</div>
            </div>
            <button
              type="button"
              className={`c07-cf-check hit-44 ${picked[i] ? 'on' : ''}`}
              aria-label={picked[i] ? 'Remove' : 'Add'}
              onClick={() => setPicked((p2) => p2.map((v, k) => (k === i ? !v : v)))}
            >
              {picked[i] && <Check size={15} strokeWidth={3.4} />}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/* 174 · class-group-pick — Audience · choose a class group (sheet)  */
/* ================================================================== */

const CLASS_GROUPS: [string, boolean][] = [
  ['CSC 301 · Operating Systems', true],
  ['CSC 205 · Data Structures', false],
  ['200L Computer Science', true],
  ['Hostel B · Boys', false],
];

export function ClassGroupPick({ api }: { api: Api }) {
  const [picked, setPicked] = useState<boolean[]>(CLASS_GROUPS.map(([, on]) => on));
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-page" style={{ background: 'var(--bg)' }} />
      <FeedBg />
      <Sheet title="Which class can see it?" tone="light" onClose={api.back} close={false} h={440}>
        <div>
          {CLASS_GROUPS.map(([t], i) => (
            <button key={t} type="button" className="c07-row hit-44" style={{ margin: '0 8px' }} onClick={() => setPicked((p2) => p2.map((v, k) => (k === i ? !v : v)))}>
              <span className="c07-row-ic" style={{ background: 'var(--brand)' }}><Users size={18} /></span>
              <span className="c07-row-main"><span className="c07-row-title">{t}</span></span>
              <span className={`c07-cf-check hit-44 ${picked[i] ? 'on' : ''}`}>
                {picked[i] && <Check size={15} strokeWidth={3.4} />}
              </span>
            </button>
          ))}
        </div>
        <div className="c07-sheet-cta">
          <button type="button" className="c07-pill-green hit-44" onClick={api.back}>Done</button>
        </div>
      </Sheet>
    </div>
  );
}

/* ================================================================== */
/* 175 · moment-audience — Moment · who can see it (sheet)           */
/* ================================================================== */

export function MomentAudience({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-page" style={{ background: 'var(--bg)' }} />
      <FeedBg />
      <Sheet title="Share your Moment with" tone="light" onClose={api.back} close={false} h={420}>
        <div>
          <button type="button" className="c07-row hit-44" style={{ margin: '0 8px' }}>
            <span className="c07-row-ic" style={{ background: 'var(--brand)' }}><Users size={18} /></span>
            <span className="c07-row-main">
              <span className="c07-row-title">My connections</span>
              <span className="c07-row-sub">People you're connected with</span>
            </span>
            <Check size={20} style={{ color: 'var(--brand)', flexShrink: 0 }} strokeWidth={3} />
          </button>
          <button type="button" className="c07-row hit-44" style={{ margin: '0 8px' }} onClick={() => api.go('close-friends')}>
            <span className="c07-row-ic" style={{ background: 'var(--brand-fill)' }}><Star size={18} /></span>
            <span className="c07-row-main">
              <span className="c07-row-title">Close friends</span>
              <span className="c07-row-sub">8 people</span>
            </span>
            <ChevronRight size={18} className="c07-row-chev" />
          </button>
          <button type="button" className="c07-row hit-44" style={{ margin: '0 8px' }} onClick={() => api.go('close-friends')}>
            <span className="c07-row-ic" style={{ background: 'var(--indigo)' }}><UserRoundCheckGlyph size={18} /></span>
            <span className="c07-row-main"><span className="c07-row-title">Choose people…</span></span>
            <ChevronRight size={18} className="c07-row-chev" />
          </button>
        </div>
        <div className="c07-sheet-cta">
          <button type="button" className="c07-pill-green hit-44" onClick={() => api.external('create-posted', 'Your Moment')}>Share Moment</button>
        </div>
      </Sheet>
    </div>
  );
}

/* ================================================================== */
/* 176 · voice-review — Voice post · after recording (always dark)    */
/* ================================================================== */

export function VoiceReview({ api }: { api: Api }) {
  return (
    <div className="c07-vr">
      <div className="c07-nav" style={{ color: '#fff' }}>
        <button type="button" className="c07-nav-btn c07-nav-back hit-44" onClick={api.back} style={{ color: '#2bd68c' }}>
          <ChevronLeft size={22} />
        </button>
        <span className="c07-nav-title" style={{ color: '#fff' }}>Your voice post</span>
        <div style={{ width: 44 }} />
      </div>
      <div className="c07-vr-card">
        <div className="c07-vr-wave">
          {Array.from({ length: 40 }).map((_, i) => (
            <span key={i} style={{ height: 10 + ((i * 11) % 34), background: i < 16 ? '#2bd68c' : 'rgba(255,255,255,.3)' }} />
          ))}
        </div>
        <div className="c07-vr-time"><span>0:11</span><span>0:27</span></div>
        <div className="c07-vr-ctrls">
          <button type="button" className="c07-vr-btn sm hit-44" aria-label="Try again" onClick={() => api.external('create-voice', 'Voice')}><RotateCcw size={21} /></button>
          <button type="button" className="c07-vr-btn play hit-44" aria-label="Play"><Pause size={26} fill="#000" /></button>
          <button type="button" className="c07-vr-btn sm hit-44" aria-label="Discard"><Trash2 size={21} /></button>
        </div>
      </div>
      <div className="c07-vr-mask">
        <AudioLinesGlyph size={20} className="c07-vr-mask-ic" />
        <div style={{ flex: 1 }}>
          <div className="c07-vr-mask-title">Mask my voice</div>
          <div className="c07-vr-mask-sub">Makes you unrecognisable</div>
        </div>
        <button type="button" className="c07-toggle on hit-44" aria-label="Mask my voice" onClick={() => api.act('Voice mask toggled')} />
      </div>
      <div className="c07-vr-words">Add a few words…</div>
      <div className="c07-vr-foot">
        <button type="button" className="c07-vr-pill hit-44" onClick={() => api.external('create-posted', 'Posted')}>Post</button>
        <button type="button" className="c07-vr-try hit-44" onClick={() => api.external('create-voice', 'Voice')}>Try again</button>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 177 · drafts — Drafts                                             */
/* ================================================================== */

const DRAFTS: [string, string, string, number][] = [
  ['Photo · 3 photos', 'Faculty Week day 1…', 'Edited 2h ago', 5],
  ['Text post', 'If you can read this…', 'Yesterday', 6],
  ['Voice post · 0:27', 'Voice note', '3 days ago', 8],
];

export function Drafts({ api }: { api: Api }) {
  return (
    <div className="c07-page">
      <div className="c07-nav">
        <button type="button" className="c07-nav-btn c07-nav-back hit-44" onClick={api.back}>
          <ChevronLeft size={22} />
        </button>
        <span className="c07-nav-title">Drafts</span>
        <button type="button" className="c07-nav-btn accent hit-44" onClick={() => api.act('Select drafts to delete')}>Edit</button>
      </div>
      <div style={{ flex: 1, paddingTop: 8 }}>
        {DRAFTS.map(([k, t, d, p]) => (
          <button key={t} type="button" className="c07-draft-row hit-44" onClick={() => api.go('create-share')}>
            <span className="c07-draft-thumb" style={{ backgroundImage: `url(${photoUrl(p)})` }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="c07-draft-kind">{k}</div>
              <div className="c07-draft-title">{t}</div>
              <div className="c07-draft-sub">{d}</div>
            </div>
            <ChevronRight size={18} className="c07-draft-chev" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/* 178 · upload-failed — Upload failed, too long or too big         */
/* ================================================================== */

export function UploadFailed({ api }: { api: Api }) {
  return (
    <div className="c07-page">
      <div className="c07-uf">
        <div className="c07-uf-card">
          <div className="c07-uf-head">
            <span className="c07-uf-ic red"><CloudOffGlyph size={21} /></span>
            <div>
              <div className="c07-uf-title">Upload failed</div>
              <div className="c07-uf-sub">Your connection dropped at 64%.</div>
            </div>
          </div>
          <div className="c07-uf-bar"><div className="c07-uf-bar-fill" style={{ width: '64%' }} /></div>
          <div className="c07-uf-btns">
            <button type="button" className="c07-btn green sm hit-44" onClick={() => api.act('Resuming upload…')}>Try again</button>
            <button type="button" className="c07-btn gray sm hit-44" onClick={() => api.go('drafts')}>Save as draft</button>
          </div>
        </div>
        <div className="c07-uf-card">
          <div className="c07-uf-head">
            <span className="c07-uf-ic orange"><Clock size={21} /></span>
            <div>
              <div className="c07-uf-title">Video is too long</div>
              <div className="c07-uf-sub">Clips can be up to 60 seconds. This one is 1:12.</div>
            </div>
          </div>
          <div className="c07-uf-bar" />
          <div className="c07-uf-btns">
            <button type="button" className="c07-btn green sm hit-44" onClick={() => api.external('video-trim', 'Video trim')}>Trim video</button>
            <button type="button" className="c07-btn gray sm hit-44" onClick={() => api.go('drafts')}>Save as draft</button>
          </div>
        </div>
        <div className="c07-uf-card">
          <div className="c07-uf-head">
            <span className="c07-uf-ic orange"><FileWarningGlyph size={21} /></span>
            <div>
              <div className="c07-uf-title">File is too big</div>
              <div className="c07-uf-sub">Photos can be up to 20 MB. Try a smaller photo.</div>
            </div>
          </div>
          <div className="c07-uf-bar" />
          <div className="c07-uf-btns">
            <button type="button" className="c07-btn green sm hit-44" onClick={() => api.external('create-gallery', 'Gallery')}>Choose another</button>
            <button type="button" className="c07-btn gray sm hit-44" onClick={() => api.go('drafts')}>Save as draft</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 179 · details-anon-on — Post details · 'Post anonymously' on     */
/* ================================================================== */

export function DetailsAnonOn({ api }: { api: Api }) {
  return (
    <div className="c07-da">
      <div className="c07-nav" style={{ color: '#fff' }}>
        <button type="button" className="c07-nav-btn c07-nav-back hit-44" onClick={api.back} style={{ color: '#2bd68c' }}>
          <ChevronLeft size={22} />
        </button>
        <span className="c07-nav-title" style={{ color: '#fff' }}>Post details</span>
        <button type="button" className="c07-nav-pill hit-44" style={{ background: '#2bd68c', color: '#000' }} onClick={() => api.external('gist-sent', 'Anonymous post')}>Post</button>
      </div>
      <div className="c07-da-banner">
        <VenetianMaskGlyph size={26} />
        <div style={{ flex: 1 }}>
          <div className="c07-da-banner-title">Post anonymously</div>
          <div className="c07-da-banner-sub">Goes to the Anonymous feed, leaves after 7 days.</div>
        </div>
        <button type="button" className="c07-toggle on hit-44" aria-label="Post anonymously" onClick={api.back} />
      </div>
      <div className="c07-da-rows">
        <div className="c07-row">
          <span className="c07-row-ic" style={{ background: 'var(--ink-3)' }}><Users size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Audience</span><span className="c07-row-sub">Anonymous feed</span></span>
          <LockIcon size={16} className="c07-row-right" />
        </div>
        <div className="c07-row">
          <span className="c07-row-ic" style={{ background: 'var(--red)' }}><MapPin size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Add location</span></span>
          <LockIcon size={16} className="c07-row-right" />
        </div>
        <div className="c07-row">
          <span className="c07-row-ic" style={{ background: 'var(--sky)' }}><UserPlus size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Tag people</span></span>
          <LockIcon size={16} className="c07-row-right" />
        </div>
      </div>
      <div className="c07-da-note">
        <ShieldCheck size={18} className="c07-note-ic" />
        <span>Photos have faces blurred. Voice is masked. Sensitive text is checked first.</span>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 180 · event-create-2 — Create an event · cover, date, place…     */
/* ================================================================== */

export function EventCreate2({ api }: { api: Api }) {
  return (
    <div className="c07-page">
      <div className="c07-nav">
        <button type="button" className="c07-nav-btn accent hit-44" onClick={api.back}>Cancel</button>
        <span className="c07-nav-title">New event</span>
        <button type="button" className="c07-nav-pill hit-44" onClick={() => api.external('event-detail', 'Event')}>Publish</button>
      </div>
      <div className="c07-ev-cover" style={{ backgroundImage: `url(${photoUrl(2)})` }}>
        <button type="button" className="c07-ev-cover-btn hit-44" onClick={() => api.external('create-gallery', 'Gallery')}>
          <Camera size={14} /> Change cover
        </button>
      </div>
      <div className="c07-card" style={{ marginTop: 12 }}>
        <div className="c07-row">
          <span className="c07-row-ic" style={{ background: 'var(--red)' }}><CalendarDays size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Starts</span></span>
          <span className="c07-row-right">Sat, 14 Mar · 7:00 PM</span>
        </div>
        <div className="c07-row">
          <span className="c07-row-ic" style={{ background: 'var(--gold)' }}><CalendarCheck size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Ends</span></span>
          <span className="c07-row-right">10:00 PM</span>
        </div>
        <button type="button" className="c07-row hit-44" onClick={() => api.go('place-search')}>
          <span className="c07-row-ic" style={{ background: 'var(--sky)' }}><MapPin size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Place</span></span>
          <span className="c07-row-right">Main Auditorium <ChevronRight size={18} className="c07-row-chev" /></span>
        </button>
        <button type="button" className="c07-row hit-44" onClick={() => api.go('moment-audience')}>
          <span className="c07-row-ic" style={{ background: 'var(--indigo)' }}><Eye size={18} /></span>
          <span className="c07-row-main"><span className="c07-row-title">Who can see it</span></span>
          <span className="c07-row-right">Everyone <ChevronRight size={18} className="c07-row-chev" /></span>
        </button>
      </div>
      <div className="c07-ev-strip">
        {[['13', 'Fri'], ['14', 'Sat'], ['15', 'Sun']].map(([d, w], i) => (
          <div key={d} className={`c07-ev-day ${i === 1 ? 'on' : ''}`}>
            {d}
            <div className="c07-ev-day-w">{w}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/* 181 · topic-pick — Post details · topic (sheet)                  */
/* ================================================================== */

const TOPICS = ['Academics', 'Exams', 'Hostels', 'Food', 'Sports', 'Faith', 'Relationships', 'Career', 'Tech', 'Events', 'Fashion', 'Music', 'Memes', 'Safety', 'Mental health'];

export function TopicPick({ api }: { api: Api }) {
  const [picked, setPicked] = useState(1);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-page" style={{ background: 'var(--bg)' }} />
      <FeedBg />
      <Sheet title="Add a topic" tone="light" onClose={api.back} close={false} h={460}>
        <div className="c07-topic-wrap">
          {TOPICS.map((t, i) => (
            <button
              key={t}
              type="button"
              className={`c07-chip c07-chip-pick hit-44 ${i === picked ? 'on' : ''}`}
              onClick={() => setPicked(i)}
            >
              {t}
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

/* ================================================================== */
/* 182 · quick-poll — This or That · quick poll                     */
/* ================================================================== */

export function QuickPoll({ api }: { api: Api }) {
  const [sides, setSides] = useState<[string, number, string][]>([
    ['Library', 7, '#00875a'],
    ['Hostel balcony', 9, '#ff9500'],
  ]);
  return (
    <div className="c07-qp">
      <div className="c07-nav">
        <button type="button" className="c07-nav-btn accent hit-44" onClick={api.back}>Cancel</button>
        <span className="c07-nav-title">This or That</span>
        <button type="button" className="c07-nav-pill hit-44" onClick={() => api.external('home-poll', 'Poll')}>Post</button>
      </div>
      <div className="c07-qp-question">Which one's the better study spot?</div>
      <div className="c07-qp-cards">
        {sides.map(([t, p, c]) => (
          <div key={t} className="c07-qp-card" style={{ backgroundImage: `url(${photoUrl(p)})` }}>
            <div className="c07-qp-label" style={{ background: c }}>{t}</div>
          </div>
        ))}
      </div>
      <div className="c07-qp-swap">
        <button type="button" className="c07-qp-swap-btn hit-44" onClick={() => setSides((s) => [s[1], s[0]])}>
          <ArrowLeftRightGlyph size={15} /> Swap
        </button>
      </div>
      <div className="c07-kb">
        <div className="c07-kb-row">
          <span style={{ flex: 1, color: 'var(--ink-3)', fontSize: 16 }}>Add a question…</span>
          <button type="button" className="c07-kb-send hit-44" aria-label="Send"><Share size={20} /></button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 183 · meme-templates — Meme maker · choose a template             */
/* ================================================================== */

const MEME_TEMPLATES: [number, string, string][] = [
  [8, 'Lecturer: ‘It’s easy’', 'Me at 2 AM'],
  [4, 'Me, before CA', 'Me, after CA'],
  [11, 'Hostel light', 'NEPA'],
  [6, 'Group project', 'Me alone'],
  [2, 'No class today', 'Class rep: Surprise'],
  [5, 'Exam week', 'Me'],
];

export function MemeTemplates({ api }: { api: Api }) {
  const [chip, setChip] = useState(0);
  return (
    <div className="c07-page">
      <div className="c07-nav">
        <button type="button" className="c07-nav-btn c07-nav-back hit-44" onClick={api.back} style={{ color: 'var(--accent)' }}>
          <ChevronLeft size={22} />
        </button>
        <span className="c07-nav-title">Meme maker</span>
        <div style={{ width: 44 }} />
      </div>
      <div className="c07-mt-search">
        <SearchField placeholder="Search templates" tone="theme" />
      </div>
      <div className="c07-mt-chips">
        {['Trending', 'Campus', 'Classic', 'Mine'].map((t, i) => (
          <button key={t} type="button" className={`c07-chip c07-chip-pick hit-44 ${i === chip ? 'on' : ''}`} onClick={() => setChip(i)}>{t}</button>
        ))}
      </div>
      <div className="c07-mt-grid">
        {MEME_TEMPLATES.map(([n, a, b]) => (
          <button key={a} type="button" className="c07-mt-card hit-44" style={{ backgroundImage: `url(${photoUrl(n)})` }} onClick={() => api.go('meme-edit')}>
            <span className="c07-mt-top">{a}</span>
            <span className="c07-mt-bot">{b}</span>
          </button>
        ))}
      </div>
      <div className="c07-foot">
        <Btn variant="gray" onClick={() => api.external('create-gallery', 'Gallery')}>
          <Upload size={18} /> Upload your own picture
        </Btn>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 184 · meme-edit — Meme maker · add your text (always dark)       */
/* ================================================================== */

export function MemeEdit({ api }: { api: Api }) {
  const tools: [React.ComponentType<{ size?: number }>, string, string][] = [
    [TypeGlyph, 'Font', 'Font options'],
    [PaletteGlyph, 'Colour', 'Colour options'],
    [AArrowUpGlyph, 'Size', 'Size options'],
    [StickerGlyph, 'Sticker', 'Sticker options'],
    [Pencil, 'Draw', 'Draw options'],
    [CropGlyph, 'Crop', 'Crop options'],
  ];
  return (
    <div className="c07-me">
      <div className="c07-nav" style={{ color: '#fff' }}>
        <button type="button" className="c07-nav-btn c07-nav-back hit-44" onClick={api.back} style={{ color: '#2bd68c' }}>
          <ChevronLeft size={22} />
        </button>
        <span className="c07-nav-title" style={{ color: '#fff' }}>Meme</span>
        <button type="button" className="c07-nav-btn hit-44" style={{ color: '#2bd68c' }} onClick={() => api.go('create-share')}>Next</button>
      </div>
      <div className="c07-me-photo" style={{ backgroundImage: `url(${photoUrl(8)})` }}>
        <span className="c07-me-caret" />
        <span className="c07-me-top">Lecturer: ‘It’s easy’</span>
        <span className="c07-me-bot">Me at 2 AM</span>
      </div>
      <div className="c07-me-tools">
        {tools.map(([Ic, t, msg]) => (
          <button key={t} type="button" className="c07-me-tool hit-44" onClick={() => api.act(msg)}>
            <Ic size={20} />{t}
          </button>
        ))}
      </div>
      <div className="c07-me-font">
        <span>Impact · White · Outline</span>
        <ChevronDown size={18} style={{ color: 'rgba(255,255,255,.6)' }} />
      </div>
      <div className="c07-kb">
        <div className="c07-kb-row">
          <span style={{ flex: 1, color: 'rgba(255,255,255,.5)', fontSize: 15 }}>Add text…</span>
          <button type="button" className="c07-kb-send hit-44" aria-label="Send"><Share size={20} /></button>
        </div>
        <div className="c07-kb-keys">
          <div className="c07-kb-keyrow">
            {['Q','W','E','R','T','Y','U','I','O','P'].map((k) => <span key={k} className="c07-kb-key">{k}</span>)}
          </div>
          <div className="c07-kb-keyrow">
            {['A','S','D','F','G','H','J','K','L'].map((k) => <span key={k} className="c07-kb-key">{k}</span>)}
          </div>
          <div className="c07-kb-keyrow">
            <span className="c07-kb-key wide">←</span>
            {['Z','X','C','V','B','N','M'].map((k) => <span key={k} className="c07-kb-key">{k}</span>)}
            <span className="c07-kb-key wide">↳</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 185 · create-audience — Audience (sheet)                          */
/* ================================================================== */

const AUDIENCE_ROWS: [React.ComponentType<{ size?: number }>, string, string, string, boolean][] = [
  [Globe, 'Everyone on GSU Connect', 'Default', 'var(--brand-fill)', true],
  [Users, 'Connections', 'People connected with you', 'var(--brand-fill)', false],
  [GraduationCap, 'My department', 'Computer Science', 'var(--brand-fill)', false],
  [Star, 'Close friends', '12 people', 'var(--brand-fill)', false],
  [BookOpen, 'A class group', 'CSC 301, MTH 201…', 'var(--brand-fill)', false],
];

export function CreateAudience({ api }: { api: Api }) {
  const [picked, setPicked] = useState(0);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-page" style={{ background: 'var(--bg)' }} />
      <Sheet title="Who can see this?" tone="light" onClose={api.back} h={500}>
        <div className="c07-card" style={{ margin: '0 8px' }}>
          {AUDIENCE_ROWS.map(([Ic, t, s, c, on], i) => (
            <button
              key={t}
              type="button"
              className="c07-row hit-44"
              onClick={() => {
                setPicked(i);
                if (t === 'Close friends') api.go('close-friends');
                else if (t === 'A class group') api.go('class-group-pick');
                else api.go('create-share');
              }}
            >
              <span className="c07-row-ic" style={{ background: c }}><Ic size={18} /></span>
              <span className="c07-row-main">
                <span className="c07-row-title">{t}</span>
                <span className="c07-row-sub">{s}</span>
              </span>
              {picked === i && <Check size={22} style={{ color: 'var(--brand)', flexShrink: 0 }} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

/* ================================================================== */
/* 186 · create-text — Create · Text post (always dark)              */
/* ================================================================== */

/** Colour of each background swatch. The design shows plain coloured gradient
 *  discs (no emoji faces), so each swatch is just its base colour. */
const TEXT_BG: { c: string; top: string; base: string }[] = [
  { c: '#00875a', top: 'rgb(0,135,90)', base: 'rgb(32,74,62)' },
  { c: '#5856d6', top: 'rgb(88,86,214)', base: 'rgb(59,59,101)' },
  { c: '#ff3b30', top: 'rgb(255,59,48)', base: 'rgb(112,50,49)' },
  { c: '#ff9500', top: 'rgb(255,149,0)', base: 'rgb(112,79,34)' },
  { c: '#0a84ff', top: 'rgb(0,122,255)', base: 'rgb(32,70,114)' },
  { c: '#111111', top: 'rgb(17,17,17)', base: 'rgb(37,37,39)' },
];
/** Left edge (CSS px) of each swatch disc. 28 CSS (56px) diameter, centred on
 *  the design's centres ≈105/145/185/225/265/305 CSS → left = centre − 14. */
const TEXT_DOT_LEFT = [91, 131, 171, 211, 251, 291];

export function CreateText({ api }: { api: Api }) {
  const [bg, setBg] = useState(-1);
  return (
    <div className="c07-tx" style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-tx-bg" style={{ background: bg === -1 ? 'linear-gradient(135deg,#00875a,#0a3d6b)' : `linear-gradient(135deg,${TEXT_BG[bg].c},#0a3d6b)` }} />
      <div className="c07-tx-top">
        <CircleBtn icon={X} size={42} label="Close" onClick={() => api.go('create-camera')} />
        <div className="c07-tx-top-right">
          <CircleBtn icon={TypeGlyph} size={42} label="Type style" onClick={() => api.act('Type style cycled')} />
          <button type="button" className="c07-tx-next hit-44" onClick={() => api.external('create-share', 'Post details')}>Next</button>
        </div>
      </div>
      <div className="c07-tx-text">If you can read this, you're still not done with your assignment.</div>
      <div className="c07-tx-kb">
        <div className="c07-tx-kb-sugg-strip">
          <div className="c07-tx-kb-dots">
            {TEXT_BG.map((it, i) => (
              <button
                key={it.c}
                type="button"
                aria-label={`Background ${i + 1}`}
                className={`c07-tx-dot hit-44 ${i === bg ? 'on' : ''}`}
                style={{ ['--dot' as string]: it.top, ['--dot-base' as string]: it.base, left: TEXT_DOT_LEFT[i] } as React.CSSProperties}
                onClick={() => setBg(i)}
              />
            ))}
          </div>
          <div className="c07-tx-kb-sugg">
            <span className="c07-tx-kb-tick t1" />
            <span className="c07-tx-kb-sugg-i i">I</span>
            <span className="c07-tx-kb-tick t2" />
            <span className="c07-tx-kb-sugg-i the">The</span>
            <span className="c07-tx-kb-tick t3" />
            <span className="c07-tx-kb-sugg-i today">Today</span>
          </div>
        </div>
        <div className="c07-tx-kb-keys">
          <div className="c07-tx-kb-keyrow">{['q','w','e','r','t','y','u','i','o','p'].map((k) => <span key={k} className="c07-tx-kb-key">{k}</span>)}</div>
          <div className="c07-tx-kb-keyrow">{['a','s','d','f','g','h','j','k','l'].map((k) => <span key={k} className="c07-tx-kb-key">{k}</span>)}</div>
          <div className="c07-tx-kb-keyrow">
            <span className="c07-tx-kb-key shift">⇧</span>
            {['z','x','c','v','b','n','m'].map((k) => <span key={k} className="c07-tx-kb-key">{k}</span>)}
            <span className="c07-tx-kb-key del">⌫</span>
          </div>
          <div className="c07-tx-kb-keyrow">
            <span className="c07-tx-kb-key wide">123</span>
            <span className="c07-tx-kb-key space">space</span>
            <span className="c07-tx-kb-key ret">return</span>
          </div>
        </div>
        <div className="c07-tx-kb-safe">
          <button type="button" className="c07-tx-kb-icon-btn hit-44" aria-label="Emoji"><SmilePlus size={24} /></button>
          <button type="button" className="c07-tx-kb-icon-btn right hit-44" aria-label="Voice"><Mic size={24} /></button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 187 · create-poll — Create · Poll                                  */
/* ================================================================== */

const POLL_DURATIONS = ['1h', '6h', '24h', '3d'];

export function CreatePoll({ api }: { api: Api }) {
  const [opts, setOpts] = useState<string[]>(['Hostel A', 'Hostel B', 'None. Wifi is a myth']);
  const [dur, setDur] = useState(2);
  return (
    <div className="c07-page">
      <div className="c07-nav">
        <button type="button" className="c07-nav-btn c07-poll-cancel hit-44" onClick={api.back}>Cancel</button>
        <span className="c07-nav-title">New poll</span>
        <button type="button" className="c07-nav-pill hit-44" onClick={() => api.external('create-uploading', 'Posting')}>Post</button>
      </div>
      <div className="c07-poll-body">
        <div className="c07-field-label">Question</div>
        <div className="c07-poll-question">
          <span>Which hostel has the best wifi?</span>
          <span className="c07-poll-caret" />
        </div>
        <div className="c07-poll-options">
          {opts.map((t, i) => (
            <div key={t} className="c07-poll-opt">
              <GripVerticalGlyph size={18} className="c07-poll-grip" />
              <span className="c07-poll-opt-text">{t}</span>
              <button
                type="button"
                className="c07-poll-remove hit-44"
                aria-label={`Remove ${t}`}
                onClick={() => setOpts((o) => o.filter((_, k) => k !== i))}
              >
                <CircleMinusGlyph size={20} />
              </button>
            </div>
          ))}
          {opts.length < 4 && (
            <button
              type="button"
              className="c07-poll-add hit-44"
              onClick={() => setOpts((o) => [...o, `Option ${o.length + 1}`])}
            >
              <CirclePlusGlyph size={22} /> Add option
            </button>
          )}
        </div>
        <div className="c07-poll-dur-label">Poll length</div>
        <div className="c07-poll-seg">
          {POLL_DURATIONS.map((d, i) => (
            <button
              key={d}
              type="button"
              className={`c07-poll-seg-i hit-44 ${i === dur ? 'on' : ''}`}
              onClick={() => setDur(i)}
            >
              {d}
            </button>
          ))}
        </div>
        <div className="c07-poll-anon">
          <Ghost size={20} className="c07-poll-anon-ic" />
          <span>Post anonymously</span>
          <button type="button" className="c07-toggle on hit-44" aria-label="Post anonymously" onClick={() => api.act('Post anonymously toggled')} />
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 188 · create-voice — Create · Voice (always dark, recording)      */
/* ================================================================== */

export function CreateVoice({ api }: { api: Api }) {
  return (
    <div className="c07-vc" style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-vc-bg" />
      <div className="c07-vc-x" style={{ position: 'absolute', top: 67, left: 12, zIndex: 5 }}>
        <button type="button" className="c07-vc-x-btn hit-44" onClick={() => api.go('create-camera')}>
          <X size={22} />
        </button>
      </div>
      <div className="c07-vc-title">Voice</div>
      <div className="c07-vc-timer">
        <div className="c07-vc-time">0:27</div>
        <div className="c07-vc-sub">Recording…</div>
      </div>
      <div className="c07-vc-wave">
        {Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            style={{ height: 8 + Math.abs(Math.sin(i * 0.8) * Math.cos(i * 0.3)) * 70 }}
            className="c07-vc-bar on"
          />
        ))}
      </div>
      <div className="c07-vc-mask">
        <WandGlyph size={16} className="c07-vc-mask-ic" />
        <span>Mask my voice</span>
        <button type="button" className="c07-toggle on c07-vc-toggle hit-44" aria-label="Mask my voice" onClick={() => api.act('Voice mask toggled')} />
      </div>
      <div className="c07-vc-cancel">
        <div className="c07-vc-cancel-hint">← Slide to cancel</div>
        <div className="c07-vc-mic">
          <div className="c07-vc-mic-circle"><Mic size={34} /></div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 189 · create-gallery — Gallery picker                              */
/* ================================================================== */

const GALLERY_PHOTOS = Array.from({ length: 18 }, (_, i) => i + 3);

export function CreateGallery({ api }: { api: Api }) {
  const [picked, setPicked] = useState<number[]>([1, 4, 6]);
  const toggle = (i: number) => {
    setPicked((p) => {
      if (p.includes(i)) return p.filter((x) => x !== i);
      if (p.length >= 10) return p;
      return [...p, i].sort((a, b) => a - b);
    });
  };
  return (
    <div className="c07-page">
      <div className="c07-gal-nav">
        <button type="button" className="c07-nav-btn accent hit-44" onClick={api.back}>Cancel</button>
        <button type="button" className="c07-gal-title hit-44" onClick={() => api.go('gallery-albums')}>
          Recents <ChevronDown size={16} />
        </button>
        <button type="button" className="c07-nav-btn accent hit-44" onClick={() => api.go('create-captured')}>Next</button>
      </div>
      <div className="c07-gal-grid-3">
        {GALLERY_PHOTOS.map((n, i) => {
          const on = picked.includes(i);
          const idx = picked.indexOf(i);
          return (
            <button
              key={i}
              type="button"
              className={`c07-gal-cell-3 hit-44 ${on ? 'on' : ''}`}
              style={{ backgroundImage: `url(${photoUrl(n)})` }}
              onClick={() => toggle(i)}
            >
              {on && <span className="c07-gal-num-3">{idx + 1}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ================================================================== */
/* 190 · create-uploading — Posting… (progress, tab bar)             */
/* ================================================================== */

/** Story rings on the uploading screen. The four story photos are capture-only
 *  fixtures cropped from the design plate — the real app shows each user's own
 *  profile picture, or the initials avatar when they have no photo. Registry
 *  keeps the crest logo. The first ring carries a green + badge. */
const UP_RINGS: { src?: string; l: string; ring?: string; crest?: boolean; badge?: boolean; plain?: boolean }[] = [
  { src: '/photos/p13.jpg', l: 'Your mom…', plain: true, badge: true },
  { l: 'Registry', crest: true, ring: 'orange' },
  { src: '/photos/p14.jpg', l: 'Amina', ring: 'tealblue' },
  { src: '/photos/p15.jpg', l: 'Hauwa', ring: 'blue' },
  { src: '/photos/p16.jpg', l: 'Sani', ring: 'red' },
];

function UpRings() {
  return (
    <div className="c07-up-rings">
      {UP_RINGS.map((it) => (
        <div key={it.l} className="c07-up-ring">
          {it.plain ? (
            <span className="c07-up-ring-av plain">
              <img className="c07-up-ring-img" src={it.src} alt="" />
              {it.badge && (
                <span className="c07-up-ring-add" aria-hidden="true">
                  <Plus size={12} strokeWidth={2.8} fill="none" />
                </span>
              )}
            </span>
          ) : (
            <span className={`c07-up-ring-av ${it.ring ? it.ring : ''}`}>
              <span className={`c07-up-ring-inner ${it.crest ? 'crest' : ''}`}>
                {it.crest ? <CrestGlyph size={24} /> : <img className="c07-up-ring-img" src={it.src} alt="" />}
              </span>
            </span>
          )}
          <span className="c07-up-ring-l">{it.l}</span>
        </div>
      ))}
    </div>
  );
}

function UpTabBar({ api }: { api: Api }) {
  return (
    <div className="c07-up-tabbar">
      <div className="c07-up-tab on">
        <Home size={23} fill="currentColor" strokeWidth={2.4} />
        <span>Home</span>
      </div>
      <div className="c07-up-tab">
        <Compass size={23} />
        <span>Explore</span>
      </div>
      <button type="button" className="c07-up-tab-create hit-44" aria-label="Create" onClick={() => api.external('create-menu', 'Create menu')}>
        <Plus size={26} strokeWidth={2.6} />
      </button>
      <div className="c07-up-tab">
        <MessageCircle size={23} fill="currentColor" strokeWidth={2.4} />
        <span>Chats</span>
        <span className="c07-up-tab-badge">3</span>
      </div>
      <div className="c07-up-tab">
        <GraduationCap size={23} />
        <span>Campus</span>
      </div>
    </div>
  );
}

function UpHeader() {
  return (
    <>
      <div className="c07-up-header">
        <span className="c07-up-avatar-plain"><img src={photoUrl(1)} alt="" style={{ width: '100%', height: '100%', borderRadius: 9999, objectFit: 'cover' }} /></span>
        <div className="c07-up-logo">
          <span className="c07-up-logo-mark"><LogoGlyph size={20} /></span>
          <span className="c07-up-logo-text">GSU Connect</span>
        </div>
        <div className="c07-up-hbtns">
          <button type="button" className="c07-up-icon hit-44" aria-label="Search"><Search size={22} /></button>
          <button type="button" className="c07-up-icon hit-44" aria-label="Notifications">
            <Bell size={22} />
            <span className="c07-up-badge" />
          </button>
        </div>
      </div>
      <div className="c07-up-seg c07-up-seg-hdr">
        <button type="button" className="c07-up-seg-i on hit-44">For You</button>
        <button type="button" className="c07-up-seg-i hit-44">Connections</button>
        <button type="button" className="c07-up-seg-i hit-44">Campus</button>
      </div>
      <div className="c07-up-seg-line" />
    </>
  );
}

export function CreateUploading({ api }: { api: Api }) {
  return (
    <div className="c07-up" style={{ position: 'absolute', inset: 0, background: 'var(--bg)', color: 'var(--ink)' }}>
      <UpHeader />
      <UpTabBar api={api} />
      <div className="c07-up-card c07-up-card-190">
        <div className="c07-up-card-190-photo" style={{ backgroundImage: `url(${photoUrl(6)})` }} />
        <div className="c07-up-card-190-body">
          <div className="c07-up-card-190-text">Posting…</div>
          <div className="c07-up-bar"><div className="c07-up-bar-fill" /></div>
        </div>
        <button type="button" className="c07-up-card-x hit-44" aria-label="Discard"><X size={18} /></button>
      </div>
      <UpRings />
    </div>
  );
}

/* ================================================================== */
/* 191 · create-posted — Posted · success (tab bar)                  */
/* ================================================================== */

export function CreatePosted({ api }: { api: Api }) {
  return (
    <div className="c07-up" style={{ position: 'absolute', inset: 0, background: 'var(--bg)', color: 'var(--ink)' }}>
      <div className="c07-up-toast c07-up-toast-191">
        <span className="c07-up-toast-ic-circle"><Check size={18} className="c07-up-toast-ic" /></span>
        <span className="c07-up-toast-text">Posted to your connections</span>
        <button type="button" className="c07-up-toast-view hit-44" onClick={() => api.external('post-detail', 'Post')}>View</button>
      </div>
      <div className="c07-up-seg c07-up-seg-191">
        <button type="button" className="c07-up-seg-i on hit-44">For You</button>
        <button type="button" className="c07-up-seg-i hit-44">Connections</button>
        <button type="button" className="c07-up-seg-i hit-44">Campus</button>
      </div>
      <div className="c07-up-seg-line" />
      <UpRings />
      <div className="c07-up-card c07-up-card-191">
        <div className="c07-up-card-head">
          <span className="c07-up-avatar-plain" style={{ width: 46, height: 46 }}><img src={photoUrl(1)} alt="" style={{ width: '100%', height: '100%', borderRadius: 9999, objectFit: 'cover' }} /></span>
          <div className="c07-up-card-who">
            <div className="c07-up-card-name">Ibrahim Musa</div>
            <div className="c07-up-card-meta">Computer Science · 200L · now</div>
          </div>
          <button type="button" className="c07-up-card-menu hit-44" aria-label="More"><Ellipsis size={22} /></button>
        </div>
        <button type="button" className="c07-up-card-text hit-44" onClick={() => api.external('post-detail', 'Post')}>
          Faculty Week day 1 and the energy is unmatched #FacultyWeek
        </button>
        <div className="c07-up-card-photo" style={{ backgroundImage: `url(${photoUrl(6)})` }} />
        <div className="c07-up-card-stats">
          <span className="c07-up-stat"><Heart size={22} /> 0</span>
          <span className="c07-up-stat"><MessageCircle size={22} /> 0</span>
          <span className="c07-up-stat"><Repeat2 size={22} /> 31</span>
          <span className="c07-up-stat-right"><Send size={21} /><Bookmark size={21} /></span>
        </div>
      </div>
      <UpTabBar api={api} />
    </div>
  );
}

/* ================================================================== */
/* 192 · create-discard — Discard draft? (action sheet)              */
/* ================================================================== */

export function CreateDiscard({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-disc-backdrop">
        <div className="c07-disc-backdrop-nav">
          <span className="c07-disc-backdrop-title">New post</span>
        </div>
      </div>
      <div className="c07-disc-sheet">
        <div className="c07-disc-scrim" onClick={api.back} />
        <div className="c07-disc-card">
          <div className="c07-disc-action-group">
            <button type="button" className="c07-disc-action danger hit-44" onClick={() => api.external('home-foryou', 'Home')}>
              Discard post
            </button>
            <button type="button" className="c07-disc-action save hit-44" onClick={() => api.go('drafts')}>
              Save as draft
            </button>
          </div>
          <button type="button" className="c07-disc-cancel hit-44" onClick={api.back}>
            Keep editing
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 193 · content-types — Which one should I use? (sheet)             */
/* ================================================================== */

const CONTENT_TYPES: [React.ComponentType<{ size?: number }>, string, string, string][] = [
  [ImageIcon, '#0a84ff', 'Post', 'Photo or text that stays on your profile and feed.'],
  [CircleDashedGlyph, '#00875a', 'Moment', 'A photo or video that disappears after 24 hours.'],
  [ClapperboardGlyph, '#ff2d55', 'Clip', 'Short vertical video (up to 60 s) that can reach everyone on campus.'],
  [VenetianMaskGlyph, '#5856d6', 'Anonymous post', 'Text, voice or poll with no name. Disappears in 7 days.'],
];

export function ContentTypes({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-ct-bg" />
      <div className="c07-ct-scrim" onClick={api.back} />
      <div className="c07-ct-sheet">
        <div className="c07-ct-grabber" />
        <div className="c07-ct-title">What’s the difference?</div>
        <div className="c07-ct-body">
          {CONTENT_TYPES.map(([Ic, c, t, s]) => (
            <button
              key={t}
              type="button"
              className="c07-ct-row hit-44"
              onClick={() => {
                if (t === 'Post' || t === 'Moment') api.go('create-camera');
                else api.external(t === 'Clip' ? 'clips-create' : 'pulse-compose', t);
              }}
            >
              <span className="c07-ct-ic" style={{ background: c }}><Ic size={22} /></span>
              <span className="c07-ct-main">
                <span className="c07-ct-title-t">{t}</span>
                <span className="c07-ct-sub">{s}</span>
              </span>
              <ChevronRight size={18} className="c07-ct-chev" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 194 · create-menu — Create menu (+) (sheet over camera)           */
/* ================================================================== */

const CREATE_MENU_ICONS: [React.ComponentType<{ size?: number }>, string, string, string | null][] = [
  [Camera, '#0a84ff', 'Camera', 'create-camera'],
  [ClapperboardGlyph, '#ff2d55', 'Clip', 'clips-create'],
  [TypeGlyph, '#ff9500', 'Text', 'create-text'],
  [ListGlyph, '#34c759', 'Poll', 'create-poll'],
  [Mic, '#bf5af2', 'Voice', 'create-voice'],
  [VenetianMaskGlyph, '#5856d6', 'Anonymous', 'pulse-compose'],
  [LaughGlyph, '#ff9f0a', 'Meme', 'meme-templates'],
];

/** Which create-menu icons land on a screen inside this chapter; the rest
 *  are composers that live outside Chapter 07 and open via `api.external`. */
const CREATE_MENU_GO: Partial<Record<string, Create07ScreenId>> = {
  Camera: 'create-camera',
  Text: 'create-text',
  Poll: 'create-poll',
  Voice: 'create-voice',
  Meme: 'meme-templates',
};

const CREATE_MENU_ROWS: [React.ComponentType<{ size?: number }>, string, string, string][] = [
  [Users, '#00875a', 'New group', 'group-new'],
  [CalendarPlusGlyph, '#ff2d55', 'Create an event', 'event-create'],
  [FileUpGlyph, '#ff9500', 'Share a file', 'Study Library'],
  [Megaphone, '#f5a300', 'Post a notice', 'Class reps & staff'],
];

export function CreateMenu({ api }: { api: Api }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="c07-cm-bg" />
      <div className="c07-cm-scrim" onClick={api.back} />
      <div className="c07-cm-sheet">
        <div className="c07-cm-grabber" />
        <div className="c07-cm-head">
          <span className="c07-cm-head-title">Create</span>
          <button type="button" className="c07-cm-x hit-44" onClick={api.back}><X size={20} /></button>
        </div>
        <div className="c07-cm-grid">
          {CREATE_MENU_ICONS.map(([Ic, c, t, to]) => (
            <button
              key={t}
              type="button"
              className="c07-cm-tile hit-44"
              onClick={() => {
                const dest = CREATE_MENU_GO[t];
                if (dest) api.go(dest);
                else api.external(to ?? 'pulse-compose', t);
              }}
            >
              <span className="c07-cm-ic" style={{ background: c }}><Ic size={24} /></span>
              <span className="c07-cm-label">{t}</span>
            </button>
          ))}
        </div>
        <div className="c07-cm-group-head">Start something</div>
        <div className="c07-cm-group">
          {CREATE_MENU_ROWS.map(([Ic, c, t, sub]) => (
            <button
              key={t}
              type="button"
              className="c07-cm-row hit-44"
              onClick={() => api.external(sub === 'group-new' ? 'group-new' : sub === 'event-create' ? 'event-create' : sub === 'Study Library' ? 'library-upload' : 'notice-create', t)}
            >
              <span className="c07-cm-row-ic" style={{ background: c }}><Ic size={18} /></span>
              <span className="c07-cm-row-main">
                <span className="c07-cm-row-title">{t}</span>
                <span className="c07-cm-row-sub">{sub === 'Study Library' || sub === 'Class reps & staff' ? sub : ''}</span>
              </span>
              <ChevronRight size={18} className="c07-cm-row-chev" />
            </button>
          ))}
        </div>
        <button type="button" className="c07-cm-draft hit-44" onClick={() => api.go('drafts')}>
          Drafts
        </button>
        <button type="button" className="c07-cm-notsure hit-44" onClick={() => api.go('content-types')}>
          Not sure which to use?
        </button>
      </div>
    </div>
  );
}
