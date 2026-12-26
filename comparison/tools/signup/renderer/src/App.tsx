import { memo, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "./utils/cn";
import { Device, I } from "./kit";
import { FLOWS, LEGACY_COUNT, NO, SCREENS } from "./screens";
import type { ScreenDef } from "./types";
import { Foundations } from "./atlas/Foundations";
import { V3 } from "./atlas/V3";
import { V4 } from "./atlas/V4";
import { Viewer } from "./atlas/Viewer";
import { buildSpec, download, exportAll, pad } from "./atlas/exporter";

/* Only mount heavy phones when near the viewport */
function Lazy({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const all = typeof location !== "undefined" && location.search.includes("all");
  const [on, setOn] = useState(all);
  useEffect(() => {
    const el = ref.current;
    if (!el || all) return;
    const io = new IntersectionObserver((e) => setOn(e[0].isIntersecting), { rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [all]);
  return (
    <div ref={ref} style={{ width: w, height: h }}>
      {on ? children : <div className="h-full w-full animate-pulse rounded-[40px] bg-black/5" />}
    </div>
  );
}

const Card = memo(function Card({ s, z, dark, notes, onOpen }: { s: ScreenDef; z: number; dark: boolean; notes: boolean; onOpen: (id: string) => void }) {
  return (
    <div id={`s-${s.id}`} style={{ width: 414 * z }} className="shrink-0 scroll-mt-32">
      <button onClick={() => onOpen(s.id)} className="group block cursor-zoom-in rounded-[44px] text-left outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-emerald-500/50" aria-label={`Open ${s.title}`}>
        <Lazy w={414 * z} h={868 * z}>
          <div style={{ transform: `scale(${z})`, transformOrigin: "0 0", width: 414, height: 868 }}>
            <Device dark={dark || !!s.dark} platform={s.platform}>{s.render()}</Device>
          </div>
        </Lazy>
      </button>
      <div className="mt-3 px-1">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
          <span>#{pad(NO.get(s.id)!)}</span>
          {s.state && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">{s.state}</span>}
          {NO.get(s.id)! > LEGACY_COUNT && <span className="rounded-full bg-violet-600 px-2 py-0.5 text-white">New</span>}
          {s.ref && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-violet-800" title="Lines of the build team’s list closed by this screen">{s.ref}</span>}
        </div>
        <h3 className="mt-0.5 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-neutral-900">{s.title}</h3>
        <p className="mt-1 text-[12.5px] leading-snug text-neutral-600">{s.desc}</p>
        {notes && s.notes && (
          <ul className="mt-2 space-y-1.5 rounded-[14px] bg-white p-3 text-[12px] leading-snug text-neutral-700 ring-1 ring-black/5">
            {s.notes.map((n) => (
              <li key={n} className="flex gap-1.5"><span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />{n}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
});

export default function App() {
  const [q, setQ] = useState("");
  const [dark, setDark] = useState(false);
  const [zoom, setZoom] = useState(() => (typeof location !== "undefined" && +(new URLSearchParams(location.search).get("z") ?? 0)) || 0.64);
  const [notes, setNotes] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const [exp, setExp] = useState(false);
  const [active, setActive] = useState("foundations");
  const [menu, setMenu] = useState(false);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return SCREENS;
    return SCREENS.filter((s) => {
      const f = FLOWS.find((x) => x.id === s.flow)!;
      return [s.title, s.desc, s.state ?? "", s.id, f.title, ...(s.notes ?? [])].join(" ").toLowerCase().includes(t);
    });
  }, [q]);

  const byFlow = useMemo(() => FLOWS.map((f) => ({ f, list: filtered.filter((s) => s.flow === f.id) })).filter((x) => x.list.length), [filtered]);

  useEffect(() => {
    const els = ["foundations", ...FLOWS.map((f) => `flow-${f.id}`)].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (es) => {
        const v = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (v) setActive(v.target.id);
      },
      { rootMargin: "-120px 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [byFlow]);

  const go = (id: string) => {
    setMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-neutral-900">
      <header className="sticky top-0 z-40 border-b border-black/5 bg-[#f5f5f7]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[2000px] flex-wrap items-center gap-3 px-4 py-3 md:px-6">
          <button onClick={() => setMenu(!menu)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/5 lg:hidden" aria-label="Topics"><I.Menu size={20} /></button>
          <div className="mr-2 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-gradient-to-br from-[#17c98a] to-[#00613f]"><svg width="22" height="22" viewBox="0 0 64 64" fill="none"><circle cx="25" cy="32" r="16" fill="#fff" /><circle cx="40" cy="32" r="16" stroke="#fff" strokeWidth="5" /></svg></div>
            <div className="leading-tight"><div className="text-[16px] font-bold tracking-[-0.02em]">GSU Connect · Design Atlas v4</div><div className="text-[12px] text-neutral-500">{SCREENS.length} phone screens · {FLOWS.length} flows · light & dark</div></div>
          </div>
          <label className="relative order-3 w-full md:order-none md:ml-2 md:w-[340px]">
            <span className="sr-only">Find a topic or feature</span>
            <I.Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a topic or feature…" className="h-10 w-full rounded-full bg-white pl-10 pr-4 text-[14px] shadow-sm ring-1 ring-black/5 outline-none placeholder:text-neutral-400 focus:ring-2 focus:ring-emerald-600" />
          </label>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="flex h-10 rounded-full bg-white p-1 shadow-sm ring-1 ring-black/5">
              {[["Light", false, I.Sun], ["Dark", true, I.Moon]].map(([t, v, Ic]) => { const C = Ic as typeof I.Sun; return <button key={t as string} onClick={() => setDark(v as boolean)} className={cn("flex items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold", dark === v ? "bg-neutral-900 text-white" : "text-neutral-600")}><C size={14} />{t as string}</button>; })}
            </div>
            <label className="hidden h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold shadow-sm ring-1 ring-black/5 md:flex">Size<input type="range" min={0.4} max={1} step={0.02} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="w-24 accent-emerald-700" /></label>
            <button onClick={() => setNotes(!notes)} className={cn("hidden h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold shadow-sm ring-1 ring-black/5 md:flex", notes ? "bg-emerald-700 text-white" : "bg-white")}><I.ListChecks size={15} /> Interactions</button>
            <button onClick={() => setExp(true)} className="flex h-10 items-center gap-2 rounded-full bg-[#00875a] px-5 text-[14px] font-semibold text-white shadow-sm"><I.Download size={16} /> Export</button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[2000px]">
        <nav aria-label="Topics" className={cn("z-30 w-[270px] shrink-0 overflow-y-auto border-r border-black/5 bg-[#f5f5f7] p-4", "lg:sticky lg:top-[73px] lg:block lg:h-[calc(100vh-73px)]", menu ? "fixed inset-y-0 left-0 top-[73px] block shadow-2xl" : "hidden")}>
          <button onClick={() => go("v4")} className="mb-1 flex w-full items-center gap-2 rounded-[12px] bg-emerald-700 px-3 py-2 text-left text-[14px] font-semibold text-white"><I.Sparkles size={15} /> v4 · What was left</button>
          <button onClick={() => go("v3")} className="mb-1 flex w-full items-center gap-2 rounded-[12px] bg-white px-3 py-2 text-left text-[14px] font-semibold text-emerald-800 ring-1 ring-black/5"><I.History size={15} /> v3 · Answers &amp; coverage</button>
          <button onClick={() => go("foundations")} className={cn("mb-1 flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left text-[14px] font-semibold", active === "foundations" ? "bg-white shadow-sm ring-1 ring-black/5" : "text-neutral-600 hover:bg-white/60")}><I.Palette size={16} /> Foundations & flows</button>
          <div className="mb-2 mt-4 px-3 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Screens</div>
          {FLOWS.map((f) => {
            const c = filtered.filter((s) => s.flow === f.id).length;
            return (
              <button key={f.id} disabled={!c} onClick={() => go(`flow-${f.id}`)} className={cn("flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-left text-[13.5px] font-medium disabled:opacity-30", active === `flow-${f.id}` ? "bg-white font-semibold shadow-sm ring-1 ring-black/5" : "text-neutral-600 hover:bg-white/60")}>
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: f.color }} />
                <span className="flex-1 truncate"><span className="text-neutral-400">{f.num}</span> {f.title}</span>
                <span className="text-[11px] text-neutral-400">{c}</span>
              </button>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 px-4 py-8 md:px-8">
          {!q && <V4 />}
          {!q && <V3 />}
          {!q && <Foundations />}
          {q && <div className="mb-6 text-[15px] text-neutral-600">{filtered.length} screens match “{q}”</div>}
          {byFlow.length === 0 && <div className="py-24 text-center text-neutral-500">No screens match. Try “check-in”, “offline” or “anonymous”.</div>}
          {byFlow.map(({ f, list }) => (
            <section key={f.id} id={`flow-${f.id}`} className="mt-20 scroll-mt-28">
              <div className="mb-7 flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-black/10 pb-5">
                <div className="text-[64px] font-black leading-none tracking-[-0.05em]" style={{ color: f.color }}>{f.num}</div>
                <div className="min-w-[260px] flex-1">
                  <h2 className="text-[32px] font-bold leading-tight tracking-[-0.03em]">{f.title}</h2>
                  <p className="mt-1 max-w-3xl text-[15px] leading-snug text-neutral-600">{f.blurb}</p>
                  <div className="mt-2 flex items-center gap-1.5 text-[12px] text-neutral-500"><I.Telescope size={14} /> Studied: {f.bench}</div>
                </div>
                <div className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold shadow-sm ring-1 ring-black/5">{list.length} screens</div>
              </div>
              <div className="flex flex-wrap gap-x-8 gap-y-12">
                {list.map((s) => <Card key={s.id} s={s} z={zoom} dark={dark} notes={notes} onOpen={setOpen} />)}
              </div>
            </section>
          ))}
          <footer className="mt-24 border-t border-black/10 pt-6 pb-10 text-[13px] text-neutral-500">GSU Connect Design Atlas · independent product, not affiliated with Gombe State University · all faces are stock photography used as placeholders.</footer>
        </main>
      </div>

      {open && <Viewer startId={open} dark={dark} setDark={setDark} onClose={() => setOpen(null)} />}
      {exp && <ExportModal onClose={() => setExp(false)} />}
    </div>
  );
}

function ExportModal({ onClose }: { onClose: () => void }) {
  const [light, setLight] = useState(true);
  const [dark, setDark] = useState(true);
  const [zip, setZip] = useState(true);
  const [pdf, setPdf] = useState(true);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ d: 0, t: 1, l: "" });
  const [err, setErr] = useState("");
  const cancel = useRef(false);

  const run = async () => {
    setErr("");
    cancel.current = false;
    setBusy(true);
    try {
      await exportAll({ light, dark, zip, pdf, onProgress: (d, t, l) => setProg({ d, t, l }), cancelled: () => cancel.current });
    } catch (e) {
      if ((e as Error).message !== "cancelled") setErr("Export failed: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const Opt = ({ v, set, t, s }: { v: boolean; set: (b: boolean) => void; t: string; s: string }) => (
    <button onClick={() => set(!v)} disabled={busy} className={cn("flex w-full items-center gap-3 rounded-[16px] p-3.5 text-left ring-1", v ? "bg-emerald-50 ring-emerald-600" : "bg-white ring-black/10")}>
      <span className={cn("flex h-6 w-6 items-center justify-center rounded-full", v ? "bg-emerald-700 text-white" : "bg-neutral-200")}>{v && <I.Check size={15} strokeWidth={3.5} />}</span>
      <span><span className="block text-[15px] font-semibold">{t}</span><span className="block text-[12.5px] text-neutral-500">{s}</span></span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={() => !busy && onClose()}>
      <div className="w-full max-w-[520px] rounded-[32px] bg-[#f5f5f7] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between"><div><h2 className="text-[26px] font-bold tracking-[-0.03em]">Export the design</h2><p className="mt-1 text-[14px] text-neutral-600">Renders all {SCREENS.length} screens in your browser. Nothing is uploaded.</p></div><button disabled={busy} onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-black/5"><I.X size={18} /></button></div>
        <div className="mt-5 space-y-2.5">
          <Opt v={zip} set={setZip} t="ZIP of PNG images" s="One 828×1736 image per screen, organised by theme and flow, plus SPEC.md" />
          <Opt v={pdf} set={setPdf} t="PDF design book" s="Cover, contents, flow dividers and one page per screen with notes and destinations" />
        </div>
        <div className="mb-1.5 mt-4 text-[12px] font-bold uppercase tracking-wider text-neutral-500">Themes</div>
        <div className="grid grid-cols-2 gap-2.5"><Opt v={light} set={setLight} t="Light" s="Default iOS look" /><Opt v={dark} set={setDark} t="Dark" s="True-black OLED" /></div>
        {busy && (
          <div className="mt-5"><div className="h-2 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-emerald-700 transition-all" style={{ width: `${(prog.d / prog.t) * 100}%` }} /></div><div className="mt-1.5 flex justify-between text-[12px] text-neutral-600"><span className="truncate pr-3">{prog.l}</span><span>{prog.d}/{prog.t}</span></div></div>
        )}
        {err && <div className="mt-3 rounded-[12px] bg-red-50 p-3 text-[13px] text-red-700">{err}</div>}
        <div className="mt-5 flex gap-2.5">
          {busy ? <button onClick={() => (cancel.current = true)} className="h-12 flex-1 rounded-full bg-white text-[15px] font-semibold ring-1 ring-black/10">Cancel</button> : <button disabled={(!zip && !pdf) || (!light && !dark)} onClick={run} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#00875a] text-[15px] font-semibold text-white disabled:opacity-40"><I.Download size={18} /> Start export</button>}
          <button disabled={busy} onClick={async () => download(new Blob([await buildSpec()], { type: "text/markdown" }), "GSU-Connect-SPEC.md")} className="h-12 rounded-full bg-white px-5 text-[14px] font-semibold ring-1 ring-black/10 disabled:opacity-40">Spec only (.md)</button>
        </div>
        <p className="mt-3 text-[12px] text-neutral-500">Tip: the full export takes 1–3 minutes. Keep this tab open.</p>
      </div>
    </div>
  );
}
