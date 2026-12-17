/** Small eager URL map for the six quick-reaction assets. */
import thumbs_up from '../assets/emoji/Thumbs up/Default/Color/thumbs_up_color_default.svg?url&no-inline';
import red_heart from '../assets/emoji/Red heart/Color/red_heart_color.svg?url&no-inline';
import face_with_tears_of_joy from '../assets/emoji/Face with tears of joy/Color/face_with_tears_of_joy_color.svg?url&no-inline';
import astonished_face from '../assets/emoji/Astonished face/Color/astonished_face_color.svg?url&no-inline';
import folded_hands from '../assets/emoji/Folded hands/Default/Color/folded_hands_color_default.svg?url&no-inline';
import fire from '../assets/emoji/Fire/Color/fire_color.svg?url&no-inline';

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
