import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import { CAMPUS12_PARENT, type Campus12ScreenId } from '../lib/campusDoor';
import { CP12_CSS, cp12Route } from '../lib/campusMotion';
import type { Api, Campus12ChapterViewProps } from './Campus12Base';
import { CAMPUS12_SCREENS_A } from './Campus12ScreensA';
import { CAMPUS12_SCREENS_B } from './Campus12ScreensB';

export { CAMPUS12_SCREEN_IDS, isCampus12ScreenId, readCampus12Door } from '../lib/campusDoor';
export type { Campus12ScreenId } from '../lib/campusDoor';

const SCREENS: Record<string, React.FC<{ api: Api }>> = {
  ...CAMPUS12_SCREENS_A,
  ...CAMPUS12_SCREENS_B,
};

/** Chapter 12 · Campus Hub, opened through `?campus12=<id>`. */
export const Campus12ChapterView: React.FC<Campus12ChapterViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  roles,
}) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Campus12ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop'>('push');
  const [localScreen, setLocalScreen] = useState<Campus12ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    cp12Route(paneRef.current, dirRef.current);
  }, [localScreen]);

  const go = (next: Campus12ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? CAMPUS12_PARENT[localScreen];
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

  const api: Api = {
    go,
    back,
    act: (msg: string) => toast.show(msg, 'success'),
    user: currentUser,
    roles,
  };

  const C = SCREENS[localScreen];
  return (
    <div className="c12-root" data-campus12-screen={localScreen}>
      <style dangerouslySetInnerHTML={{ __html: CP12_CSS }} />
      <div ref={paneRef} className="c12-pane" data-campus12-pane={localScreen}>
        {C ? <C api={api} /> : null}
      </div>
    </div>
  );
};
