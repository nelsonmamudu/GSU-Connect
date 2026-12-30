import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import {
  NT16_MOTION_CSS, NOTIFS16_PARENT, NOTIFS16_STATIC_SCREENS, nt16Route, type Notifs16ScreenId,
} from '../lib/notifsMotion';
import { type Api, type NotifsChapterViewProps } from './Notifs16Base';
import {
  LockScreen, LockScreenActions, LockSnoozed, NotifFilters, NotifRowsMore, NotifTypes, Notifs, NotifsEmpty,
  VouchRequest, WidgetGallery, WidgetMore, Widgets,
} from './Notifs16Screens';

export { NOTIFS16_SCREEN_IDS, isNotifs16ScreenId, readNotifs16Door } from '../lib/notifsDoor';
export type { Notifs16ScreenId } from '../lib/notifsDoor';

const SCREENS: Record<Notifs16ScreenId, React.FC<{ api: Api }>> = {
  'notifs': Notifs,
  'notif-types': NotifTypes,
  'notif-rows-more': NotifRowsMore,
  'notif-filters': NotifFilters,
  'vouch-request': VouchRequest,
  'notifs-empty': NotifsEmpty,
  'lockscreen': LockScreen,
  'lockscreen-actions': LockScreenActions,
  'lock-snoozed': LockSnoozed,
  'widget': Widgets,
  'widget-more': WidgetMore,
  'widget-gallery': WidgetGallery,
};

/** Chapter 16 · Notifications & Widgets, opened through `?notifs16=<id>`. */
export const Notifs16ChapterView: React.FC<NotifsChapterViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  roles,
  onOpenExternal,
}) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Notifs16ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop' | 'still'>('still');
  const [localScreen, setLocalScreen] = useState<Notifs16ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    if (NOTIFS16_STATIC_SCREENS.has(localScreen)) return;
    nt16Route(el, dirRef.current);
  }, [localScreen]);

  const go = (next: Notifs16ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = NOTIFS16_STATIC_SCREENS.has(next) || NOTIFS16_STATIC_SCREENS.has(localScreen) ? 'still' : 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? NOTIFS16_PARENT[localScreen];
    if (!target) {
      onClose();
      return;
    }
    dirRef.current = NOTIFS16_STATIC_SCREENS.has(target) || NOTIFS16_STATIC_SCREENS.has(localScreen) ? 'still' : 'pop';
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
  const isStatic = NOTIFS16_STATIC_SCREENS.has(localScreen);
  return (
    <div className="nt-root" data-notifs16-screen={localScreen}>
      <style dangerouslySetInnerHTML={{ __html: NT16_MOTION_CSS }} />
      <div
        ref={paneRef}
        className={`nt-pane${isStatic ? ' nt-static-enter' : ''}`}
        data-notifs16-pane={localScreen}
      >
        {C ? <C api={api} /> : null}
      </div>
    </div>
  );
};
