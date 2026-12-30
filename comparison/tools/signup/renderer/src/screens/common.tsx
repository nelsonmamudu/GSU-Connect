import { useContext, type ReactNode } from "react";
import { TabCtx } from "../kit";
import { cn } from "../utils/cn";

export const Head = ({ t, s, className }: { t: ReactNode; s?: ReactNode; className?: string }) => (
  <div className={cn("px-6 pt-2", className)}>
    <div className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em]">{t}</div>
    {s && <div className="mt-2 text-[16px] leading-snug text-l2">{s}</div>}
  </div>
);

export const Foot = ({ children, className }: { children: ReactNode; className?: string }) => {
  const tab = useContext(TabCtx);
  return <div className={cn("absolute inset-x-5 z-10 space-y-2.5", tab ? "bottom-[110px]" : "bottom-[34px]", className)}>{children}</div>;
};

export const Scroll = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("h-full overflow-hidden", className)}>{children}</div>;
