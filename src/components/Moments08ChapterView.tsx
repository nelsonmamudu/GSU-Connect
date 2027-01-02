/*
 * Chapter 08 · Moments, Notices & Clips (rows 195–219), opened through
 * `?moments=<id>` (`&state=` picks one state of a multi-state row).
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import { MOMENTS08_PARENT, type Moments08ScreenId } from '../lib/moments08Door';
import { M08_CSS, m08Route } from '../lib/moments08Motion';
import type { AppUser } from '../types';
import type { M08Api } from './Moments08Base';
import {
  Screen195, Screen196, Screen197, Screen198, Screen199, Screen200, Screen201, Screen202, Screen203, Screen204,
  Screen205, Screen206, Screen207,
} from './Moments08ScreensA';
import {
  Screen208, Screen209, Screen210, Screen211, Screen212, Screen213, Screen214, Screen215, Screen216, Screen217,
  Screen218, Screen219,
} from './Moments08ScreensB';

export { MOMENTS08_SCREEN_IDS, isMoments08ScreenId, readMoments08Door, MOMENTS08_TAB_SCREENS } from '../lib/moments08Door';
export type { Moments08ScreenId } from '../lib/moments08Door';

const SCREENS: Record<string, React.FC<{ api: M08Api }>> = {
  'moments-viewer': Screen195,
  'moment-reply': Screen196,
  'moment-menu': Screen197,
  'moments-mine': Screen198,
  'moment-mine-play': Screen199,
  'moment-noviewers': Screen200,
  'moment-reply-sent': Screen201,
  'moment-video': Screen202,
  'moments-history': Screen203,
  'moment-states': Screen204,
  'notice-story': Screen205,
  'notice-react': Screen206,
  'clips-viewer': Screen207,
  'clip-menu': Screen208,
  'sound-page': Screen209,
  'tip-sheet': Screen210,
  'tip-sent': Screen211,
  'tip-failed': Screen212,
  'clip-comment-box': Screen213,
  'clips-tabs-states': Screen214,
  'clips-intro': Screen215,
  'clips-how': Screen216,
  'clips-create': Screen217,
  'clips-publish': Screen218,
  'clips-comments': Screen219,
};

export type Moments08ChapterViewProps = {
  screen: Moments08ScreenId;
  variant?: string;
  currentUser: AppUser;
  onNavigate: (id: Moments08ScreenId) => void;
  onClose: () => void;
};

export const Moments08ChapterView: React.FC<Moments08ChapterViewProps> = ({ screen, variant = '', currentUser, onNavigate, onClose }) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Moments08ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop'>('push');
  const [localScreen, setLocalScreen] = useState<Moments08ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    m08Route(paneRef.current, dirRef.current);
  }, [localScreen]);

  const go = (next: Moments08ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? MOMENTS08_PARENT[localScreen];
    if (!target) {
      onClose();
      return;
    }
    dirRef.current = 'pop';
    setLocalScreen(target);
    onNavigate(target);
  };

  useAndroidBack(true, () => {
    back();
    return true;
  });

  const api: M08Api = {
    go,
    back,
    act: (msg: string) => toast.show(msg, 'success'),
    close: onClose,
    user: currentUser,
    variant,
  };

  const C = SCREENS[localScreen];
  return (
    <div className="m08-root" data-moments-screen={localScreen}>
      <style dangerouslySetInnerHTML={{ __html: M08_CSS }} />
      <div key={localScreen} ref={paneRef} className="m08-pane m08-pane-anim" data-moments-pane={localScreen}>
        {C ? <C api={api} /> : null}
      </div>
    </div>
  );
};
