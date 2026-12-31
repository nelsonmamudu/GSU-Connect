import React, { useState } from 'react';
import { DsChevronLeft as ChevronLeft, DsSend as Send } from '../system/icons';
import { useToast } from '../system/Toast';
import { haptic } from '../../lib/haptics';

/**
 * Chapter 05 · Row 124 — Composer · @mentions and #topics.
 *
 * Typing @ shows people (connections first), typing # shows topics with post
 * counts. The list sits right above the keyboard. Tap a person → inserts
 * @handle in green; tap a topic → inserts #topic. Close with Esc / tapping
 * outside.
 *
 * Door: `?ch05=compose-suggest`
 */
interface SuggestPerson {
  name: string;
  handle: string;
  connected: boolean;
}

const PEOPLE: SuggestPerson[] = [
  { name: 'Halima Garba', handle: 'halima_g', connected: true },
  { name: 'Ibrahim Sani', handle: 'ibrahim_s', connected: true },
];

export const ComposeSuggestScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const toast = useToast();
  const [text, setText] = useState('Shout out to @ha');

  const handlePost = () => {
    haptic('light');
    toast.show('Post sent');
    onClose();
  };

  return (
    <div className="ch05-root ch05-compose-suggest flex flex-1 flex-col bg-surface">
      {/* Nav bar */}
      <div className="flex items-center justify-between border-b border-line px-4 pb-2 pt-[max(8px,env(safe-area-inset-top,0px))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cancel"
          className="gx-press min-h-[44px] text-[17px] text-ink"
        >
          Cancel
        </button>
        <h1 className="text-[17px] font-semibold text-ink">New post</h1>
        <button
          type="button"
          onClick={handlePost}
          aria-label="Post"
          className="gx-press rounded-full bg-brand-fill px-4 py-1.5 text-[14px] font-semibold text-on-brand"
        >
          Post
        </button>
      </div>

      {/* Composer */}
      <div className="flex gap-3 px-4 pt-4">
        <div
          className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full text-[16px] font-bold text-white"
          style={{ background: 'linear-gradient(135deg, #0a84ff, #5856d6)' }}
        >
          A
        </div>
        <div className="flex-1 text-[17px] leading-snug text-ink">
          {text.split('@ha')[0]}
          <span className="text-brand">@ha</span>
          <span className="ml-px inline-block h-5 w-[2px] translate-y-1 bg-brand" />
        </div>
      </div>

      {/* Suggestion list above keyboard */}
      <div className="absolute inset-x-0 bottom-[300px] bg-bar py-1 shadow-[0_-8px_20px_-14px_rgba(0,0,0,0.4)]">
        {PEOPLE.map((person) => (
          <button
            key={person.handle}
            type="button"
            onClick={() => {
              haptic('light');
              toast.show(`@${person.handle} inserted`);
            }}
            className="flex w-full items-center gap-3 px-4 py-2 text-left"
          >
            <div
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[14px] font-bold text-white"
              style={{ background: `linear-gradient(135deg, hsl(${person.handle.length * 40}, 65%, 55%), hsl(${person.handle.length * 40 + 30}, 60%, 45%))` }}
            >
              {person.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold text-ink">{person.name}</div>
              <div className="text-[12px] text-ink-2">@{person.handle} · Connected</div>
            </div>
          </button>
        ))}
      </div>

      {/* Keyboard area */}
      <div className="absolute inset-x-0 bottom-0 h-[300px] bg-fill/70" />
    </div>
  );
};
