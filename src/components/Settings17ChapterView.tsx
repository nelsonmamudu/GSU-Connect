import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import {
  ST17_MOTION_CSS, SETTINGS17_PARENT, SETTINGS17_STILL_SCREENS, st17Route, type Settings17ScreenId,
} from '../lib/settingsMotion';
import { type Api, type SettingsChapterViewProps } from './Settings17Base';
import {
  DataSaverChoices, DownloadDataStates, SettingsAccount, SettingsAnonFeed, SettingsAppearance, SettingsBlocked,
  SettingsData, SettingsDevices, SettingsDownloadData, SettingsHome, SettingsMuted, SettingsNotifs, SettingsNotifsChats,
  SettingsPrivacy, SettingsQuiet, SettingsVisual, TwoStepSetup,
} from './Settings17ScreensA';
import {
  AccountCorrect, AppealWrite, GetHelp, HelpRest, ModerationHow, MyReports, MyStrikes, SettingsAbout, SettingsApplock,
  SettingsHelp, SettingsMistakes, SettingsSafety, TermsPage, VerifyRequest,
} from './Settings17ScreensB';
import {
  ChatNotifsOne, DeleteAccount, DeleteAccountRest, DeleteScheduled, SettingsLangSheet, SettingsPassword,
  SettingsVerify, SignoutAlert,
} from './Settings17ScreensC';

export { SETTINGS17_SCREEN_IDS, isSettings17ScreenId, readSettings17Door } from '../lib/settingsDoor';
export type { Settings17ScreenId } from '../lib/settingsDoor';

const SCREENS: Record<Settings17ScreenId, React.FC<{ api: Api }>> = {
  'settings-home': SettingsHome,
  'settings-account': SettingsAccount,
  'settings-devices': SettingsDevices,
  'twostep-setup': TwoStepSetup,
  'data-saver-choices': DataSaverChoices,
  'download-data-states': DownloadDataStates,
  'settings-privacy': SettingsPrivacy,
  'settings-applock': SettingsApplock,
  'settings-anon-feed': SettingsAnonFeed,
  'settings-notifs': SettingsNotifs,
  'settings-notifs-chats': SettingsNotifsChats,
  'settings-quiet': SettingsQuiet,
  'settings-appearance': SettingsAppearance,
  'settings-visual': SettingsVisual,
  'settings-data': SettingsData,
  'settings-blocked': SettingsBlocked,
  'settings-muted': SettingsMuted,
  'settings-download-data': SettingsDownloadData,
  'settings-safety': SettingsSafety,
  'moderation-how': ModerationHow,
  'my-reports': MyReports,
  'my-strikes': MyStrikes,
  'appeal-write': AppealWrite,
  'verify-request': VerifyRequest,
  'account-correct': AccountCorrect,
  'settings-mistakes': SettingsMistakes,
  'get-help': GetHelp,
  'settings-help': SettingsHelp,
  'help-rest': HelpRest,
  'settings-about': SettingsAbout,
  'terms-page': TermsPage,
  'signout-alert': SignoutAlert,
  'delete-account': DeleteAccount,
  'delete-account-rest': DeleteAccountRest,
  'delete-scheduled': DeleteScheduled,
  'settings-sheet-lang': SettingsLangSheet,
  'settings-password': SettingsPassword,
  'settings-verify': SettingsVerify,
  'chat-notifs-one': ChatNotifsOne,
};

/** Chapter 17 · Settings & Safety, opened through `?settings17=<id>`. */
export const Settings17ChapterView: React.FC<SettingsChapterViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  roles,
  onOpenExternal,
}) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Settings17ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop' | 'still'>('still');
  const [localScreen, setLocalScreen] = useState<Settings17ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    st17Route(el, dirRef.current);
  }, [localScreen]);

  const go = (next: Settings17ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = SETTINGS17_STILL_SCREENS.has(next) || SETTINGS17_STILL_SCREENS.has(localScreen) ? 'still' : 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? SETTINGS17_PARENT[localScreen];
    if (!target) {
      onClose();
      return;
    }
    dirRef.current = SETTINGS17_STILL_SCREENS.has(target) || SETTINGS17_STILL_SCREENS.has(localScreen) ? 'still' : 'pop';
    setLocalScreen(target);
    onNavigate(target);
  };

  useAndroidBack(true, () => {
    back();
    return true;
  });

  const api: Api = {
    go,
    back,
    act: (msg: string) => toast.show(msg, 'success'),
    external: (id: string, title: string) => {
      if (onOpenExternal?.(id)) return;
      toast.show(`${title} opens with its own chapter`, 'info');
    },
    user: currentUser,
    roles,
  };

  const C = SCREENS[localScreen];
  return (
    <div className="st-root" data-settings17-screen={localScreen}>
      <style dangerouslySetInnerHTML={{ __html: ST17_MOTION_CSS }} />
      <div
        ref={paneRef}
        className={`st-pane${SETTINGS17_STILL_SCREENS.has(localScreen) ? ' st-still-enter' : ''}`}
        data-settings17-pane={localScreen}
      >
        {C ? <C api={api} /> : null}
      </div>
    </div>
  );
};
