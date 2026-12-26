import type { ReactNode } from "react";
import { cn } from "../utils/cn";
import { Back, Btn, I, NavBar, Tap, type Icon } from "../kit";

/* v4 shared pieces: every screen added in the "What is left" round uses these so spacing, radii and type stay identical. */

export const Nav = ({ t, right, back = "", sub }: { t?: ReactNode; right?: ReactNode; back?: string; sub?: string }) => <NavBar left={<Back label={back} />} title={t} sub={sub} right={right} />;

/** the one card look: 22 radius, hairline ring, 16 padding */
export const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("mx-4 rounded-[22px] bg-card p-4 shadow-[0_0_0_1px_var(--sep)]", className)}>{children}</div>
);

export const Cap = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("px-6 pb-1.5 pt-5 text-[13px] font-semibold uppercase tracking-wider text-l2", className)}>{children}</div>;

export const Fine = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("px-6 pt-2 text-[13px] leading-snug text-l2", className)}>{children}</div>;

export const IconTile = ({ icon: Ic, color = "var(--acc)", size = 40 }: { icon: Icon; color?: string; size?: number }) => (
  <div className="flex shrink-0 items-center justify-center rounded-[12px] text-white" style={{ background: color, width: size, height: size }}>
    <Ic size={size * 0.5} strokeWidth={2.2} />
  </div>
);

/** full-bleed story card used by Wrapped */
export const Story = ({ i, n = 5, from, to, children, cta, ctaTo, ctaIcon, next }: { i: number; n?: number; from: string; to: string; children: ReactNode; cta: string; ctaTo?: string; ctaIcon?: Icon; next?: string }) => (
  <>
    <div className="absolute inset-0" style={{ background: `linear-gradient(165deg, ${from}, ${to})` }} />
    <div className="absolute inset-x-4 top-[58px] z-20 flex gap-1">
      {Array.from({ length: n }).map((_, k) => <div key={k} className={cn("h-[3px] flex-1 rounded-full", k <= i ? "bg-white" : "bg-white/35")} />)}
    </div>
    {next && <Tap to={next} className="absolute bottom-[120px] right-0 top-[80px] z-10 w-1/2" />}
    <div className="relative z-10 flex h-full flex-col px-7 pb-[110px] pt-[110px] text-white">{children}</div>
    <div className="absolute inset-x-5 bottom-[34px] z-20"><Btn v="white" icon={ctaIcon} to={ctaTo}>{cta}</Btn></div>
  </>
);

export const BigNum = ({ v, l }: { v: string; l: string }) => (
  <div className="text-center"><div className="text-[40px] font-bold leading-none tracking-[-0.04em]">{v}</div><div className="mt-1 text-[13px] text-white/80">{l}</div></div>
);

export const Price = ({ children }: { children: ReactNode }) => <span className="font-bold tracking-[-0.02em]">₦{children}</span>;

/** a labelled step row used in timelines (review, ride and ticket progress) */
export const Step = ({ done, now, t, s }: { done?: boolean; now?: boolean; t: string; s?: string }) => (
  <div className="flex gap-3">
    <div className="flex flex-col items-center">
      <div className={cn("flex h-[22px] w-[22px] items-center justify-center rounded-full", done ? "bg-acc text-white dark:text-black" : now ? "bg-accsoft text-acc ring-2 ring-acc" : "bg-fill text-l3")}>{done ? <I.Check size={13} strokeWidth={3.4} /> : <div className="h-[7px] w-[7px] rounded-full bg-current" />}</div>
      <div className="my-1 w-[2px] flex-1 bg-sep" />
    </div>
    <div className="pb-4"><div className={cn("text-[16px] font-semibold", !done && !now && "text-l2")}>{t}</div>{s && <div className="text-[13px] text-l2">{s}</div>}</div>
  </div>
);

export const Empty2 = ({ icon: Ic, title, sub, cta, to, tone = "var(--acc)" }: { icon: Icon; title: string; sub: string; cta?: string; to?: string; tone?: string }) => (
  <div className="flex flex-col items-center px-10 pt-24 text-center">
    <div className="flex h-[88px] w-[88px] items-center justify-center rounded-[28px] text-white" style={{ background: tone }}><Ic size={42} strokeWidth={1.8} /></div>
    <div className="mt-5 text-[22px] font-bold tracking-[-0.02em]">{title}</div>
    <div className="mt-1.5 text-[15px] leading-snug text-l2">{sub}</div>
    {cta && <div className="mt-5"><Btn full={false} to={to} size="md">{cta}</Btn></div>}
  </div>
);
