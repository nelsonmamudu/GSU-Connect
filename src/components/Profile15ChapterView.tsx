import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import { useFeature } from '../lib/featureFlags';
import {
  PR15_MOTION_CSS, PROFILE15_PARENT, PROFILE15_STATIC_SCREENS, pr15Route, type Profile15ScreenId,
} from '../lib/profileMotion';
import { type Api, type ProfileChapterViewProps } from './Profile15Base';
import {
  ProfileMe,
  ProfileClips,
  ProfileMomentsTab,
  ProfilePhotoSheet,
  ProfileAbout,
  EditProfileMore,
  PersonMenu,
  ConnectStates,
  ConnectionsRest,
  ProfileRoles,
  ProfileMissing,
  SavedCollections,
  ProfileOther,
  ProfilePrivate,
  ProfileEdit,
  ProfileBadges,
  ProfileThemes,
  ThemePreview,
  ProfileFrames,
  PlusSheet,
  PlusPay,
  PlusPaid,
  PlusFailed,
  PlusManage,
  PlusCancel,
  ProfileFollowers,
  ProfileQr,
  ProfileQrBack,
  ConnectCardReset,
  ConnectResetConfirm,
  CardScanned,
  CardStyles,
  CardWallet,
  ProfileLecturer,
  ProfileSaved,
  ProfileRequests,
} from './Profile15Screens';

export { PROFILE15_SCREEN_IDS, isProfile15ScreenId, readProfile15Door } from '../lib/profileDoor';
export type { Profile15ScreenId } from '../lib/profileDoor';

const SCREENS: Record<Profile15ScreenId, React.FC<{ api: Api }>> = {
  'profile-me': ProfileMe,
  'profile-clips': ProfileClips,
  'profile-moments-tab': ProfileMomentsTab,
  'profile-photo-sheet': ProfilePhotoSheet,
  'profile-about': ProfileAbout,
  'edit-profile-more': EditProfileMore,
  'person-menu': PersonMenu,
  'connect-states': ConnectStates,
  'connections-rest': ConnectionsRest,
  'profile-roles': ProfileRoles,
  'profile-missing': ProfileMissing,
  'saved-collections': SavedCollections,
  'profile-other': ProfileOther,
  'profile-private': ProfilePrivate,
  'profile-edit': ProfileEdit,
  'profile-badges': ProfileBadges,
  'profile-themes': ProfileThemes,
  'theme-preview': ThemePreview,
  'profile-frames': ProfileFrames,
  'plus-sheet': PlusSheet,
  'plus-pay': PlusPay,
  'plus-paid': PlusPaid,
  'plus-failed': PlusFailed,
  'plus-manage': PlusManage,
  'plus-cancel': PlusCancel,
  'profile-followers': ProfileFollowers,
  'profile-qr': ProfileQr,
  'profile-qr-back': ProfileQrBack,
  'connect-card-reset': ConnectCardReset,
  'connect-reset-confirm': ConnectResetConfirm,
  'card-scanned': CardScanned,
  'card-styles': CardStyles,
  'card-wallet': CardWallet,
  'profile-lecturer': ProfileLecturer,
  'profile-saved': ProfileSaved,
  'profile-requests': ProfileRequests,
};


/** Chapter 16 · Notifications & Widgets, opened through `?profile15=<id>`. */
export const Profile15ChapterView: React.FC<ProfileChapterViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  roles,
  onOpenExternal,
}) => {
  const toast = useToast();
  const plusOn = useFeature('gsu_plus');
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Profile15ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop' | 'still'>('still');
  const [localScreen, setLocalScreen] = useState<Profile15ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslipf-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    if (PROFILE15_STATIC_SCREENS.has(localScreen)) return;
    pr15Route(el, dirRef.current);
  }, [localScreen]);

  const go = (next: Profile15ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = PROFILE15_STATIC_SCREENS.has(next) || PROFILE15_STATIC_SCREENS.has(localScreen) ? 'still' : 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? PROFILE15_PARENT[localScreen];
    if (!target) {
      onClose();
      return;
    }
    dirRef.current = PROFILE15_STATIC_SCREENS.has(target) || PROFILE15_STATIC_SCREENS.has(localScreen) ? 'still' : 'pop';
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

  const shownScreen: Profile15ScreenId = !plusOn && localScreen.startsWith('plus-') ? 'profile-themes' : localScreen;
  const C = SCREENS[shownScreen];
  const isStatic = PROFILE15_STATIC_SCREENS.has(shownScreen);
  return (
    <div className="pf-root" data-profile15-screen={shownScreen}>
      <style dangerouslySetInnerHTML={{ __html: PR15_MOTION_CSS }} />
      <div
        ref={paneRef}
        className={`pf-pane${isStatic ? ' pf-static-enter' : ''}`}
        data-profile15-pane={shownScreen}
      >
        {C ? <C api={api} /> : null}
      </div>
    </div>
  );
};
