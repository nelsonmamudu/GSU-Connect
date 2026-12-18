import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { LandingHydrationContext, useIsomorphicLayoutEffect } from './lib/hydration';
import { ConnectCardSection } from './components/ConnectCard';
import { Community, FAQ, FinalCTA, Footer, Founder, ImageGuide, StickyCTA, Trust } from './components/Bottom';
import { Features } from './components/Features';
import { Hero } from './components/Hero';
import { Install } from './components/Install';
import { Nav } from './components/Nav';
import { Marquee } from './components/Marquee';
import { Showcase } from './components/Showcase';
import { detectPlatform, isPhoneDevice, isStandalone, scrollToId, useApkInfo, type Platform } from './lib/hooks';
import { browserStorage, shouldOpenApp } from './lib/session';

export default function App() {
  // `detected` is the real device; `platform` is what the visitor has chosen to look at.
  const [detected, setDetected] = useState<Platform>('desktop');
  const [platform, setPlatform] = useState<Platform>('desktop');
  const [hydrated, setHydrated] = useState(false);
  const apk = useApkInfo();

  useIsomorphicLayoutEffect(() => {
    document.documentElement.dataset.landingHydrated = 'true';
    setHydrated(true);
    return () => { delete document.documentElement.dataset.landingHydrated; };
  }, []);

  useEffect(() => {
    const p = detectPlatform();
    setDetected(p);
    setPlatform(p);
  }, []);

  // An installed iPhone Home Screen app that was added at "/" lands here first
  // (the proxy rewrites "/" for every iPhone). Send it to the app's own start
  // URL, which the proxy lets through.
  useEffect(() => {
    if (!isStandalone() || detectPlatform() !== 'ios') return;
    if (location.pathname === '/' || location.pathname === '/download') location.replace('/?app=pwa');
  }, []);

  // A desktop visitor who is already signed in skips the front door: open the
  // web app straight away. Phones keep this page (their install routes), the
  // installed iPhone app never runs this branch, and only gsuconnect.com and
  // previews may bounce into the app.
  useEffect(() => {
    if (
      shouldOpenApp({
        hostname: location.hostname,
        phone: isPhoneDevice(),
        installedIphone: isStandalone() && detectPlatform() === 'ios',
        storage: browserStorage(),
      })
    ) {
      location.replace('/?app=web');
    }
  }, []);

  const onGetIt = useCallback((p: Platform) => {
    setPlatform(p);
    // let the tab content swap before scrolling so the section lands in the right place
    requestAnimationFrame(() => scrollToId('install'));
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <LandingHydrationContext.Provider value={hydrated}>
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
      </LandingHydrationContext.Provider>
    </MotionConfig>
  );
}
