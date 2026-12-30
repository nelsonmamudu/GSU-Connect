import type { ReactNode } from "react";
import type { ScreenDef } from "../types";
import { cn } from "../utils/cn";
import { Back, Btn, Field, Group, Hero, I, NavBar, Page, Row, Sheet, Text, type Icon } from "../kit";
import { HomeHeader } from "../blocks";
import { Foot, Head } from "./common";

type Meta = { id: string; flow: string; title: string; desc: string; notes?: string[]; state?: string; dark?: boolean; after?: string; platform?: "android" };
const meta = (o: Meta) => ({ id: o.id, flow: o.flow, title: o.title, desc: o.desc, notes: o.notes, state: o.state, dark: o.dark, after: o.after, platform: o.platform });

export const Feed2 = ({ tab = 0, children }: { tab?: number; children?: ReactNode }) => (
  <div className="flex h-full flex-col">
    <HomeHeader tab={tab} />
    <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
  </div>
);

export const Sec = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("px-5 pb-1.5 pt-4 text-[13px] font-bold uppercase tracking-wider text-l2", className)}>{children}</div>
);

export const Stat2 = ({ v, l, c = "text-label" }: { v: string; l: string; c?: string }) => (
  <div className="flex-1 rounded-[20px] bg-fill p-3.5">
    <div className="text-[12px] text-l2">{l}</div>
    <div className={cn("mt-0.5 text-[26px] font-bold leading-tight tracking-[-0.03em]", c)}>{v}</div>
  </div>
);

export type FieldDef = { label?: string; value?: string; placeholder?: string; icon?: Icon; hint?: string; error?: string; focus?: boolean; right?: ReactNode; secure?: boolean };
export type RowDef = { icon?: Icon; color?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; to?: string; chev?: boolean; danger?: boolean; avatar?: ReactNode };
export type GroupDef = { header?: string; footer?: string; rows: RowDef[] };

/** Form page: nav + heading + fields + extra + footer buttons */
export function formScreen(
  o: Meta & {
    navTitle?: string;
    backLabel?: string;
    head?: string;
    sub?: string;
    fields?: FieldDef[];
    before?: ReactNode;
    extra?: ReactNode;
    cta?: string;
    to?: string;
    secondary?: { t: string; to?: string; v?: "gray" | "plain" | "danger" | "tint" };
    tab?: "home" | "explore" | "chats" | "campus" | "create";
    right?: ReactNode;
  },
): ScreenDef {
  return {
    ...meta(o),
    render: () => (
      <Page tab={o.tab} dark={o.dark}>
        <NavBar left={<Back label={o.backLabel ?? ""} />} title={o.navTitle} right={o.right} />
        {o.head && <Head t={o.head} s={o.sub} />}
        {o.before}
        {o.fields && (
          <div className={cn("space-y-4 px-5", o.head ? "mt-5" : "mt-3")}>
            {o.fields.map((f, i) => (
              <Field key={i} {...f} />
            ))}
          </div>
        )}
        {o.extra}
        {o.cta && (
          <Foot>
            <Btn to={o.to}>{o.cta}</Btn>
            {o.secondary && <Btn v={o.secondary.v ?? "plain"} to={o.secondary.to}>{o.secondary.t}</Btn>}
          </Foot>
        )}
      </Page>
    ),
  };
}

/** Grouped list page */
export function listScreen(
  o: Meta & {
    navTitle?: string;
    backLabel?: string;
    large?: string;
    top?: ReactNode;
    groups: GroupDef[];
    bottom?: ReactNode;
    cta?: string;
    to?: string;
    secondary?: { t: string; to?: string; v?: "gray" | "plain" | "danger" | "tint" };
    tab?: "home" | "explore" | "chats" | "campus" | "create";
    right?: ReactNode;
  },
): ScreenDef {
  return {
    ...meta(o),
    render: () => (
      <Page tab={o.tab} dark={o.dark}>
        <NavBar left={<Back label={o.backLabel ?? ""} />} title={o.navTitle} right={o.right} />
        {o.large && <Head t={o.large} />}
        {o.top}
        {o.groups.map((g, gi) => (
          <Group key={gi} header={g.header} footer={g.footer}>
            {g.rows.map((r, i) => (
              <Row key={i} {...r} />
            ))}
          </Group>
        ))}
        {o.bottom}
        {o.cta && (
          <Foot>
            <Btn to={o.to}>{o.cta}</Btn>
            {o.secondary && <Btn v={o.secondary.v ?? "plain"} to={o.secondary.to}>{o.secondary.t}</Btn>}
          </Foot>
        )}
      </Page>
    ),
  };
}

/** Result / confirmation page */
export function resultScreen(
  o: Meta & {
    icon: Icon;
    tone?: "acc" | "gold" | "red" | "indigo" | "blue" | "orange";
    head: string;
    sub?: string;
    body?: ReactNode;
    primary: { t: string; to?: string };
    secondary?: { t: string; to?: string; v?: "gray" | "plain" | "danger" | "tint" };
  },
): ScreenDef {
  return {
    ...meta(o),
    render: () => (
      <Page dark={o.dark}>
        <div className="mt-16">
          <Hero icon={o.icon} tone={o.tone ?? "acc"} title={o.head} sub={o.sub} />
        </div>
        {o.body}
        <Foot>
          <Btn to={o.primary.to}>{o.primary.t}</Btn>
          {o.secondary && <Btn v={o.secondary.v ?? "plain"} to={o.secondary.to}>{o.secondary.t}</Btn>}
        </Foot>
      </Page>
    ),
  };
}

/** Bottom sheet over a dimmed background screen */
export function sheetScreen(o: Meta & { bg?: ReactNode; bgTab?: "home" | "explore" | "chats" | "campus" | "create"; h?: number; sheetTitle?: string; close?: boolean; content: ReactNode; dim?: number }): ScreenDef {
  return {
    ...meta({ ...o, state: o.state ?? "Sheet" }),
    render: () => (
      <Page tab={o.bgTab} dark={o.dark} overlay={<Sheet h={o.h ?? 520} title={o.sheetTitle} close={o.close} dim={o.dim}>{o.content}</Sheet>}>
        {o.bg ?? <div />}
      </Page>
    ),
  };
}

export const Chk = ({ on = true }: { on?: boolean }) => (
  <div className={cn("flex h-[24px] w-[24px] items-center justify-center rounded-full", on ? "bg-acc text-white dark:text-black" : "ring-2 ring-inset ring-l3")}>{on && <I.Check size={15} strokeWidth={3.4} />}</div>
);

export { Text };
