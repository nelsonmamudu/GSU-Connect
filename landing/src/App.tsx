import { useCallback, useEffect, useState } from 'react';
import { ConnectCardSection } from './components/ConnectCard';
import { Community, FAQ, FinalCTA, Footer, Founder, ImageGuide, StickyCTA, Trust } from './components/Bottom';
import { Features } from './components/Features';
import { Hero } from './components/Hero';
import { Install } from './components/Install';
import { Nav } from './components/Nav';
import { Problem } from './components/Problem';
import { Marquee, Showcase } from './components/Showcase';
import { detectPlatform, isStandalone, scrollToId, useApkInfo, type Platform } from './lib/hooks';

export default function App() {
  // `detected` is the real device; `platform` is what the visitor has chosen to look at.
  const [detected, setDetected] = useState<Platform>('desktop');
  const [platform, setPlatform] = useState<Platform>('desktop');
  const apk = useApkInfo();

  useEffect(() => {
    const p = detectPlatform();
    setDetected(p);
    setPlatform(p);
  }, []);

  // An installed iPhone Home Screen app sends the same iPhone Safari UA as
  // Safari. Mark standalone mode with a cookie, then reload so the routing
  // proxy lets it through to the app instead of showing the install page.
  useEffect(() => {
    if (!isStandalone()) return;
    try {
      document.cookie = 'gsu_pwa=1; path=/; max-age=31536000; SameSite=Lax';
    } catch {
      /* ignore */
    }
    if (location.pathname === '/' || location.pathname === '/download') location.replace('/');
  }, []);

  const onGetIt = useCallback((p: Platform) => {
    setPlatform(p);
    // let the tab content swap before scrolling so the section lands in the right place
    requestAnimationFrame(() => scrollToId('install'));
  }, []);

  return (
    <div className="min-h-screen bg-paper font-sans text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-3 focus:text-[15px] focus:font-semibold focus:text-ink focus:shadow-lg"
      >
        Skip to content
      </a>
      <Nav platform={platform} onGetIt={onGetIt} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero platform={platform} setPlatform={setPlatform} apk={apk} onGetIt={onGetIt} />
        <Marquee />
        <Problem />
        <Showcase />
        <ConnectCardSection />
        <Features />
        <Community />
        <Install platform={platform} setPlatform={setPlatform} detected={detected} apk={apk} />
        <Founder />
        <Trust />
        <FAQ />
        <FinalCTA platform={platform} setPlatform={setPlatform} apk={apk} onGetIt={onGetIt} />
      </main>
      <Footer platform={platform} />
      <StickyCTA platform={platform} apk={apk} onGetIt={onGetIt} />
      <ImageGuide />
    </div>
  );
}
