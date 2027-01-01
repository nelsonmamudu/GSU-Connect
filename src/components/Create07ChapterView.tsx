import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAndroidBack } from '../lib/backButton';
import {
  CREATE07_MOTION_CSS, CREATE07_STATIC_SCREENS, c07Route, type Create07ScreenId,
} from '../lib/create07Motion';
import { type Api, type Create07ChapterViewProps } from './Create07Base';
import {
  CreateCamera, CreateVideo, CreateCaptured, CamTools, EditText, EditStickers,
  EditDraw, EditMusic, EditCrop, CreateMulti, GalleryAlbums, VideoTrim,
  ClipTools, ClipRecording, ClipReview,
} from './Create07Screens';
import { CREATE07_PARENT } from '../lib/create07Door';

export { CREATE07_SCREEN_IDS, isCreate07ScreenId, readCreate07Door } from '../lib/create07Door';
export type { Create07ScreenId } from '../lib/create07Door';

const SCREENS: Record<Create07ScreenId, React.FC<{ api: Api }>> = {
  'create-camera': CreateCamera,
  'create-video': CreateVideo,
  'create-captured': CreateCaptured,
  'cam-tools': CamTools,
  'edit-text': EditText,
  'edit-stickers': EditStickers,
  'edit-draw': EditDraw,
  'edit-music': EditMusic,
  'edit-crop': EditCrop,
  'create-multi': CreateMulti,
  'gallery-albums': GalleryAlbums,
  'video-trim': VideoTrim,
  'clip-tools': ClipTools,
  'clip-recording': ClipRecording,
  'clip-review': ClipReview,
};

/**
 * Chapter 07 Pass 1 · the camera and the edit studio (rows 153–169), opened
 * through `?create07=<id>`.
 *
 * Every screen in this pass is Always-dark, so the root paints `#000` and the
 * screens draw their own dark surfaces regardless of the global theme. The
 * chapter's CSS rides in the injected `<style>` (its lazy chunk), so the shared
 * 42 KB stylesheet is untouched. The page transition runs through `c07Route`;
 * the capture contexts run `reducedMotion: 'reduce'`, so the plates show the
 * reduced-motion twin (a cross-fade with no travel).
 */
export const Create07ChapterView: React.FC<Create07ChapterViewProps> = ({
  screen,
  currentUser,
  onNavigate,
  onClose,
  roles,
  onOpenExternal,
}) => {
  const paneRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<Create07ScreenId[]>([]);
  const dirRef = useRef<'push' | 'sheet' | 'still' | 'pop'>('push');
  const [localScreen, setLocalScreen] = useState<Create07ScreenId>(screen);

  useEffect(() => {
    if (screen !== localScreen) setLocalScreen(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    if (CREATE07_STATIC_SCREENS.has(localScreen)) return;
    c07Route(el, dirRef.current);
  }, [localScreen]);

  const go = (next: Create07ScreenId) => {
    if (next === localScreen) return;
    historyRef.current.push(localScreen);
    // The sheets (stickers, music) rise; the camera→edit pushes; the Clips
    // recorder states are still.
    const isSheet = next === 'edit-stickers' || next === 'edit-music';
    dirRef.current = isSheet ? 'sheet' : 'push';
    setLocalScreen(next);
    onNavigate(next);
  };

  const back = () => {
    const prev = historyRef.current.pop();
    const target = prev ?? CREATE07_PARENT[localScreen];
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
    act: () => { /* the capture double stands in for a toast */ },
    external: (id: string, title: string) => {
      if (onOpenExternal?.(id)) return;
      // Screens outside this pass: the toast names the screen that owns them.
    },
    user: currentUser,
    roles,
  };

  const C = SCREENS[localScreen];
  const isStatic = CREATE07_STATIC_SCREENS.has(localScreen);
  return (
    <div className="c07-root" data-create07-screen={localScreen}>
      <style dangerouslySetInnerHTML={{ __html: CREATE07_MOTION_CSS }} />
      <div
        ref={paneRef}
        className={`c07-pane${isStatic ? ' c07-static-enter' : ''}`}
        data-create07-pane={localScreen}
      >
        {C ? <C api={api} /> : null}
      </div>
    </div>
  );
};
