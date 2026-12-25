import React, { useMemo, useRef, useState } from 'react';
import { Check, Forward, Search, Users } from 'lucide-react';
import { GlassSheet } from '../ui/Glass';
import type { ChatMessage } from '../../types';
import { UserAvatar } from '../UserAvatar';
import { requestErrorText } from '../../lib/requestError';

export interface ForwardTarget {
  id: string;
  title: string;
  subtitle: string;
  isGroup: boolean;
  photoURL?: string;
  avatarId?: string;
}

export interface ForwardMessageSheetProps {
  /** The message being forwarded, or null when the sheet is closed. */
  message: ChatMessage | null;
  /** Everywhere else it can go, resolved by the view that knows the peers. */
  targets: ForwardTarget[];
  currentUserUid: string;
  forwardingChatId: string | null;
  onForward: (targetChatId: string) => Promise<void> | void;
  onClose: () => void;
}

/**
 * Forward a message to one chat.
 *
 * This is deliberately not the New chat sheet with a different title. Forward
 * is a *decision between existing conversations*, so the list is chats rather
 * than people: an empty DM you have never written to is not somewhere a
 * message has ever gone. Recent chats come first, the current one is marked
 * rather than hidden, and the original author is shown at the top so it is
 * obvious whose words are about to travel.
 *
 * WhatsApp's version is a multi-select grid with a send arrow; Telegram's sends
 * on tap. For one message, sending on tap is fewer steps and has an obvious
 * undo path (the bubble says "Forwarded"), so that is the shape here.
 */
export const ForwardMessageSheet: React.FC<ForwardMessageSheetProps> = ({
  message,
  targets,
  currentUserUid,
  forwardingChatId,
  onForward,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);
  const messageId = useRef(message?.id);
  if (messageId.current !== message?.id) { messageId.current = message?.id; generation.current += 1; }
  const [sentTo, setSentTo] = useState<{ id: string; title: string } | null>(null);

  const rows = useMemo(() => {
    if (!message) return [];
    const needle = query.trim().toLowerCase();
    return targets.filter(
      (row) =>
        !needle ||
        row.title.toLowerCase().includes(needle) ||
        row.subtitle.toLowerCase().includes(needle),
    );
  }, [targets, message, query]);

  const handlePick = async (chatId: string, title: string) => {
    const token = generation.current;
    setError(null);
    try {
      await onForward(chatId);
      if (token === generation.current) setSentTo({ id: chatId, title });
    } catch (err) {
      if (token === generation.current) setError(requestErrorText(err, 'Could not forward that message. Try again.'));
    }
  };

  return (
    <GlassSheet
      open={Boolean(message)}
      onClose={() => {
        generation.current += 1;
        setSentTo(null);
        setError(null);
        setQuery('');
        onClose();
      }}
      title="Forward to"
      subtitle={sentTo ? 'Sent' : 'Pick the chat that should see it'}
    >
      {sentTo ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand-strong">
            <Check className="h-7 w-7" aria-hidden="true" strokeWidth={2.5} />
          </span>
          <p className="text-[17px] font-semibold text-ink">Forwarded</p>
          <p className="max-w-[16rem] text-[15px] leading-snug text-ink-2">Sent to {sentTo.title}</p>
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              setQuery('');
              onClose();
            }}
            className="gx-press mt-2 min-h-[44px] rounded-full bg-brand-fill px-6 text-[15px] font-semibold text-on-brand"
          >
            Done
          </button>
        </div>
      ) : (
        <>
          <div className="mb-3 flex items-start gap-2.5 rounded-2xl bg-fill px-3.5 py-3">
            <Forward className="mt-0.5 h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink-2">
                Forwarding{' '}
                {message?.senderId === currentUserUid
                  ? 'your message'
                  : `a message from ${message?.senderName}`}
              </p>
              <p className="line-clamp-2 text-[13px] leading-snug text-ink-2">{message?.text}</p>
            </div>
          </div>

          <label className="mb-2 flex min-h-[46px] items-center gap-2.5 rounded-full bg-fill px-4">
            <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search chats"
              aria-label="Search chats to forward to"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-2"
            />
          </label>

          {error && <p role="alert" className="mb-3 rounded-xl bg-coral-soft px-3 py-2 text-sm text-coral-ink">{error}</p>}
          {rows.length === 0 ? (
            <p className="px-1 py-6 text-center text-[15px] text-ink-2">
              {query ? 'No chats match that.' : 'No other chats yet.'}
            </p>
          ) : (
            <ul className="-mx-1 max-h-[52vh] overflow-y-auto">
              {rows.map(({ id, title, subtitle, isGroup, photoURL, avatarId }) => {
                const busy = forwardingChatId === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      disabled={Boolean(forwardingChatId)}
                      onClick={() => void handlePick(id, title)}
                      data-forward-target={id}
                      className="gx-press flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors hover:bg-fill disabled:opacity-60"
                    >
                      {isGroup ? (
                        <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-brand-soft text-brand-strong">
                          <Users className="h-5 w-5" aria-hidden="true" />
                        </span>
                      ) : (
                        <UserAvatar
                          name={title}
                          photoURL={photoURL}
                          avatarId={avatarId}
                          size="md"
                          roundedClass="rounded-full"
                          fallbackClassName="bg-brand-fill text-on-brand"
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold text-ink">{title}</span>
                        <span className="block truncate text-[13px] text-ink-2">{subtitle}</span>
                      </span>
                      {busy ? (
                        <span className="text-[13px] font-medium text-ink-2">Sending…</span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </GlassSheet>
  );
};
