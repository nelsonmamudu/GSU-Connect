import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { getFontEmbedCSS, toCanvas } from "html-to-image";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { Device } from "../kit";
import { FLOWS, NO, SCREENS } from "../screens";
import type { ScreenDef } from "../types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const pad = (n: number, l = 3) => String(n).padStart(l, "0");

function stage() {
  let el = document.getElementById("export-stage") as HTMLDivElement | null;
  if (!el) {
    el = document.createElement("div");
    el.id = "export-stage";
    el.style.cssText = "position:fixed;left:-20000px;top:0;width:414px;height:868px;pointer-events:none;";
    document.body.appendChild(el);
  }
  return el;
}

async function mount(s: ScreenDef, dark: boolean) {
  const host = stage();
  host.innerHTML = "";
  const mountPoint = document.createElement("div");
  host.appendChild(mountPoint);
  const root = createRoot(mountPoint);
  flushSync(() => root.render(createElement(Device, { dark: dark || !!s.dark, platform: s.platform, children: s.render() })));
  await sleep(25);
  return { node: mountPoint.firstElementChild as HTMLElement, root, mountPoint };
}

/** Which screens does each screen link to (read from the real rendered DOM) */
let linkCache: Map<string, string[]> | null = null;
export async function collectLinks() {
  if (linkCache) return linkCache;
  const out = new Map<string, string[]>();
  for (const s of SCREENS) {
    const { node, root } = await mount(s, false);
    const set = new Set<string>();
    node.querySelectorAll("[data-tap]").forEach((e) => {
      const v = e.getAttribute("data-tap")!;
      if (v !== "x" && v !== "act" && v !== "state" && v !== "back" && v !== s.id) set.add(v);
    });
    out.set(s.id, [...set]);
    root.unmount();
  }
  linkCache = out;
  return out;
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

export async function screenCanvas(s: ScreenDef, dark: boolean, ratio = 2, fontCss?: string) {
  const { node, root } = await mount(s, dark);
  const css = fontCss ?? (await getFontEmbedCSS(node));
  const canvas = await toCanvas(node, { pixelRatio: ratio, fontEmbedCSS: css, width: 414, height: 868 });
  root.unmount();
  return canvas;
}

export async function downloadOne(s: ScreenDef, dark: boolean) {
  const c = await screenCanvas(s, dark, 3);
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/png"));
  download(blob, `${pad(NO.get(s.id)!)}-${s.id}-${dark ? "dark" : "light"}.png`);
}

/* ---------------- Markdown spec ---------------- */
export async function buildSpec() {
  const links = await collectLinks();
  const titleOf = (id: string) => {
    const s = SCREENS.find((x) => x.id === id);
    return s ? `#${pad(NO.get(id)!)} ${s.title}` : id;
  };
  let md = `# GSU Connect 2.0 · Screen Specification\n\n${SCREENS.length} screens across ${FLOWS.length} flows. Generated from the interactive Design Atlas.\n\n`;
  md += `Each entry lists the screen ID, its state, purpose, the gestures/taps designed on it, and the exact screens each tappable element leads to (read from the live prototype).\n\n`;
  for (const f of FLOWS) {
    const list = SCREENS.filter((s) => s.flow === f.id);
    md += `\n---\n\n## ${f.num} · ${f.title}\n\n${f.blurb}\n\n*Benchmarks studied:* ${f.bench}\n\n`;
    for (const s of list) {
      md += `### #${pad(NO.get(s.id)!)} ${s.title}\n\n- **ID:** \`${s.id}\`\n- **State:** ${s.state ?? "Default"}\n- **Purpose:** ${s.desc}\n`;
      if (s.notes?.length) md += `- **Interactions:**\n${s.notes.map((n) => `  - ${n}`).join("\n")}\n`;
      const l = links.get(s.id) ?? [];
      if (l.length) md += `- **Taps lead to:** ${l.map(titleOf).join(" · ")}\n`;
      md += `\n`;
    }
  }
  return md;
}

/* ---------------- Export all ---------------- */
const clean = (t: string) =>
  t
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/·/g, "-")
    .replace(/→/g, "->")
    .replace(/…/g, "...")
    .replace(/[—–]/g, "-")
    .replace(/₦/g, "NGN ")
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "");

