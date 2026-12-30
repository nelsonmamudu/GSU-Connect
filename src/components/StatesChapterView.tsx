import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useToast } from './system/Toast';
import { useAndroidBack } from '../lib/backButton';
import {
  ST18_MOTION_CSS, STATE18_PARENT, STATE18_STILL_SCREENS, STATE18_TAB_SCREENS, st18Route, type State18ScreenId,
} from '../lib/statesMotion';
import { type Api, type StateChapterViewProps } from './StatesBase';
import { renderStateScreen } from './StatesScreens';

export { STATE18_SCREEN_IDS, isState18ScreenId, readState18Door } from '../lib/statesMotion';
export type { State18ScreenId } from '../lib/statesMotion';

/**
 * Chapter 18 · System States.
 * Each entry is a state of a shipped app screen (or a shared state reference
 * sheet), opened through `?state18=<id>` and rendered inside the same 410×864
 * frame the shell gives every other chapter.
 */
export const StatesChapterView: React.FC<StateChapterViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  roles,
  onOpenExternal,
}) => {
  const toast = useToast();
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<State18ScreenId[]>([]);
  const dirRef = useRef<'push' | 'pop' | 'still'>('still');
  const [localScreen, setLocalScreen] = useState<State18ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    st18Route(el, dirRef.current);
  }, [localScreen]);

  const go = (next: State18ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    dirRef.current = STATE18_STILL_SCREENS.has(next) || STATE18_STILL_SCREENS.has(localScreen) ? 'still' : 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? STATE18_PARENT[localScreen];
    if (!target) {
      onClose();
      return;
    }
    dirRef.current = STATE18_STILL_SCREENS.has(target) || STATE18_STILL_SCREENS.has(localScreen) ? 'still' : 'pop';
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

  const tabScreen = STATE18_TAB_SCREENS.has(localScreen);
  return (
    <div className="sn-root" data-state18-screen={localScreen} data-state18-tab={tabScreen ? 'true' : 'false'}>
      <style dangerouslySetInnerHTML={{ __html: ST18_MOTION_CSS }} />
      <div
        ref={paneRef}
        className={`sn-pane${STATE18_STILL_SCREENS.has(localScreen) ? ' sn-still-enter' : ''}`}
        data-state18-pane={localScreen}
      >
        {renderStateScreen(localScreen, api)}
      </div>
    </div>
  );
};
