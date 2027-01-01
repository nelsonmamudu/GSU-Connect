import React, { useState } from 'react';
import {
  X, Timer, Sparkles, ChevronLeft, ChevronRight, ChevronDown,
  Download, Pencil, Ghost, MapPin, Clock, Search,
  Volume2, Image as ImageIcon, Check, Play, Plus,
} from 'lucide-react';
import type { Api } from './Create07Base';
import {
  CamBg, CircleBtn, Avatar, Sheet, SearchField, Btn, photoUrl,
  Grid3x3, TypeGlyph, MusicGlyph, CropGlyph, AtGlyph, StickerGlyph, GaugeGlyph,
  UndoGlyph, HighlighterGlyph, BrushGlyph, EraserGlyph, ScissorsGlyph,
  FaceGlyph, QuestionGlyph, ImagesGlyph,
  BoltGlyph, SlidersGlyph, FlipCameraGlyph, RotateArrowGlyph, CameraXGlyph, ListCheckGlyph,
  NotesTag, StickerFire, StickerLaugh, StickerGrad, StickerBooks, StickerHeart,
  StickerHands, StickerCry, StickerSparkle,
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
