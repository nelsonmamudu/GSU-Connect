import React, { useEffect, useState } from 'react';
import { CheckCircle2, MoreHorizontal, Plus, Share } from 'lucide-react';
import { BrandCap } from './ui/BrandCap';
import { haptic } from '../lib/haptics';
import { useAndroidBack } from '../lib/backButton';
import { installHintStore, writeInstallHintState } from '../lib/pwaInstall';
import { isNativeShell } from '../lib/platform';

type GuideBrowser = 'ios' | 'android';

function detectBrowser(): GuideBrowser {
  if (typeof navigator === 'undefined') return 'ios';
  return /Android/i.test(navigator.userAgent || '') ? 'android' : 'ios';
}

const STEPS: Record<GuideBrowser, { icon: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>; n: string; text: string }[]> = {
  ios: [
    { icon: Share, n: '1', text: 'Tap Share in Safari’s toolbar' },
    { icon: Plus, n: '2', text: 'Scroll and choose ‘Add to Home Screen’' },
    { icon: CheckCircle2, n: '3', text: 'Tap Add, then open GSU Connect from your home screen' },
  ],
  android: [
    { icon: MoreHorizontal, n: '1', text: 'Open Chrome’s menu (three dots)' },
    { icon: Plus, n: '2', text: 'Tap ‘Add to Home screen’ or ‘Install app’' },
    { icon: CheckCircle2, n: '3', text: 'Tap Install, then open GSU Connect from your home screen' },
  ],
};

/**
 * Add to home screen (web app). The guide adapts to the browser that opened
 * it. It is the iOS hint's screen and the Settings door. "Don't show again"
 * is remembered on this phone; the automatic hint never asks once dismissed.
 */
export const AddToHomeScreen: React.FC<{
  open: boolean;
  onClose: () => void;
  /** Hide the "Don't show again" action when opened from a place that needs a plain close. */
  allowDontShowAgain?: boolean;
}> = ({ open, onClose, allowDontShowAgain = true }) => {
  const [browser, setBrowser] = useState<GuideBrowser>(() => detectBrowser());

  useEffect(() => {
    if (open) setBrowser(detectBrowser());
  }, [open]);

  useAndroidBack(open, () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const steps = STEPS[browser];

  return (
    <div
      className="door door-add"
      role="dialog"
      aria-modal="true"
      aria-label="Add GSU Connect to your home screen"
    >
      <div className="door-add-inner">
        <div className="door-add-card">
          <span className="door-add-icon" aria-hidden="true">
            <BrandCap className="h-[36px] w-[36px]" cap="#ffffff" />
          </span>
          <div>
            <div className="door-add-title">GSU Connect</div>
            <div className="door-add-sub">Opens like an app. Full screen, no browser bar.</div>
          </div>
        </div>

        <div className="door-add-steps">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.n} className="door-add-step">
                <span className="door-add-num" aria-hidden="true">
                  {step.n}
                </span>
                <p>{step.text}</p>
                <Icon size={22} aria-hidden="true" />
              </div>
            );
          })}
        </div>

        <div className="door-seg" role="group" aria-label="Which browser are you using?">
          <button
            type="button"
            aria-pressed={browser === 'ios'}
            onClick={() => {
              haptic('light');
              setBrowser('ios');
            }}
          >
            iPhone · Safari
          </button>
          <button
            type="button"
            aria-pressed={browser === 'android'}
            onClick={() => {
              haptic('light');
              setBrowser('android');
            }}
          >
            Android · Chrome
          </button>
        </div>

        <div className="door-add-foot">
          <button
            type="button"
            className="door-btn hit-44 primary"
            onClick={() => {
              haptic('light');
              if (!isNativeShell()) writeInstallHintState(installHintStore(), { hintShown: true });
              onClose();
            }}
          >
            Done
          </button>
          {allowDontShowAgain && (
            <button
              type="button"
              className="door-btn hit-44 plain"
              onClick={() => {
                haptic('light');
                writeInstallHintState(installHintStore(), { hintShown: true });
                onClose();
              }}
            >
              Don’t show again
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
