import {BrandCap} from './BrandCap';

/**
 * Cold-start splash: the brand wash, the white tile with our cap mark rising
 * 0.9 → 1 in 280 ms, the name, the line and the independence note. One wash in
 * both themes. Timeout/retry remains owned by App.
 */
export function BootScreen() {
  return (
    <div className="splash-screen" role="status" aria-label="Loading GSU Connect" aria-busy="true">
      <div aria-hidden="true" className="splash-center">
        <div className="splash-tile">
          <BrandCap className="h-[64px] w-[64px]" cap="#00875a" />
        </div>
        <p className="splash-title">GSU Connect</p>
        <p className="splash-sub">Your campus. Your people.</p>
      </div>
      <p className="splash-foot">Independent · Not affiliated with Gombe State University</p>
    </div>
  );
}
