/** Small eager URL map for the six quick-reaction bundled Noto first frames. */
import thumbs_up from '../assets/emoji/1f44d.svg?url&no-inline';
import red_heart from '../assets/emoji/2764_fe0f.svg?url&no-inline';
import face_with_tears_of_joy from '../assets/emoji/1f602.svg?url&no-inline';
import astonished_face from '../assets/emoji/1f62e.svg?url&no-inline';
import folded_hands from '../assets/emoji/1f64f.svg?url&no-inline';
import fire from '../assets/emoji/1f525.svg?url&no-inline';

export const REACTION_EMOJI_URLS: Record<string, string> = {
  // emoji-allow: user-content
  ['\u{1F44D}']: thumbs_up,
  // emoji-allow: user-content
  ['\u{2764}\u{FE0F}']: red_heart,
  // emoji-allow: user-content
  ['\u{1F602}']: face_with_tears_of_joy,
  // emoji-allow: user-content
  ['\u{1F62E}']: astonished_face,
  // emoji-allow: user-content
  ['\u{1F64F}']: folded_hands,
  // emoji-allow: user-content
  ['\u{1F525}']: fire,
};
