import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Contact,
  FileText,
  Image as ImageIcon,
  Mic,
  Search,
  Star,
  X,
} from 'lucide-react';
import { formatDateTime, StarredMessage } from '../types';
import { RoleBadge } from './RoleBadge';
import { OverlayPortal } from './ui/OverlayPortal';

interface StarredMessagesModalProps {
  starredMessages: StarredMessage[];
  onClose: () => void;
  onJumpToMessage: (chatId: string, messageId: string) => void;
  onUnstar: (messageId: string) => Promise<void> | void;
}

export const StarredMessagesModal: React.FC<StarredMessagesModalProps> = ({
  starredMessages,
  onClose,
  onJumpToMessage,
  onUnstar,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return starredMessages;
    return starredMessages.filter(
      (item) =>
        item.text.toLowerCase().includes(q) ||
        item.senderName.toLowerCase().includes(q) ||
        item.chatName.toLowerCase().includes(q) ||
        (item.fileName || '').toLowerCase().includes(q) ||
        (item.eventTitle || '').toLowerCase().includes(q) ||
        (item.pollQuestion || '').toLowerCase().includes(q)
    );
  }, [starredMessages, searchQuery]);

  const handleUnstar = async (messageId: string) => {
    if (busyId === messageId) return;
    setBusyId(messageId);
    try {
      await onUnstar(messageId);
    } finally {
      setBusyId(null);
    }
  };

  const renderTypeIcon = (type: StarredMessage['messageType']) => {
    switch (type) {
      case 'voice':
        return <Mic className="w-3.5 h-3.5 text-brand shrink-0" />;
      case 'poll':
        return <BarChart3 className="w-3.5 h-3.5 text-brand shrink-0" />;
      case 'image':
        return <ImageIcon className="w-3.5 h-3.5 text-info shrink-0" />;
      case 'document':
        return <FileText className="w-3.5 h-3.5 text-info shrink-0" />;
      case 'event':
        return <CalendarDays className="w-3.5 h-3.5 text-warn shrink-0" />;
      case 'contact':
        return <Contact className="w-3.5 h-3.5 text-info shrink-0" />;
      default:
        return null;
    }
  };

  return (
    <OverlayPortal>
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Starred Messages"
      className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg max-h-[88dvh] flex flex-col bg-surface gx-sheet-enter rounded-t-[40px] sm:rounded-[32px] border border-line shadow-overlay overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-gold-soft text-gold-ink flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 fill-current" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-ink truncate">
                Starred Messages
              </h3>
              <p className="text-xs text-ink-muted tabular-nums">
                {starredMessages.length === 0
                  ? 'No saved messages yet'
                  : `${starredMessages.length.toLocaleString('en-GB')} saved ${
                      starredMessages.length === 1 ? 'message' : 'messages'
                    }`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close starred messages"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-line">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search starred messages..."
              className="min-h-[44px] w-full rounded-full border border-line bg-sunken pl-10 pr-10 text-[15px] text-ink placeholder:text-ink-3 focus:border-focus focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear starred search"
                className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink-soft cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-sunken">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-sunken text-ink-muted flex items-center justify-center mx-auto">
                <Star className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-ink-soft">
                {starredMessages.length === 0 ? 'No starred messages yet' : 'No matching saved messages'}
              </p>
              <p className="text-xs text-ink-muted max-w-xs mx-auto leading-relaxed">
                {starredMessages.length === 0
                  ? 'Tap Star on any note, timetable reminder, or announcement in a chat to bookmark it here.'
                  : 'Try another keyword or clear your search filter.'}
              </p>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.messageId}
                className="glass-panel p-4 space-y-2.5 shadow-resting"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-ink truncate">
                        {item.senderName}
                      </span>
                      <RoleBadge role={item.senderRole} />
                      <span aria-hidden="true" className="text-xs text-ink-muted">
                        ·
                      </span>
                      <span className="text-xs font-medium text-brand truncate">
                        {item.chatName}
                      </span>
                    </div>
                    <p className="text-[12px] font-mono text-ink-muted mt-0.5 tabular-nums">
                      {formatDateTime(item.messageCreatedAt || item.starredAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === item.messageId}
                    onClick={() => handleUnstar(item.messageId)}
                    title="Remove from Starred Messages"
                    aria-label="Remove star"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-gold-ink transition-colors hover:bg-gold-soft disabled:opacity-50"
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>

                <div className="flex items-start gap-2 text-sm text-ink dark:text-ink-soft leading-relaxed">
                  <span className="mt-1">{renderTypeIcon(item.messageType)}</span>
                  <p className="whitespace-pre-wrap break-words flex-1 min-w-0">{item.text}</p>
                </div>

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onJumpToMessage(item.chatId, item.messageId)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-soft px-4 text-[13px] font-semibold text-brand-ink transition-colors"
                  >
                    <span>Jump to conversation</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
    </OverlayPortal>
  );
};
