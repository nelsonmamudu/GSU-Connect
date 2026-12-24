/**
 * A development-only preview of the shell pieces, so the tab bar and Home's tab
 * row can be screenshotted at 414 × 868 and set beside the design without
 * faking a session. Not part of the app: `shell-preview.html` is never linked.
 */
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { TabBar } from '../components/shell/TabBar';
import { BrandMark } from '../components/system/BrandMark';
import type { PrimaryTab } from '../lib/tabNavigation';

const HOME_TABS = ['For You', 'Connections', 'Campus'] as const;

const Preview: React.FC = () => {
  const [tab, setTab] = useState<PrimaryTab>('pulse');
  const [home, setHome] = useState<(typeof HOME_TABS)[number]>('For You');
  return (
    <div className="mx-auto min-h-[868px] w-[414px] bg-bg pb-32">
      {/* Mirrors `ScreenHeader variant="brand"`: 48px bar, 32px avatar, mark +
          wordmark centred by justify-between, two 34px fill chips. */}
      <header className="flex h-12 items-center justify-between bg-bar px-4">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-fill text-[12px] font-bold text-on-brand">AB</span>
        <span className="flex items-center gap-1.5 text-[19px] font-bold tracking-[-0.03em] text-ink">
          <BrandMark size={22} />
          GSU Connect
        </span>
        <span className="flex items-center gap-2 text-ink">
          <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-fill">
            <span className="h-4 w-4 rounded-full border-2 border-current" aria-hidden="true" />
          </span>
          <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-fill">
            <span className="h-4 w-4 rounded-[5px] border-2 border-current" aria-hidden="true" />
          </span>
        </span>
      </header>
      <div role="tablist" aria-label="Home sections" className="flex border-b border-line bg-bar px-4">
        {HOME_TABS.map((label) => {
          const active = home === label;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setHome(label)}
              className={`relative flex-1 pb-2.5 pt-1.5 text-center text-[15px] font-semibold ${active ? 'text-ink' : 'text-ink-2'}`}
            >
              {label}
              {active && <span aria-hidden="true" className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-brand" />}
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
