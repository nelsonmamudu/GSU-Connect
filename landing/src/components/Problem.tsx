import { useRef, useState, type KeyboardEvent } from 'react';
import { BadgeCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMediaQuery } from '../lib/hooks';
import { HandNote } from './ui';

const CHAT_MESSAGES = [
  { room: 'CSC 300 Main', text: 'who has the new timetable?' },
  { room: 'CSC 300 Gist', text: 'Admins please remove this person' },
  { room: 'Hostel B', text: 'Sent in the wrong group, sorry' },
  { room: 'Registration Help', text: 'Portal is down again' },
  { room: 'CSC 300 Gist', text: 'Who is taking attendance?' },
];

function ChatPanel() {
  return (
    <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[30px] border border-white/15 bg-[#111a15] p-3 shadow-[0_30px_80px_-28px_rgba(0,0,0,0.8)] sm:p-4">
      <div className="mb-3 flex items-center gap-3 rounded-2xl bg-white/[0.06] px-3 py-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-white">‹</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">Campus chats</p>
          <p className="text-[10px] text-white/45">Messages arrive from everywhere</p>
        </div>
        <span className="text-white/45">•••</span>
      </div>
      <div className="space-y-2">
        {CHAT_MESSAGES.map((message) => (
          <div key={message.room + message.text} className="max-w-[94%] rounded-2xl rounded-bl-md bg-white/[0.08] px-3 py-2 ring-1 ring-white/10">
            <p className="font-mono text-[9px] uppercase tracking-wide text-mint/80">{message.room}</p>
            <p className="mt-0.5 break-words text-[13px] leading-snug text-white">{message.text}</p>
          </div>
        ))}
        <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-gold px-3 py-2 text-ink shadow-[0_12px_24px_-14px_rgba(246,185,26,0.8)]">
          <p className="font-mono text-[9px] uppercase tracking-wide text-gold-ink">CSC 300 Main</p>
          <p className="mt-0.5 break-words text-[13px] font-semibold leading-snug">Lab has been moved</p>
        </div>
      </div>
      <div className="mt-3 rounded-full bg-white/[0.06] px-4 py-2 text-[11px] text-white/35">Message…</div>
    </div>
  );
}

function NoticePanel() {
  return (
    <div className="mx-auto w-full max-w-[390px] rounded-[30px] bg-white p-5 text-ink shadow-[0_30px_80px_-28px_rgba(0,0,0,0.8)] ring-1 ring-white/20 sm:p-7">
      <div className="flex items-center gap-3 border-b border-black/10 pb-4">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand text-white">R</div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-semibold">Registry <BadgeCheck size={16} className="shrink-0 text-sky" /></p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-3">Verified source · 9:40 AM</p>
        </div>
        <span className="ml-auto shrink-0 rounded-full bg-gold-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-gold-ink">Notice</span>
      </div>
      <h3 className="mt-5 font-serif text-[clamp(1.55rem,4vw,2rem)] font-medium leading-tight">CSC 300 lab has moved to Thursday.</h3>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-3">10:00 AM, Computer Lab 2.</p>
      <div className="mt-6 rounded-2xl bg-brand-soft p-4">
        <p className="font-mono text-[10px] uppercase tracking-wider text-brand">Posted by</p>
        <p className="mt-1 font-semibold">Dr. Grace B. Yakubu</p>
        <p className="mt-1 text-[12px] text-ink-3">University Registry · verified staff member</p>
      </div>
      <p className="mt-4 border-t border-black/[0.07] pt-3 text-[11px] text-ink-3">Official notice · Source name shown</p>
    </div>
  );
}

export function Problem() {
  const stripRef = useRef<HTMLDivElement>(null);
  const desktopPointer = useMediaQuery('(hover: hover) and (pointer: fine)');
  const [active, setActive] = useState(0);
  const goTo = (index: number) => {
    const strip = stripRef.current;
    if (!strip) return;
    const next = Math.max(0, Math.min(1, index));
    strip.scrollTo({ left: next * strip.clientWidth, behavior: 'smooth' });
    setActive(next);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); goTo(active + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); goTo(active - 1); }
  };

  return (
    <section id="problem" className="relative overflow-hidden bg-night px-4 py-14 text-white sm:px-6 sm:py-16">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[55vh] w-[55vh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/20 blur-[110px]" />
      <div className="relative mx-auto max-w-5xl">
        <div className="mb-7 text-center">
          <HandNote tone="light" rotate={-2} className="mb-2">Tuesday, 9:40 AM</HandNote>
          <h2 className="mx-auto max-w-3xl font-serif text-[clamp(1.9rem,5vw,3.6rem)] font-medium leading-[1.03] tracking-[-0.025em]">
            Somebody said the lab moved. <span className="italic text-white/55">Somewhere in there.</span>
          </h2>
        </div>

        <div
          ref={stripRef}
          tabIndex={0}
          aria-label="Two panels showing how the lab notice got lost and then verified"
          onKeyDown={onKeyDown}
          onScroll={(event) => {
            const strip = event.currentTarget;
            const panelWidth = strip.clientWidth;
            if (panelWidth) setActive(Math.round(strip.scrollLeft / panelWidth));
          }}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth rounded-[34px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
          style={{ scrollbarWidth: 'none' }}
        >
          <article className="w-full shrink-0 snap-center px-1 pb-2" aria-label="Panel 1: group chat messages">
            <div className="mx-auto max-w-[640px] rounded-[34px] border border-white/10 bg-white/[0.035] p-3 sm:p-5">
              <ChatPanel />
            </div>
          </article>
          <article className="w-full shrink-0 snap-center px-1 pb-2" aria-label="Panel 2: verified Registry notice">
            <div className="mx-auto max-w-[640px] rounded-[34px] border border-white/10 bg-white/[0.035] p-3 sm:p-5">
              <div className="mb-4 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mint">Same message, one place</p>
                <h3 className="mt-1 font-serif text-[clamp(1.45rem,4vw,2.1rem)] font-medium leading-tight">
                  Oh. It was a notice, <span className="italic text-gold">with a name on it.</span>
                </h3>
              </div>
              <NoticePanel />
            </div>
          </article>
        </div>

        <div className="mt-4 flex items-center justify-center gap-5">
          {desktopPointer && (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous panel" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-default disabled:opacity-35">
                <ChevronLeft size={19} />
              </button>
              <button type="button" onClick={() => goTo(active + 1)} disabled={active === 1} aria-label="Next panel" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-default disabled:opacity-35">
                <ChevronRight size={19} />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2" aria-label={`Panel ${active + 1} of 2`}>
            {[0, 1].map((index) => (
              <button key={index} type="button" onClick={() => goTo(index)} aria-label={`Go to panel ${index + 1}`} aria-current={active === index ? 'step' : undefined} className={`h-2.5 rounded-full transition-all ${active === index ? 'w-7 bg-gold' : 'w-2.5 bg-white/35 hover:bg-white/60'}`} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
