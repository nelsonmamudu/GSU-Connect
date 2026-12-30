import React from 'react';
import { BellRing, Settings } from 'lucide-react';
import { GlassSheet } from './ui/Glass';
import { ListRow, ListGroup } from './ui/ListGroup';
import { IconTile } from './ui/IconTile';
import { focusRing } from './ui/styles';
import { haptic } from '../lib/haptics';

export interface PushPrepSheetProps {
  open: boolean;
  /** 'ask' promises the system dialog; 'settings' cannot, and links instead. */
  kind: 'ask' | 'settings';
  onTurnOn: () => void;
  onNotNow: () => void;
  /** Opens this app's notification settings on the phone. */
  onOpenSettings: () => void;
}

/**
 * The one-time push pre-prompt.
 *
 * A sheet rather than a bare system dialog, because Android lets a student
 * dismiss the runtime prompt twice and then never asks again — a pre-prompt
 * that explains the value first is the only way to spend those two chances
 * well. It reuses `GlassSheet`, `IconTile` and the ink/brand tokens so it looks
 * like the rest of the app rather than like a browser alert.
 */
export const PushPrepSheet: React.FC<PushPrepSheetProps> = ({
  open,
  kind,
  onTurnOn,
  onNotNow,
  onOpenSettings,
}) => {
  const settings = kind === 'settings';

  return (
    <GlassSheet
      open={open}
      onClose={onNotNow}
      title={settings ? 'Notifications are off' : 'Stay in the loop'}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              haptic('light');
              settings ? onOpenSettings() : onNotNow();
            }}
            className={`min-h-[44px] shrink-0 rounded-full px-4 text-[13px] font-semibold text-ink-2 ${focusRing}`}
          >
            {settings ? 'Open settings' : 'Not now'}
          </button>
          {!settings && (
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onTurnOn();
              }}
              className={`min-h-[44px] shrink-0 rounded-full bg-brand px-4 text-[13px] font-bold text-on-brand ${focusRing}`}
            >
              Turn on
            </button>
          )}
        </div>
      }
    >
      <div className="flex items-start gap-3 pb-1 pt-0.5">
        <IconTile icon={settings ? Settings : BellRing} tone="green" size="lg" />
        <p className="min-w-0 flex-1 text-[14px] leading-snug text-ink-2">
          {settings
            ? 'Android is blocking GSU Connect notifications, so messages and notices will not reach this phone until they are switched back on in system settings.'
            : 'Notices, messages and replies reach this phone only if you allow notifications, otherwise you have to open the app to find them.'}
        </p>
      </div>
      {settings && (
        <ListGroup className="mt-3">
          <ListRow
            icon={Settings}
            tone="green"
            title="Open notification settings"
            subtitle="Turn on notifications for GSU Connect"
            wrap
            chevron
            onClick={() => {
              haptic('light');
              onOpenSettings();
            }}
          />
        </ListGroup>
      )}
    </GlassSheet>
  );
};
