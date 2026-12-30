import type { ReactNode } from "react";
import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { Alert, Avatar, Back, Btn, Group, Hero, I, NavBar, Page, Row, Sheet, Skel, Tap, Text, type Icon } from "../kit";
import { Foot, Head } from "./common";
import { formScreen, listScreen, resultScreen, sheetScreen, type FieldDef, type GroupDef } from "./helpers";

export type Opt = { state?: string; dark?: boolean; after?: string; platform?: "android"; ref?: string };

/** short screen factory used by every v3 file */
export const S = (id: string, flow: string, title: string, desc: string, notes: string[], render: () => ReactNode, o: Opt = {}): ScreenDef => ({ id, flow, title, desc, notes, render, ...o });

/** greyed-out parent page, used behind sheets, alerts and menus */
export const Ghost = ({ rows = 6 }: { rows?: number }) => (
  <div className="px-5 pt-16">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="mb-4 flex items-center gap-3"><Skel className="h-[46px] w-[46px] !rounded-full" /><div className="flex-1 space-y-2"><Skel className="h-3 w-2/3" /><Skel className="h-3 w-1/2" /></div></div>
    ))}
  </div>
);

type TabK = "home" | "chats" | "campus" | "explore" | "create";

/** confirmation alert over a ghost page */
export function alertScreen(o: { id: string; flow: string; title: string; desc: string; notes: string[]; atitle: string; msg?: string; actions: { t: string; bold?: boolean; danger?: boolean; to?: string }[]; bg?: ReactNode; tab?: TabK } & Opt): ScreenDef {
  return S(o.id, o.flow, o.title, o.desc, o.notes, () => <Page tab={o.tab} dark={o.dark} overlay={<Alert title={o.atitle} msg={o.msg} actions={o.actions} />}>{o.bg ?? <Ghost />}</Page>, { state: o.state ?? "Confirm", dark: o.dark, after: o.after, ref: o.ref });
}

/** sheet over a ghost or supplied page */
export const sheet = (o: { id: string; flow: string; title: string; desc: string; notes: string[]; stitle?: string; h?: number; content: ReactNode; bg?: ReactNode; close?: boolean; tab?: TabK } & Opt) =>
  ({ ...sheetScreen({ id: o.id, flow: o.flow, title: o.title, desc: o.desc, notes: o.notes, state: o.state ?? "Sheet", dark: o.dark, after: o.after, bg: o.bg ?? <Ghost />, bgTab: o.tab, h: o.h ?? 520, sheetTitle: o.stitle, close: o.close, content: o.content }), ref: o.ref });

export { formScreen, listScreen, resultScreen, sheetScreen };
export type { FieldDef, GroupDef };

/** inset list rows in a card */
export const Rows = ({ rows, className }: { rows: { act?: string; icon?: Icon; color?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; to?: string; chev?: boolean; danger?: boolean; avatar?: ReactNode }[]; className?: string }) => (
  <div className={cn("mx-4 overflow-hidden rounded-[22px] bg-card", className)}>{rows.map((r, i) => <Row key={i} {...r} />)}</div>
);

export const Lbl = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("px-6 pb-1.5 pt-5 text-[13px] font-semibold uppercase tracking-wider text-l2", className)}>{children}</div>;

export const Note = ({ icon: Ic = I.Info, children, tone = "fill", className }: { icon?: Icon; children: ReactNode; tone?: "fill" | "red" | "gold" | "acc" | "indigo"; className?: string }) => {
  const t = { fill: "bg-fill text-l2", red: "bg-red/10 text-red", gold: "bg-gold/15 text-[#8a5a00] dark:text-gold", acc: "bg-accsoft text-acc", indigo: "bg-indigo/12 text-indigo" }[tone];
  return <div className={cn("mx-5 flex gap-2.5 rounded-[16px] p-3.5 text-[13.5px] leading-snug", t, className)}><Ic size={18} className="mt-px shrink-0" /><div>{children}</div></div>;
};

/** Chat header + body + optional composer, matching the existing chat thread */
export function ChatShell({ who = 0, name, sub = "online", children, composer = true, group, right, banner }: { who?: number; name?: string; sub?: string; children?: ReactNode; composer?: boolean | ReactNode; group?: boolean; right?: ReactNode; banner?: ReactNode }) {
  return (
    <>
      <NavBar
        left={<Back label="" />}
        title={<Tap to={group ? "group-info" : "chat-info"} className="flex items-center justify-center gap-2">{group ? <div className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-acc text-[13px] font-bold text-white dark:text-black">HB</div> : <Avatar n={who} size={30} />} {name ?? "Amina Bello"}</Tap>}
        sub={sub}
        right={right ?? <><I.Video size={22} className="text-acc" /><Tap to="chat-call"><I.Phone size={21} className="text-acc" /></Tap></>}
        border
      />
      {banner}
      <div className="space-y-2 pt-3">{children}</div>
      {composer === true && (
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-2.5 bg-bar px-3 pb-[32px] pt-2">
          <Tap to="chat-attach" className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-fill"><I.Plus size={22} /></Tap>
          <div className="flex min-h-[40px] flex-1 items-center rounded-[20px] border border-sep px-4 text-[16px] text-l3">Message<I.Smile size={22} className="ml-auto text-l2" /></div>
          <Tap to="chat-voice" className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-fill"><I.Mic size={21} /></Tap>
        </div>
      )}
      {composer && composer !== true && composer}
    </>
  );
}

export const Day = ({ children }: { children: ReactNode }) => <div className="py-1 text-center"><span className="rounded-full bg-fill px-3 py-1 text-[12px] font-semibold text-l2">{children}</span></div>;

/** small state tile used by the state libraries */
export const Tile = ({ icon: Ic, title, sub, tone = "acc", children }: { icon: Icon; title: string; sub?: string; tone?: "acc" | "red" | "gold" | "indigo" | "blue" | "orange"; children?: ReactNode }) => {
  const c = { acc: "bg-accsoft text-acc", red: "bg-red/12 text-red", gold: "bg-gold/15 text-gold", indigo: "bg-indigo/12 text-indigo", blue: "bg-blue/12 text-blue", orange: "bg-orange/15 text-orange" }[tone];
  return (
    <div className="rounded-[20px] bg-card p-3.5 shadow-[0_0_0_1px_var(--sep)]">
      <div className="flex items-center gap-2.5"><div className={cn("flex h-[34px] w-[34px] items-center justify-center rounded-[11px]", c)}><Ic size={18} /></div><div className="min-w-0 flex-1"><div className="truncate text-[14.5px] font-semibold leading-tight">{title}</div>{sub && <div className="text-[12px] leading-tight text-l2">{sub}</div>}</div></div>
      {children}
    </div>
  );
};

export { Alert, Avatar, Back, Btn, Foot, Group, Head, Hero, I, NavBar, Page, Row, Sheet, Skel, Tap, Text };

/** attach list refs (and optional anchor) to a screen built by one of the helpers */
export const R = (s: ScreenDef, ref: string, after?: string, extra?: Partial<ScreenDef>): ScreenDef => ({ ...s, ref, after: after ?? s.after, ...extra });
