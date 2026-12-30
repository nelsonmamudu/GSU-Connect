import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { DsPhone as Phone } from '../system/icons';
import {
  fetchRecentCallHistory,
  onSyncSignal,
  resolveProfilesByIds,
  type CallHistoryEntry,
} from '../../services/supabaseService';
import {
  type AppUser,
  formatCallLogDuration,
  formatShortTime,
} from '../../types';
import { UserAvatar } from '../UserAvatar';
import { GlassSegmented, GlassSheet } from '../ui/Glass';
import { SkeletonRows } from '../ui/DataState';
import { StateBlock } from '../ui/StateBlock';
import { haptic } from '../../lib/haptics';
import { requestErrorText } from '../../lib/requestError';

export interface CallsSheetProps {
  open: boolean;
  currentUser: AppUser;
  onClose: () => void;
  canCall: boolean;
  onCall?: (target: AppUser) => Promise<void> | void;
  onOpenDm: (target: AppUser) => Promise<void> | void;
}

export const CallsSheet: React.FC<CallsSheetProps> = ({
  open,
  currentUser,
  onClose,
  canCall,
  onCall,
  onOpenDm,
}) => {
  const [filter, setFilter] = useState<'all' | 'missed'>('all');
  const [entries, setEntries] = useState<CallHistoryEntry[]>([]);
  const [peers, setPeers] = useState<Record<string, AppUser>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [busyPeerId, setBusyPeerId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const rows = await fetchRecentCallHistory(currentUser.uid);
        if (!active) return;
        setEntries(rows);
        const peerIds = Array.from(
          new Set(
            rows.map((r) => (r.callerId === currentUser.uid ? r.receiverId : r.callerId)),
          ),
        ).filter(Boolean);
        if (peerIds.length > 0) {
          const profiles = await resolveProfilesByIds(peerIds);
          if (active) setPeers(profiles);
        }
      } catch (err) {
        if (active) {
          setError(requestErrorText(err, 'Could not load call history.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    const unsubscribe = onSyncSignal(['calls'], () => void load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [open, currentUser.uid, retryNonce]);

  const isMissedEntry = (entry: CallHistoryEntry) =>
    entry.status === 'missed' ||
    (entry.callerId !== currentUser.uid && entry.durationSec === 0 && entry.status !== 'ringing');

  const visible = entries.filter((entry) => (filter === 'all' ? true : isMissedEntry(entry)));

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Calls"
      subtitle={canCall ? 'Tap a name to message, or the phone to call back' : 'Recent voice calls'}
    >
      <div className="space-y-3">
        <GlassSegmented
          value={filter}
          onChange={(next) => {
            haptic('selection');
            setFilter(next);
          }}
          label="Filter call history"
          items={[
            { key: 'all', label: 'All', count: entries.length || undefined },
            { key: 'missed', label: 'Missed', count: entries.filter(isMissedEntry).length || undefined },
          ]}
        />

        {loading && entries.length === 0 ? (
          <SkeletonRows label="Loading calls" rows={4} />
        ) : error && entries.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock
              kind="error"
              title="Could not load calls"
              body={error}
              actionLabel="Try again"
              onAction={() => setRetryNonce((n) => n + 1)}
            />
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock
              kind="empty"
              icon={Phone}
              title={filter === 'missed' ? 'No missed calls' : 'No calls yet'}
              body={
                filter === 'missed'
                  ? 'You have answered every call.'
                  : 'Voice calls with classmates and staff will appear here.'
              }
            />
          </div>
        ) : (
          <div className="ds-sep-list overflow-hidden rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)]">
            {visible.map((entry) => {
              const outgoing = entry.callerId === currentUser.uid;
              const peerId = outgoing ? entry.receiverId : entry.callerId;
              const peer = peers[peerId];
              const missed = isMissedEntry(entry);
              const statusLabel =
                entry.status === 'ringing'
                  ? outgoing
                    ? 'Ringing…'
                    : 'Incoming call'
                  : entry.durationSec > 0
                    ? `${outgoing ? 'Outgoing' : 'Incoming'} · ${formatCallLogDuration(entry.durationSec)}`
                    : outgoing
                      ? entry.status === 'declined'
                        ? 'Declined'
                        : 'Cancelled'
                      : 'Missed call';
              return (
                <div key={entry.id} className="flex min-h-[72px] items-center gap-3 px-4 py-2.5">
                  <button
                    type="button"
                    disabled={!peer || busyPeerId === peerId}
                    onClick={() => {
                      if (peer) void onOpenDm(peer);
                    }}
                    className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left disabled:opacity-60"
                  >
                    <UserAvatar
                      name={peer?.fullName || 'GSU Member'}
                      photoURL={peer?.photoURL}
                      avatarId={peer?.avatarId}
                      size="lg"
                      roundedClass="rounded-full"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-semibold text-ink">
                        {peer?.fullName || 'Loading…'}
                      </span>
                      <span
                        className={`mt-0.5 flex items-center gap-1 text-[13px] font-medium ${
                          missed ? 'text-coral-ink' : 'text-ink-2'
                        }`}
                      >
                        {outgoing ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span className="truncate">{statusLabel}</span>
                      </span>
                    </span>
                  </button>
                  <span className="shrink-0 text-[12px] tabular-nums text-ink-3">
                    {formatShortTime(entry.createdAt)}
                  </span>
                  {canCall && onCall && (
                    <button
                      type="button"
                      disabled={!peer || busyPeerId === peerId}
                      onClick={async () => {
                        if (!peer) return;
                        haptic('light');
                        setBusyPeerId(peerId);
                        try {
                          await onCall(peer);
                        } finally {
                          setBusyPeerId(null);
                        }
                      }}
                      aria-label={`Call ${peer?.fullName || 'back'}`}
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand disabled:opacity-50"
                    >
                      <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </GlassSheet>
  );
};
