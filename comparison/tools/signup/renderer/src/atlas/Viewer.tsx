import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../utils/cn";
import { Device, I, NavCtx } from "../kit";
import { BY_ID, FLOWS, NO, SCREENS } from "../screens";
import { downloadOne, pad } from "./exporter";

export function Viewer({ startId, dark, setDark, onClose }: { startId: string; dark: boolean; setDark: (b: boolean) => void; onClose: () => void }) {
  const [hist, setHist] = useState<string[]>([startId]);
  const [hot, setHot] = useState(false);
  const [vh, setVh] = useState(window.innerHeight);
  const [vw, setVw] = useState(window.innerWidth);
  const [busy, setBusy] = useState(false);
  const [links, setLinks] = useState<string[]>([]);
  const deviceRef = useRef<HTMLDivElement>(null);
  const cur = hist[hist.length - 1];
  const s = BY_ID.get(cur)!;
  const idx = SCREENS.findIndex((x) => x.id === cur);
  const flow = FLOWS.find((f) => f.id === s.flow)!;

  const go = useCallback((id: string) => {
    if (BY_ID.has(id)) setHist((h) => (h[h.length - 1] === id ? h : [...h, id]));
  }, []);
  const back = useCallback(() => setHist((h) => (h.length > 1 ? h.slice(0, -1) : h)), []);
  const jumpTo = useCallback((i: number) => {
    const n = SCREENS[(i + SCREENS.length) % SCREENS.length];
    setHist([n.id]);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") jumpTo(idx + 1);
      if (e.key === "ArrowLeft") jumpTo(idx - 1);
      if (e.key.toLowerCase() === "b") back();
      if (e.key.toLowerCase() === "h") setHot((x) => !x);
    };
    const onResize = () => {
      setVh(window.innerHeight);
      setVw(window.innerWidth);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = "";
    };
  }, [idx, jumpTo, back, onClose]);

  // read real tap targets from rendered DOM
  useEffect(() => {
    const t = setTimeout(() => {
      const set = new Set<string>();
      deviceRef.current?.querySelectorAll("[data-tap]").forEach((e) => {
        const v = e.getAttribute("data-tap")!;
        if (v !== "x" && v !== "act" && v !== "state" && v !== "back" && v !== cur) set.add(v);
      });
      setLinks([...set]);
    }, 30);
    return () => clearTimeout(t);
  }, [cur, dark]);

  const wide = vw >= 900;
  const scale = Math.min(1, (vh - (wide ? 48 : 150)) / 868, wide ? 2 : (vw - 24) / 414);
  const ctx = useMemo(() => ({ go, back, proto: true }), [go, back]);

  return (
    <div className="fixed inset-0 z-[100] flex bg-black/80 backdrop-blur-md" onClick={onClose}>
      <div className={cn("flex h-full w-full", wide ? "flex-row" : "flex-col overflow-y-auto")} onClick={(e) => e.stopPropagation()}>
        <div className={cn("relative flex items-center justify-center", wide ? "flex-1" : "shrink-0 py-3")}>
          <button onClick={() => jumpTo(idx - 1)} className="absolute left-4 z-10 hidden h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 md:flex" aria-label="Previous screen"><I.ChevronLeft size={26} /></button>
          <button onClick={() => jumpTo(idx + 1)} className={cn("absolute z-10 hidden h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 md:flex", wide ? "right-4" : "right-4")} aria-label="Next screen"><I.ChevronRight size={26} /></button>
          <div style={{ width: 414 * scale, height: 868 * scale }}>
            <div ref={deviceRef} className={cn(hot && "hot")} style={{ transform: `scale(${scale})`, transformOrigin: "0 0", width: 414, height: 868 }}>
              <NavCtx.Provider value={ctx}>
                <Device key={cur + String(dark)} dark={dark || !!s.dark} platform={s.platform}>{s.render()}</Device>
              </NavCtx.Provider>
            </div>
          </div>
        </div>

        <aside className={cn("flex shrink-0 flex-col bg-[#f5f5f7] text-neutral-900", wide ? "h-full w-[400px] overflow-y-auto" : "min-h-[320px] rounded-t-[28px]")}>
          <div className="flex items-center justify-between border-b border-black/5 p-5">
            <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider" style={{ color: flow.color }}><span className="h-2 w-2 rounded-full" style={{ background: flow.color }} />{flow.num} · {flow.title}</div>
            <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-black/5 hover:bg-black/10" aria-label="Close"><I.X size={18} /></button>
          </div>
          <div className="p-5">
            <div className="text-[12px] font-semibold text-neutral-500">Screen #{pad(NO.get(cur)!)} of {SCREENS.length} · <span className="font-mono">{s.id}</span></div>
            <h2 className="mt-1 text-[28px] font-bold leading-tight tracking-[-0.03em]">{s.title}</h2>
            <div className="mt-2 flex flex-wrap gap-1.5"><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold uppercase text-emerald-800">{s.state ?? "Default"}</span>{s.dark && <span className="rounded-full bg-neutral-900 px-2.5 py-1 text-[11px] font-bold uppercase text-white">Always dark</span>}</div>
            <p className="mt-3 text-[15px] leading-snug text-neutral-700">{s.desc}</p>

            {s.notes && s.notes.length > 0 && (
              <>
                <div className="mb-2 mt-5 text-[12px] font-bold uppercase tracking-wider text-neutral-500">Interactions</div>
                <ul className="space-y-2">{s.notes.map((n) => <li key={n} className="flex gap-2 text-[14px] leading-snug"><I.MousePointerClick size={15} className="mt-0.5 shrink-0 text-emerald-700" />{n}</li>)}</ul>
              </>
            )}

            {links.length > 0 && (
              <>
                <div className="mb-2 mt-5 text-[12px] font-bold uppercase tracking-wider text-neutral-500">Taps lead to ({links.length})</div>
                <div className="flex flex-wrap gap-1.5">{links.filter((l) => BY_ID.has(l)).map((l) => <button key={l} onClick={() => go(l)} className="rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-emerald-800 shadow-sm ring-1 ring-black/5 hover:bg-emerald-50">{BY_ID.get(l)!.title}</button>)}</div>
              </>
            )}

            {hist.length > 1 && (
              <>
                <div className="mb-2 mt-5 text-[12px] font-bold uppercase tracking-wider text-neutral-500">Your path</div>
                <div className="flex flex-wrap items-center gap-1 text-[12px] text-neutral-600">{hist.map((h, i) => <span key={i} className="flex items-center gap-1"><span className={i === hist.length - 1 ? "font-bold text-neutral-900" : ""}>{BY_ID.get(h)!.title}</span>{i < hist.length - 1 && <I.ChevronRight size={12} />}</span>)}</div>
              </>
            )}
          </div>

          <div className="mt-auto space-y-3 border-t border-black/5 p-5">
            <div className="grid grid-cols-2 gap-2">
              <button onClick={back} disabled={hist.length < 2} className="flex h-11 items-center justify-center gap-2 rounded-full bg-white text-[14px] font-semibold shadow-sm ring-1 ring-black/5 disabled:opacity-40"><I.Undo2 size={16} /> Back (B)</button>
              <button onClick={() => setHist([startId])} className="flex h-11 items-center justify-center gap-2 rounded-full bg-white text-[14px] font-semibold shadow-sm ring-1 ring-black/5"><I.RotateCcw size={16} /> Restart</button>
              <button onClick={() => setHot(!hot)} className={cn("flex h-11 items-center justify-center gap-2 rounded-full text-[14px] font-semibold shadow-sm ring-1 ring-black/5", hot ? "bg-emerald-700 text-white" : "bg-white")}><I.Crosshair size={16} /> Hotspots (H)</button>
              <button onClick={() => setDark(!dark)} className="flex h-11 items-center justify-center gap-2 rounded-full bg-white text-[14px] font-semibold shadow-sm ring-1 ring-black/5">{dark ? <I.Sun size={16} /> : <I.Moon size={16} />} {dark ? "Light" : "Dark"}</button>
            </div>
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await downloadOne(s, dark);
                } finally {
                  setBusy(false);
                }
              }}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#00875a] text-[15px] font-semibold text-white disabled:opacity-60"
            >
              <I.Download size={18} /> {busy ? "Rendering…" : "Download this screen (PNG @3x)"}
            </button>
            <div className="text-center text-[12px] text-neutral-500">← → move through screens · tap the phone to click through</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
