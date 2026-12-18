import { motion } from 'motion/react';
import { Apple, ArrowRight, Download, Globe, LogIn, Monitor, MonitorDown, QrCode, Smartphone } from 'lucide-react';
import { SITE } from '../lib/config';
import { isPhoneDevice, useInstallPrompt, type ApkInfo, type Platform } from '../lib/hooks';
import { Magnetic, btnGhost, btnGhostDark, btnPrimary, cx } from './ui';

const OPTIONS: Array<{ k: Platform; label: string; icon: typeof Apple }> = [
  { k: 'android', label: 'Android', icon: Smartphone },
  { k: 'ios', label: 'iPhone', icon: Apple },
  { k: 'desktop', label: 'Computer', icon: Monitor },
];

/** Sliding segmented control so anyone can pick their device manually. */
export function PlatformSwitch({
  value,
  onChange,
  dark,
  id,
}: {
  value: Platform;
  onChange: (p: Platform) => void;
  dark?: boolean;
  id: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Choose your device"
      className={cx('relative inline-flex rounded-full p-1', dark ? 'bg-white/10 ring-1 ring-white/15' : 'bg-ink/[0.06]')}
    >
      {OPTIONS.map(({ k, label, icon: Icon }) => {
        const active = value === k;
        return (
          <button
            key={k}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(k)}
            className={cx(
              'relative z-10 flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors sm:px-5',
              active ? 'text-ink' : dark ? 'text-white/70 hover:text-white' : 'text-ink-3 hover:text-ink',
            )}
          >
            {active && (
              <motion.span
                layoutId={`pill-${id}`}
                className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <Icon size={15} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** The one button pair that adapts to the visitor's device. */
export function SmartCTA({
  platform,
  apk,
  onGetIt,
  dark,
  center,
}: {
  platform: Platform;
  apk: ApkInfo;
  onGetIt: (p: Platform) => void;
  dark?: boolean;
  center?: boolean;
}) {
  const ghost = dark ? btnGhostDark : btnGhost;
  const { canInstall, install } = useInstallPrompt();
  const webLink = (label: string, primary = false) => (
    <a href={SITE.webAppUrl} className={primary ? btnPrimary : ghost}>
      <Globe size={19} /> {label}
    </a>
  );

  return (
    <div className={cx('flex flex-col gap-3 sm:flex-row', center && 'justify-center')}>
      {platform === 'android' && (
        <>
          <Magnetic>
            <a href={SITE.apkUrl} download className={btnPrimary}>
              <Download size={20} className="transition-transform group-hover:translate-y-0.5" />
              Download for Android
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[12px] font-semibold">v{apk.version}</span>
            </a>
          </Magnetic>
        </>
      )}
      {platform === 'ios' && (
        <>
          <Magnetic>
            <button onClick={() => onGetIt('ios')} className={btnPrimary}>
              <Apple size={20} /> Add to Home Screen
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </button>
          </Magnetic>
        </>
      )}
      {platform === 'desktop' && (
        <>
          {!isPhoneDevice() && <Magnetic>{webLink('Open web app', true)}</Magnetic>}
          {!isPhoneDevice() && (
            <a href={SITE.webAppUrl} className={ghost}>
              <LogIn size={19} /> Sign in
            </a>
          )}
          {/* Only browsers that fired beforeinstallprompt get the button; nobody is blocked without it. */}
          {!isPhoneDevice() && canInstall && (
            <button onClick={install} className={ghost}>
              <MonitorDown size={19} /> Install app
            </button>
          )}
          {isPhoneDevice() && (
            <button onClick={() => onGetIt('desktop')} className={ghost}>
              <QrCode size={19} /> Get it on your phone
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function CtaMeta({ platform, apk, dark }: { platform: Platform; apk: ApkInfo; dark?: boolean }) {
  const text =
    platform === 'android'
      ? `Free · Android ${SITE.fallback.minAndroid}+ · ${apk.sizeMb} MB · signed APK`
      : platform === 'ios'
        ? 'Free · No App Store needed · About 30 seconds to set up'
        : 'Free · Works in any modern browser · Can run as a desktop app';
  return <p className={cx('font-mono text-[12.5px] tracking-tight', dark ? 'text-white/60' : 'text-ink-3')}>{text}</p>;
}
