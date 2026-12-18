import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { EASE } from './ui';
import { useHydratedEntrance } from '../lib/hydration';

export function InstallStepContent({ children }: { children: ReactNode }) {
  const controls = useHydratedEntrance({
    from: { height: 0, opacity: 0 },
    to: { height: 'auto', opacity: 1, transition: { duration: 0.4, ease: EASE } },
  });

  return (
    <motion.div initial={false} animate={controls} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
      <div className="pb-1 pl-[46px] pr-2 pt-2 text-[15px] leading-relaxed text-ink-3">{children}</div>
    </motion.div>
  );
}
