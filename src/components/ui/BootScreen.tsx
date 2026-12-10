import {BrandCap} from './BrandCap';

/** Shared initial/auth-chunk placeholder; timeout/retry remains owned by App. */
export function BootScreen() {
  return <div className="app-shell flex min-h-screen items-center justify-center p-6">
    <div role="status" aria-label="Loading GSU Connect" aria-busy="true" className="flex flex-col items-center gap-4 text-center">
      <div aria-hidden="true" className="grid h-20 w-20 place-items-center rounded-[26px] bg-brand-fill text-on-brand shadow-sm">
        <BrandCap className="h-12 w-12" />
      </div>
      <p className="text-[16px] font-semibold text-ink">Loading GSU Connect...</p>
    </div>
  </div>;
}
