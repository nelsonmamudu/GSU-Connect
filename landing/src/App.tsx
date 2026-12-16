import { useCallback, useEffect, useState } from 'react';
import { ConnectCardSection } from './components/ConnectCard';
import { Community, FAQ, FinalCTA, Footer, Founder, ImageGuide, StickyCTA, Trust } from './components/Bottom';
import { Features } from './components/Features';
import { Hero } from './components/Hero';
import { Install } from './components/Install';
import { Nav } from './components/Nav';
import { Problem } from './components/Problem';
import { Marquee, Showcase } from './components/Showcase';
import { detectPlatform, scrollToId, useApkInfo, type Platform } from './lib/hooks';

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

  const onGetIt = useCallback((p: Platform) => {
    setPlatform(p);
    // let the tab content swap before scrolling so the section lands in the right place
    requestAnimationFrame(() => scrollToId('install'));
  }, []);

  return (
    <div className="min-h-screen bg-paper font-sans text-ink">
      <Nav platform={platform} onGetIt={onGetIt} />
      <main>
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
      <Footer />
      <StickyCTA platform={platform} apk={apk} onGetIt={onGetIt} />
      <ImageGuide />
    </div>
  );
}
