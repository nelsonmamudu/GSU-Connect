import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { Download, Globe, Apple, Monitor } from 'lucide-react';
import { SITE } from '../lib/config';
import { markWebChoice, scrollToId, type Platform } from '../lib/hooks';
import { AppIcon, cx } from './ui';

const LINKS = [
  { id: 'problem', label: 'Why' },
  { id: 'showcase', label: 'The app' },
  { id: 'card', label: 'Connect card' },
  { id: 'features', label: 'A Tuesday' },
  { id: 'install', label: 'Install' },
  { id: 'faq', label: 'FAQ' },
];

export function Nav({ platform, onGetIt }: { platform: Platform; onGetIt: (p: Platform) => void }) {
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <>
      <motion.div
        aria-hidden
        style={{ scaleX: progress }}
        className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-brand via-gold to-gold"
      />
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.2, 0.9, 0.25, 1] }}
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-5"
      >
        <nav
          className={cx(
            'flex w-full max-w-6xl items-center justify-between rounded-full py-2 pl-3 pr-2 transition-all duration-500',
            scrolled ? 'glass' : 'bg-transparent',
          )}
        >
          <a
            href="#top"
            onClick={(e) => (e.preventDefault(), window.scrollTo({ top: 0, behavior: 'smooth' }))}
            className="flex items-center gap-2.5"
          >
            <AppIcon size={34} />
            <span className="text-[17px] font-bold tracking-tight">
              GSU<span className="text-brand">connect</span>
            </span>
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.id}>
                <button
                  onClick={() => scrollToId(l.id)}
                  className="rounded-full px-4 py-2 text-[14px] font-medium text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <a
              href={SITE.webAppUrl}
              onClick={markWebChoice}
              className="hidden items-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-semibold text-ink-2 transition-colors hover:bg-ink/[0.06] sm:inline-flex"
            >
              <Globe size={15} /> Web app
            </a>
            {platform === 'android' ? (
              <a
                href={SITE.apkUrl}
                download
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#096b45]"
              >
                <Download size={15} /> Get the app
              </a>
            ) : (
              <button
                onClick={() => onGetIt(platform)}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#096b45]"
              >
                {platform === 'ios' ? <Apple size={15} /> : <Monitor size={15} />}
                {platform === 'ios' ? 'Add to iPhone' : 'Get the app'}
              </button>
            )}
          </div>
        </nav>
      </motion.header>
    </>
  );
}
