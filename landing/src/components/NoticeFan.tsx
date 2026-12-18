import { useRef } from 'react';
import { BadgeCheck } from 'lucide-react';
import { motion, useInView } from 'motion/react';
import { EASE, cx } from './ui';
import { useHydratedEntrance } from '../lib/hydration';

const NOTICES = [
  { title: 'Second-semester exam timetable is now available', source: 'Registry', tone: 'bg-gold-soft', rotation: -2.5, verified: true },
  { title: 'Final-year project defence schedule', source: 'Dept. of Computer Science', tone: 'bg-brand-soft', rotation: 1.5, verified: true },
  { title: 'Heard the test might be moved?', source: 'Someone on Whispers', tone: 'bg-paper', rotation: -0.5, verified: false },
];

function NoticeCard({ notice, index, active }: { notice: (typeof NOTICES)[number]; index: number; active: boolean }) {
  const controls = useHydratedEntrance({
    from: { opacity: 0, y: -20, rotate: 0 },
    to: {
      opacity: 1,
      y: index * 58,
      rotate: notice.rotation,
      transition: { delay: 0.3 + index * 0.18, duration: 0.8, ease: EASE },
    },
    active,
  });

  return (
    <motion.div
      initial={false}
      animate={controls}
      className={cx(
        'absolute inset-x-5 top-5 rounded-[18px] p-4 shadow-[0_14px_30px_-14px_rgba(11,61,46,0.35)] ring-1 ring-black/[0.08]',
        notice.tone,
      )}
      style={{ zIndex: index }}
    >
      <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-ink-2">
        {notice.source}
        {notice.verified ? (
          <BadgeCheck size={14} className="text-sky" />
        ) : (
          <span className="rounded bg-ink/10 px-1.5 py-px text-[9.5px] normal-case tracking-normal">no badge</span>
        )}
      </div>
      <div className="mt-1 font-serif text-[19px] font-medium leading-tight">{notice.title}</div>
    </motion.div>
  );
}

export function NoticeFan() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });

  return (
    <div ref={ref} className="relative h-[250px] rounded-[24px] bg-white p-5 ring-1 ring-black/[0.07] shadow-[0_30px_60px_-34px_rgba(11,61,46,0.4)]">
      {NOTICES.map((notice, index) => (
        <NoticeCard key={notice.title} notice={notice} index={index} active={inView} />
      ))}
    </div>
  );
}
