import { useRef, useState, type KeyboardEvent } from 'react';
import { Activity, Check, ChevronLeft, ChevronRight, Compass, Library, MessageCircle } from 'lucide-react';
import { AppScreen, type ScreenKey } from './AppScreens';
import { Phone } from './Phone';
import { Eyebrow, cx } from './ui';
import { useIsomorphicLayoutEffect } from '../lib/hydration';

const STEPS: Array<{
  key: ScreenKey;
  label: string;
  icon: typeof Activity;
  title: string;
  body: string;
  points: string[];
}> = [
  {
    key: 'pulse',
    label: 'Pulse',
    icon: Activity,
    title: 'Official notices go first.',
    body: 'Your feed puts notices from verified sources at the top and shows where each one came from. A Registry notice never looks like somebody’s guess. Gist and Moments sit underneath.',
    points: ['Verified sources get a badge', 'Post a Moment in a few taps', 'Whispers: anonymous gist, moderated'],
  },
  {
    key: 'chats',
    label: 'Chats',
    icon: MessageCircle,
    title: 'Your whole class, one thread.',
    body: 'Rooms for your department and level, study groups, and DMs. “Lab moved” stops getting buried under 400 other messages.',
    points: ['Class and department rooms', 'Voice notes and file sharing', 'Photos shrink before they send'],
  },
  {
    key: 'campus',
    label: 'Campus',
    icon: Library,
    title: 'What you check every morning.',
    body: 'Timetable, calendar and deadline reminders live together. The study library and a GPA calculator on the GSU grading scale are one tap away.',
    points: ['Timetable and deadline reminders', 'Study files you can save offline', 'GPA calculator on the GSU scale'],
  },
  {
    key: 'explore',
    label: 'Explore',
    icon: Compass,
    title: 'Find people on your course.',
    body: 'Search for classmates by department and level. Look for a study partner or a mentor, and say hi in one tap.',
    points: ['Verified profiles', 'Directory by department and level', 'Rides and a marketplace are coming'],
  },
];

export function Showcase() {
  const stripRef = useRef<HTMLDivElement>(null);
  const [phoneScale, setPhoneScale] = useState(0.82);
  const [active, setActive] = useState(0);

  useIsomorphicLayoutEffect(() => {
    const updateScale = () => {
      const width = window.innerWidth;
      setPhoneScale(width >= 1024 ? 0.9 : width >= 640 ? 0.82 : width >= 390 ? 0.72 : 0.66);
    };
    updateScale();
    window.addEventListener('resize', updateScale, { passive: true });
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const goTo = (index: number) => {
    const strip = stripRef.current;
    if (!strip) return;
    const next = Math.max(0, Math.min(STEPS.length - 1, index));
    strip.scrollTo({ left: next * strip.clientWidth, behavior: 'smooth' });
    setActive(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(active + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(active - 1);
    }
  };

  return (
    <section id="showcase" className="relative isolate overflow-hidden bg-night px-4 py-14 text-white sm:px-6 sm:py-16">
      <div className="pointer-events-none absolute right-[-12%] top-1/3 h-[58vh] w-[58vh] -translate-y-1/2 rounded-full bg-gradient-to-br from-brand/25 to-gold/10 blur-[110px]" />
      <div aria-hidden className="pointer-events-none absolute bottom-[-5rem] left-2 select-none font-serif text-[clamp(10rem,28vw,24rem)] font-medium italic leading-none text-white/[0.04]">
        0{active + 1}
      </div>

      <div className="relative mx-auto max-w-6xl">
        <div
          ref={stripRef}
          tabIndex={0}
          aria-label="Four panels showing the GSU Connect app"
          onKeyDown={onKeyDown}
          onScroll={(event) => {
            const strip = event.currentTarget;
            if (strip.clientWidth) setActive(Math.max(0, Math.min(STEPS.length - 1, Math.round(strip.scrollLeft / strip.clientWidth))));
          }}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth rounded-[34px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
          style={{ scrollbarWidth: 'none' }}
        >
          {STEPS.map((step, index) => (
            <article key={step.key} aria-label={`Panel ${index + 1}: ${step.label}`} className="w-full shrink-0 snap-center px-1">
              <div className="relative grid min-h-[600px] grid-cols-1 items-center gap-5 rounded-[34px] border border-white/10 bg-white/[0.025] p-4 sm:p-6 lg:grid-cols-[1fr_auto] lg:gap-12 lg:p-10">
                <div className="relative z-10 min-w-0 lg:max-w-xl">
                  <Eyebrow light n={`0${index + 1} / 04`} className="mb-5">
                    Inside the app
                  </Eyebrow>
                  <div className="mb-2 flex items-center gap-2 text-mint lg:mb-4">
                    <step.icon size={18} />
                    <span className="font-mono text-[13px] font-medium uppercase tracking-[0.14em]">{step.label}</span>
                  </div>
                  <h2 className="font-serif text-[clamp(1.9rem,5.4vw,3.8rem)] font-medium leading-[1.02] tracking-[-0.02em]">
                    {step.title}
                  </h2>
                  <p className="mt-3 max-w-md break-words text-[clamp(0.95rem,1.4vw,1.15rem)] leading-relaxed text-white/65 lg:mt-5">
                    {step.body}
                  </p>
                  <ul className="mt-5 hidden space-y-2.5 lg:block">
                    {step.points.map((point) => (
                      <li key={point} className="flex items-center gap-3 text-[15.5px] text-white/85">
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mint/15 text-mint">
                          <Check size={12} strokeWidth={3} />
                        </span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="relative z-10 flex min-w-0 justify-center lg:justify-end">
                  <Phone scale={phoneScale}>
                    <AppScreen screen={step.key} />
                  </Phone>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <nav aria-label="Showcase panels" className="flex items-center gap-1.5 rounded-full bg-white/[0.06] p-1">
            {STEPS.map((step, index) => (
              <button
                key={step.key}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Go to panel ${index + 1}: ${step.label}`}
                aria-current={index === active ? 'step' : undefined}
                className={cx(
                  'flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold transition-all sm:px-3.5',
                  index === active ? 'bg-white text-ink' : 'text-white/65 hover:bg-white/10 hover:text-white',
                )}
              >
                <step.icon size={14} />
                <span className={cx(index === active ? 'inline' : 'hidden sm:inline')}>{step.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2" aria-label={`Panel ${active + 1} of ${STEPS.length}`}>
            {STEPS.map((step, index) => (
              <button
                key={step.key}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Go to panel ${index + 1}`}
                aria-current={index === active ? 'step' : undefined}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
              >
                <span className={`block rounded-full transition-all ${index === active ? 'h-2.5 w-7 bg-gold' : 'h-2.5 w-2.5 bg-white/35 hover:bg-white/60'}`} />
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-2 lg:flex">
              <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous panel" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-default disabled:opacity-35">
                <ChevronLeft size={19} />
              </button>
              <button type="button" onClick={() => goTo(active + 1)} disabled={active === STEPS.length - 1} aria-label="Next panel" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-default disabled:opacity-35">
                <ChevronRight size={19} />
              </button>
          </div>
        </div>
      </div>
    </section>
  );
}

