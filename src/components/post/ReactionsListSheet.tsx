import React, { useState } from 'react';
import { DsClose as Close, DsCheck as Check } from '../system/icons';
import { haptic } from '../../lib/haptics';
import { useToast } from '../system/Toast';

/**
 * Chapter 05 · Row 127 — Who reacted.
 *
 * Sheet segmented by reaction type. Connect button inline per person. Way in:
 * tap from post-detail ("Sani and 1,199 others reacted").
 *
 * Door: `?ch05=reactions-list`
 */
interface ReactionPerson {
  name: string;
  dept: string;
  reaction: string;
  connected: boolean;
  photo: string;
}

// emoji-allow: user-content — reaction type presets shown to the user
const SEGMENTS: [string, string][] = [  // emoji-allow: user-content
  ['All', '1.2k'],
  ['❤️', '812'],  // emoji-allow: user-content
  ['🔥', '264'],  // emoji-allow: user-content
  ['😂', '98'],  // emoji-allow: user-content
  ['👏', '32'],  // emoji-allow: user-content
];

const PEOPLE: ReactionPerson[] = [
  { name: 'Amina Bello', dept: 'Mass Communication', reaction: '❤️', connected: false, photo: '/launch/people-1.jpg' },  // emoji-allow: user-content
  { name: 'Ibrahim Musa', dept: 'Computer Science', reaction: '❤️', connected: true, photo: '/launch/people-2.jpg' },  // emoji-allow: user-content
  { name: 'Hauwa Yusuf', dept: 'Nursing Science', reaction: '🔥', connected: false, photo: '/launch/people-3.jpg' },  // emoji-allow: user-content
  { name: 'Sani Garba', dept: 'Economics', reaction: '🔥', connected: true, photo: '/launch/people-4.jpg' },  // emoji-allow: user-content
  { name: 'Zainab Aliyu', dept: 'Law', reaction: '😂', connected: false, photo: '/launch/people-5.jpg' },  // emoji-allow: user-content
  { name: 'Chidi Okafor', dept: 'Biochemistry', reaction: '👏', connected: true, photo: '/launch/people-6.jpg' },  // emoji-allow: user-content
];

export const ReactionsListSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const toast = useToast();
  const [active, setActive] = useState(0);
  const [connected, setConnected] = useState<Record<number, boolean>>(
    Object.fromEntries(PEOPLE.map((p, i) => [i, p.connected])),
  );

  const toggleConnect = (i: number) => {
    haptic('light');
    setConnected((prev) => {
      const next = { ...prev, [i]: !prev[i] };
      toast.show(next[i] ? 'Connection request sent' : 'Removed connection');
      return next;
    });
  };

  return (
    <div className="ch05-root ch05-reactions flex flex-1 flex-col">
      {/* Scrim behind the sheet */}
      <div className="ch05-scrim absolute inset-0 z-40 bg-black/35" onClick={onClose} aria-hidden="true" />
      {/* Sheet */}
      <div className="ch05-sheet absolute inset-x-0 bottom-0 z-50 flex max-h-[calc(100dvh-32px)] flex-col rounded-t-[28px] bg-surface shadow-[0_-8px_40px_rgba(0,0,0,0.18)]">
        {/* Drag handle + close */}
        <div className="flex items-center justify-between px-5 pb-2 pt-3">
          <div className="mx-auto h-[5px] w-10 rounded-full bg-line absolute left-1/2 -translate-x-1/2 top-2.5" />
          <h2 className="mt-2 text-[17px] font-semibold text-ink">1.2k reactions</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="gx-press grid h-11 w-11 place-items-center rounded-full text-ink-2"
          >
            <Close className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented chips */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
          {SEGMENTS.map(([emoji, count], i) => (
            <button
              key={emoji}
              type="button"
              onClick={() => { haptic('light'); setActive(i); }}
              className={`gx-press shrink-0 rounded-full px-4 py-1.5 text-[14px] font-semibold ${
                active === i
                  ? 'bg-brand-fill text-on-brand'
                  : 'bg-fill text-ink-2'
              }`}
            >
              {emoji} {count}
            </button>
          ))}
        </div>

        {/* People list */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4">
          {PEOPLE.map((person, i) => (
            <div key={person.name} className="flex items-center gap-2 py-2">
              <div className="relative shrink-0">
                <img
                  src={person.photo}
                  alt={person.name}
                  className="h-[40px] w-[40px] rounded-full object-cover"
                />
                <span className="absolute -bottom-1 -right-1 text-[13px]">{person.reaction}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-semibold text-ink">{person.name}</div>
                <div className="truncate text-[11px] text-ink-2">{person.dept}</div>
              </div>
              <button
                type="button"
                onClick={() => toggleConnect(i)}
                className={`gx-press shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold ${
                  connected[i]
                    ? 'bg-fill text-ink-2'
                    : 'bg-brand-fill text-on-brand'
                }`}
              >
                {connected[i] ? (
                  <span className="flex items-center gap-1">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Connected
                  </span>
                ) : (
                  'Connect'
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
