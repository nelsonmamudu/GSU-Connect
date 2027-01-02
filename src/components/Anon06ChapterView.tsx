/*
 * Chapter 06 · Anonymous (rows 129–152), opened through `?anon=<id>`.
 *
 * The feed reads the signed-in workspace's real `confessions` rows, and My
 * anonymous posts reads the real `my_confessions` RPC. Screens whose data the
 * mock does not carry use the frame's fixture, listed in the chapter README.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import { ANON06_PARENT, type Anon06ScreenId } from '../lib/anonDoor';
import { C06_CSS, c06Route } from '../lib/anonMotion';
import type { AppUser, CampusConfession } from '../types';
import { pulsePostFromRow, type Anon06Api, type AnonPost } from './Anon06Base';
import { ANON06_SCREENS_A } from './Anon06ScreensA';
import { ANON06_SCREENS_B } from './Anon06ScreensB';
import { fetchMyConfessions } from '../services/supabaseService';

export { ANON06_SCREEN_IDS, isAnon06ScreenId, readAnon06Door } from '../lib/anonDoor';
export type { Anon06ScreenId } from '../lib/anonDoor';

const SCREENS: Record<string, React.FC<{ api: Anon06Api }>> = {
  ...ANON06_SCREENS_A,
  ...ANON06_SCREENS_B,
};

export type Anon06ChapterViewProps = {
  screen: Anon06ScreenId;
  currentUser: AppUser;
  confessions: CampusConfession[];
  onNavigate: (id: Anon06ScreenId) => void;
  onClose: () => void;
  onOpenNotifications?: () => void;
  roles: string[];
};

export const Anon06ChapterView: React.FC<Anon06ChapterViewProps> = ({ screen, currentUser, confessions, onNavigate, onClose, onOpenNotifications }) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Anon06ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop'>('push');
  const [localScreen, setLocalScreen] = useState<Anon06ScreenId>(screen);
  const [mine, setMine] = useState<CampusConfession[]>([]);

  useEffect(() => {
    let live = true;
    fetchMyConfessions()
      .then((rows) => {
        if (live) setMine(rows);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    c06Route(paneRef.current, dirRef.current);
  }, [localScreen]);

  const posts = useMemo<AnonPost[]>(() => {
    return confessions
      .filter((c) => c.postAs !== 'named' && c.status === 'approved' && !c.archivedAt)
      .slice(0, 6)
      .map((c, i) => pulsePostFromRow(c, i));
  }, [confessions]);

  const go = (next: Anon06ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? ANON06_PARENT[localScreen];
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

  const api: Anon06Api = {
    go,
    back,
    act: (msg: string) => toast.show(msg, 'success'),
    notifs: () => { if (onOpenNotifications) onOpenNotifications(); else toast.show('Notifications', 'success'); },
    user: currentUser,
    posts,
    mine,
  };

  const C = SCREENS[localScreen];
  return (
    <div className="c06-root" data-anon-screen={localScreen}>
      <style dangerouslySetInnerHTML={{ __html: C06_CSS }} />
      <div ref={paneRef} className="c06-pane" data-anon-pane={localScreen}>
        {C ? <C api={api} /> : null}
      </div>
    </div>
  );
};
