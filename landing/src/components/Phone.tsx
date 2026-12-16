import type { ReactNode } from 'react';
import { SCREEN_H, SCREEN_W } from './AppScreens';

const BEZEL = 10;
export const PHONE_W = SCREEN_W + BEZEL * 2;
export const PHONE_H = SCREEN_H + BEZEL * 2;

/**
 * A titanium-style phone. Authored at a fixed size and scaled with a transform
 * so every screen inside stays pixel-perfect on every viewport.
 */
export function Phone({
  children,
  scale = 1,
  variant = 'iphone',
  lightStatus = false,
}: {
  children: ReactNode;
  scale?: number;
  variant?: 'iphone' | 'android';
  lightStatus?: boolean;
}) {
  return (
    <div style={{ width: PHONE_W * scale, height: PHONE_H * scale }}>
      <div
        style={{
          width: PHONE_W,
          height: PHONE_H,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="relative rounded-[46px] bg-gradient-to-b from-[#3a3d3b] via-[#1b1d1c] to-[#2b2e2c] p-[10px] shadow-[0_50px_90px_-25px_rgba(6,40,25,0.55),0_0_0_1.5px_rgba(255,255,255,0.18)_inset,0_0_0_1px_rgba(0,0,0,0.6)]"
      >
        {/* side buttons */}
        <span className="absolute -left-[3px] top-[110px] h-9 w-[3px] rounded-l bg-[#2a2c2b]" />
        <span className="absolute -left-[3px] top-[160px] h-14 w-[3px] rounded-l bg-[#2a2c2b]" />
        <span className="absolute -right-[3px] top-[150px] h-20 w-[3px] rounded-r bg-[#2a2c2b]" />
        <div className="relative h-full w-full overflow-hidden rounded-[37px] bg-black">
          {children}
          {variant === 'iphone' ? (
            <div className="absolute left-1/2 top-2.5 z-30 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-black" />
          ) : (
            <div className="absolute left-1/2 top-3 z-30 h-3 w-3 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
          )}
          {/* status bar */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 z-[35] flex items-center justify-between px-6 pt-[11px] text-[10px] font-semibold ${lightStatus ? 'text-white' : 'text-ink'}`}
          >
            <span>9:41</span>
            <span className="flex items-center gap-1">
              <span className="flex items-end gap-[1.5px]">
                {[4, 6, 8, 10].map((h) => (
                  <i key={h} className={`block w-[2px] rounded-sm ${lightStatus ? 'bg-white' : 'bg-ink'}`} style={{ height: h }} />
                ))}
              </span>
              <span className={`ml-1 block h-[9px] w-[18px] rounded-[3px] border p-[1px] ${lightStatus ? 'border-white/70' : 'border-ink/70'}`}>
                <i className={`block h-full w-[75%] rounded-[1.5px] ${lightStatus ? 'bg-white' : 'bg-ink'}`} />
              </span>
            </span>
          </div>
          {/* glass glare */}
          <div className="pointer-events-none absolute inset-0 z-40 rounded-[37px] bg-gradient-to-tr from-white/0 via-white/[0.07] to-white/0" />
        </div>
      </div>
    </div>
  );
}
