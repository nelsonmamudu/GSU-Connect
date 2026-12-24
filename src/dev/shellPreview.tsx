/**
 * A development-only preview of the shell pieces, so the tab bar and Home's tab
 * row can be screenshotted at 414 × 868 and set beside the design without
 * faking a session. Not part of the app: `shell-preview.html` is never linked.
 */
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { TabBar } from '../components/shell/TabBar';
import type { PrimaryTab } from '../lib/tabNavigation';

const HOME_TABS = ['For you', 'Connections', 'Campus'] as const;

const Preview: React.FC = () => {
  const [tab, setTab] = useState<PrimaryTab>('pulse');
  const [home, setHome] = useState<(typeof HOME_TABS)[number]>('For you');
  return (
    <div className="mx-auto min-h-[868px] w-[414px] bg-bg pb-32">
      <header className="flex items-center justify-between px-4 pt-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-fill text-[13px] font-bold text-ink">AB</span>
        <span className="flex items-center gap-1.5 text-[17px] font-bold tracking-[-0.01em] text-ink">
          <span className="grid h-6 w-6 place-items-center rounded-[8px] bg-brand-fill text-on-brand text-[11px] font-black">G</span>
          GSU Connect
        </span>
        <span className="flex items-center gap-3 text-ink">
          <span className="h-5 w-5 rounded-full border-2 border-current" aria-hidden="true" />
          <span className="h-5 w-5 rounded-[6px] border-2 border-current" aria-hidden="true" />
        </span>
      </header>
      <div role="tablist" aria-label="Home sections" className="mt-2 flex gap-6 border-b border-line px-4">
        {HOME_TABS.map((label) => {
          const active = home === label;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setHome(label)}
              className={`relative -mb-px min-h-[44px] pb-2 pt-1 text-[15px] ${active ? 'font-semibold text-ink' : 'font-medium text-ink-2'}`}
            >
              {label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-0 mx-auto h-[2.5px] rounded-full bg-brand ${active ? 'opacity-100' : 'opacity-0'}`}
              />
            </button>
          );
        })}
      </div>
      <div className="space-y-3 px-4 pt-4">
        <div className="h-[132px] rounded-[22px] p-4 text-white" style={{ background: "linear-gradient(150deg,#00875a,#00402c)" }}>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] opacity-80">Today · Thu 18 Dec</p>
          <p className="mt-3 text-[19px] font-bold leading-snug">CSC 301 · Operating Systems</p>
          <p className="mt-1 text-[13px] opacity-85">Starts in 40 min · LT2 · Dr. Abdullahi</p>
        </div>
        <div className="rounded-[22px] bg-surface p-4">
          <p className="text-[13px] font-semibold text-ink">Amina Bello</p>
          <p className="text-[12px] text-ink-3">Mass Communication · 300L · 38m</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink">Convocation rehearsal was chaotic but I am proud of this class.</p>
        </div>
        <div className="rounded-[22px] p-4 text-white" style={{ background: "#271e6b" }}>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#a9a4e8]">Anonymous · Hot</p>
          <p className="mt-2 text-[17px] font-semibold leading-snug">Whoever keeps playing Burna Boy at the library 3rd floor, we love you.</p>
        </div>
      </div>
      <TabBar activeTab={tab} onSelect={setTab} onCreate={() => undefined} unreadChats={3} />
    </div>
  );
};

createRoot(document.getElementById('shell-preview')!).render(<Preview />);