export interface ExportOpts {
  light: boolean;
  dark: boolean;
  zip: boolean;
  pdf: boolean;
  onProgress: (done: number, total: number, label: string) => void;
  cancelled: () => boolean;
}

export async function exportAll(o: ExportOpts) {
  const themes: boolean[] = [];
  if (o.light) themes.push(false);
  if (o.dark) themes.push(true);
  if (!themes.length) return;
  const total = SCREENS.length * themes.length + 1;
  let done = 0;
  const zip = new JSZip();
  const links = await collectLinks();
  o.onProgress(0, total, "Preparing…");

  // fonts once
  const probe = await mount(SCREENS[0], false);
  const fontCss = await getFontEmbedCSS(probe.node);
  probe.root.unmount();

  let pdf: jsPDF | null = null;
  const W = 1280;
  const H = 900;
  if (o.pdf) {
    pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [W, H], compress: true, hotfixes: ["px_scaling"] });
    // cover
    pdf.setFillColor(0, 135, 90);
    pdf.rect(0, 0, W, H, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(76);
    pdf.text("GSU Connect 2.0", 90, 380);
    pdf.setFontSize(34);
    pdf.setFont("helvetica", "normal");
    pdf.text("Design Atlas  |  every screen, state and interaction", 90, 440);
    pdf.setFontSize(22);
    pdf.text(`${SCREENS.length} screens  -  ${FLOWS.length} flows  -  iOS design language`, 90, 490);
    // contents
    pdf.addPage([W, H], "landscape");
    pdf.setFillColor(245, 245, 247);
    pdf.rect(0, 0, W, H, "F");
    pdf.setTextColor(20, 20, 22);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(40);
    pdf.text("Contents", 70, 90);
    pdf.setFontSize(20);
    FLOWS.forEach((f, i) => {
      const count = SCREENS.filter((s) => s.flow === f.id).length;
      const col = i < 10 ? 0 : 1;
      const y = 150 + (i % 10) * 64;
      pdf!.setFont("helvetica", "bold");
      pdf!.text(`${f.num}  ${clean(f.title)}`, 70 + col * 600, y);
      pdf!.setFont("helvetica", "normal");
      pdf!.setTextColor(110, 110, 115);
      pdf!.setFontSize(15);
      pdf!.text(`${count} screens`, 70 + col * 600, y + 22);
      pdf!.setFontSize(20);
      pdf!.setTextColor(20, 20, 22);
    });
  }

  const flowSeen = new Set<string>();
  for (let ti = 0; ti < themes.length; ti++) {
    const dark = themes[ti];
    const tName = dark ? "dark" : "light";
    for (const s of SCREENS) {
      if (o.cancelled()) throw new Error("cancelled");
      o.onProgress(done, total, `${tName} · #${pad(NO.get(s.id)!)} ${s.title}`);
      const canvas = await screenCanvas(s, dark, 2, fontCss);
      const f = FLOWS.find((x) => x.id === s.flow)!;
      if (o.zip) {
        const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), "image/png"));
        zip.folder(tName)!.folder(`${f.num}-${f.id}`)!.file(`${pad(NO.get(s.id)!)}-${s.id}.png`, blob);
      }
      if (pdf && ti === 0) {
        if (!flowSeen.has(f.id)) {
          flowSeen.add(f.id);
          pdf.addPage([W, H], "landscape");
          pdf.setFillColor(f.color);
          pdf.rect(0, 0, W, H, "F");
          pdf.setTextColor(255, 255, 255);
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(120);
          pdf.text(f.num, 90, 330);
          pdf.setFontSize(60);
          pdf.text(clean(f.title), 90, 420);
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(24);
          pdf.text(pdf.splitTextToSize(clean(f.blurb), 900), 90, 480);
          pdf.setFontSize(18);
          pdf.text(pdf.splitTextToSize("Benchmarks studied: " + clean(f.bench), 900), 90, 600);
        }
        // flat background to remove transparent corners
        const flat = document.createElement("canvas");
        flat.width = canvas.width;
        flat.height = canvas.height;
        const ctx = flat.getContext("2d")!;
        ctx.fillStyle = "#f5f5f7";
        ctx.fillRect(0, 0, flat.width, flat.height);
        ctx.drawImage(canvas, 0, 0);
        const jpg = flat.toDataURL("image/jpeg", 0.85);
        pdf.addPage([W, H], "landscape");
        pdf.setFillColor(245, 245, 247);
        pdf.rect(0, 0, W, H, "F");
        const imgH = 840;
        const imgW = (414 / 868) * imgH;
        pdf.addImage(jpg, "JPEG", 60, 30, imgW, imgH, undefined, "FAST");
        const x = 60 + imgW + 70;
        const tw = W - x - 60;
        pdf.setTextColor(120, 120, 128);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(15);
        pdf.text(`${f.num}  ${clean(f.title).toUpperCase()}   |   SCREEN #${pad(NO.get(s.id)!)}`, x, 80);
        pdf.setTextColor(15, 15, 18);
        pdf.setFontSize(40);
        const tl = pdf.splitTextToSize(clean(s.title), tw);
        pdf.text(tl, x, 135);
        let y = 135 + tl.length * 44;
        pdf.setFontSize(14);
        pdf.setTextColor(0, 135, 90);
        pdf.text(`STATE: ${(s.state ?? "Default").toUpperCase()}    ID: ${s.id}`, x, y);
        y += 34;
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(18);
        pdf.setTextColor(50, 50, 56);
        const dl = pdf.splitTextToSize(clean(s.desc), tw);
        pdf.text(dl, x, y);
        y += dl.length * 25 + 24;
        if (s.notes?.length) {
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(15);
          pdf.setTextColor(15, 15, 18);
          pdf.text("INTERACTIONS", x, y);
          y += 26;
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(16);
          pdf.setTextColor(50, 50, 56);
          for (const n of s.notes) {
            const nl = pdf.splitTextToSize("-  " + clean(n), tw);
            pdf.text(nl, x, y);
            y += nl.length * 22 + 8;
          }
          y += 14;
        }
        const l = (links.get(s.id) ?? []).slice(0, 12);
        if (l.length && y < H - 90) {
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(15);
          pdf.setTextColor(15, 15, 18);
          pdf.text("TAPS LEAD TO", x, y);
          y += 24;
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(14);
          pdf.setTextColor(0, 100, 200);
          const names = l.map((id) => `#${pad(NO.get(id) ?? 0)} ${clean(SCREENS.find((z) => z.id === id)?.title ?? id)}`);
          const ll = pdf.splitTextToSize(names.join("   |   "), tw);
          pdf.text(ll.slice(0, 6), x, y);
        }
      }
      done++;
      if (done % 4 === 0) await sleep(0);
    }
  }

  o.onProgress(done, total, "Packaging…");
  const spec = await buildSpec();
  if (o.zip) {
    zip.file("SPEC.md", spec);
    zip.file("README.txt", `GSU Connect 2.0 Design Atlas export\n${SCREENS.length} screens x ${themes.length} theme(s).\nFolders: theme / flow / screen number-id.png (828x1736 px).\nSPEC.md documents every screen, interaction and destination.\n`);
    const blob = await zip.generateAsync({ type: "blob", compression: "STORE" }, (m) => o.onProgress(done, total, `Zipping ${Math.round(m.percent)}%`));
    download(blob, "GSU-Connect-Design-Atlas-screens.zip");
  }
  if (pdf) download(pdf.output("blob"), "GSU-Connect-Design-Atlas.pdf");
  o.onProgress(total, total, "Done");
}
