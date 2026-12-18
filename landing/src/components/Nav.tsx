import { useEffect, useState, type ReactNode } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { Download, Globe, Apple, Monitor, Menu, X } from 'lucide-react';
import { SITE } from '../lib/config';
import { usePhoneDevice, type Platform } from '../lib/hooks';
import { AppIcon, cx } from './ui';

const LINKS = [
  { id: 'showcase', label: 'The app' },
  { id: 'card', label: 'Connect card' },
  { id: 'features', label: 'A Tuesday' },
  { id: 'install', label: 'Install' },
  { id: 'faq', label: 'FAQ' },
];

/** Real anchor links: shareable, openable in a new tab, and smooth on click. */
function HashLink({
  id,
  className,
  children,
  onNavigate,
}: {
  id: string;
  className?: string;
  children: ReactNode;
  onNavigate?: () => void;
}) {
  return (
    <a
      href={`#${id}`}
      onClick={(e) => {
        e.preventDefault();
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', `#${id}`);
        onNavigate?.();
      }}
      className={className}
    >
      {children}
    </a>
  );
}

export function Nav({ platform, onGetIt }: { platform: Platform; onGetIt: (p: Platform) => void }) {
  const phone = usePhoneDevice();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  // Deep links such as /download#faq open at the right section on first load.
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      requestAnimationFrame(() => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
    };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);

  return (
    <>
      <motion.div
        aria-hidden
        style={{ scaleX: progress }}
        className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-brand via-gold to-gold"
      />
      <motion.header
        initial={false}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.2, 0.9, 0.25, 1] }}
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-5"
      >
        <nav
          className={cx(
            'relative flex w-full max-w-6xl items-center justify-between rounded-full py-2 pl-3 pr-2 transition-all duration-500',
            scrolled ? 'glass' : 'bg-transparent',
          )}
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
              history.replaceState(null, '', location.pathname + location.search);
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 max-[380px]:gap-1.5"
          >
            <AppIcon size={34} />
            <span className="text-[17px] font-bold tracking-tight max-[380px]:text-[14px]">
              GSU<span className="text-brand">connect</span>
            </span>
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.id}>
                <HashLink
                  id={l.id}
                  className="inline-flex min-h-[44px] items-center rounded-full px-4 text-[14px] font-medium text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
                >
                  {l.label}
                </HashLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            {platform === 'desktop' && !phone && (
              <a
                href={SITE.webAppUrl}
                className="hidden min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-ink-2 transition-colors hover:bg-ink/[0.06] sm:inline-flex"
              >
                <Globe size={15} /> Web app
              </a>
            )}
            {platform === 'android' ? (
              <a
                href={SITE.apkUrl}
                download
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#096b45] max-[380px]:gap-1 max-[380px]:px-2.5 max-[380px]:text-[12px]"
              >
                <Download size={15} /> Get the app
              </a>
            ) : (
              <button
                onClick={() => onGetIt(platform)}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#096b45] max-[380px]:gap-1 max-[380px]:px-2.5 max-[380px]:text-[12px]"
              >
                {platform === 'ios' ? <Apple size={15} /> : <Monitor size={15} />}
                {platform === 'ios' ? 'Add to iPhone' : 'Get the app'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'Close section menu' : 'Open section menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-section-menu"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-ink/[0.06] lg:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {menuOpen && (
            <div
              id="mobile-section-menu"
              className="glass absolute inset-x-2 top-[calc(100%+0.5rem)] rounded-[24px] p-3 lg:hidden"
            >
              <ul className="grid gap-1">
                {LINKS.map((l) => (
                  <li key={l.id}>
                    <HashLink
                      id={l.id}
                      onNavigate={() => setMenuOpen(false)}
                      className="flex min-h-[48px] items-center rounded-2xl px-4 text-[15px] font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05]"
                    >
                      {l.label}
                    </HashLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>
      </motion.header>
    </>
  );
}
