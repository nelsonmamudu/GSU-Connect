import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Plus,
  Radio,
  RefreshCw,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppUser } from '../../types';
import { UserAvatar } from '../UserAvatar';
import { Button } from '../ui/Button';
import { Chip, ChipRow } from '../ui/Chip';
import { SkeletonRows } from '../ui/DataState';
import { StateBlock } from '../ui/StateBlock';
import { resolveProfilesByIds } from '../../services/supabaseService';
import {
  allowSpeaker,
  audienceLabel,
  createLiveRoom,
  declineHand,
  endLiveRoom,
  fetchLiveRoom,
  fetchOpenLiveRooms,
  isLiveRoomOpen,
  liveRoomRoleFor,
  lowerHand,
  openLiveRoomSignalChannel,
  raiseHand,
  removeSpeaker,
  stopSpeaking,
  subscribeLiveRoom,
  subscribeLiveRooms,
  timeLeftLabel,
  type LiveRoom,
  type LiveRoomAudience,
  type LiveRoomSignalChannel,
} from '../../services/liveRooms';
import { AgoraConnection, describeAgoraError } from '../../services/agoraClient';
import { agoraChannelFor, fetchAgoraToken, isOffline } from '../../services/agoraToken';
import { OFFLINE_MESSAGE, requestErrorText } from '../../lib/requestError';
import { haptic } from '../../lib/haptics';

function nameFor(people: Record<string, AppUser>, uid: string, fallback = 'Student'): string {
  return people[uid]?.fullName || fallback;
}

/* ------------------------------------------------------------------ list */

const LiveRoomList: React.FC<{
  currentUser: AppUser;
  onOpen: (room: LiveRoom) => void;
  onStart: () => void;
}> = ({ currentUser, onOpen, onStart }) => {
  const [rooms, setRooms] = useState<LiveRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    if (isOffline()) {
      setLoading(false);
      setError(OFFLINE_MESSAGE);
      return () => {
        active = false;
      };
    }
    fetchOpenLiveRooms()
      .then((rows) => {
        if (!active) return;
        setRooms(rows);
        setNowMs(Date.now());
      })
      .catch((err) => {
        if (active) setError(requestErrorText(err, 'Could not load live rooms.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const unsubscribe = subscribeLiveRooms(() => setRetry((n) => n + 1));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [retry]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const openRooms = useMemo(() => rooms.filter((room) => isLiveRoomOpen(room, nowMs)), [rooms, nowMs]);

  return (
    <div className="space-y-3 px-4 pb-10">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[19px] font-bold text-ink">Live rooms</h2>
          <p className="text-[13px] text-ink-2">Audio only. Not recorded. Ends after 3 hours.</p>
        </div>
        <Button size="sm" onClick={onStart} aria-label="Start a room">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Start a room
        </Button>
      </div>

      <div className="rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)]">
        {loading && openRooms.length === 0 ? (
          <SkeletonRows label="Loading live rooms" rows={3} />
        ) : error && openRooms.length === 0 ? (
          <StateBlock
            kind="error"
            title="Could not load live rooms"
            body={error}
            actionLabel="Try again"
            onAction={() => setRetry((n) => n + 1)}
          />
        ) : openRooms.length === 0 ? (
          <StateBlock
            kind="empty"
            icon={Radio}
            title="No live rooms right now"
            body="Start a room for a study session, debate or gist night."
            actionLabel="Start a room"
            onAction={onStart}
          />
        ) : (
          <div className="divide-y divide-line/70">
            {openRooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => onOpen(room)}
                className="flex min-h-[84px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-sunken/60"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <Radio className="h-[20px] w-[20px]" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold text-ink">
                    {room.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[13px] text-ink-2">
                    Hosted by {room.hostName}
                  </span>
                  {room.topic ? (
                    <span className="mt-0.5 block truncate text-[13px] text-ink-3">{room.topic}</span>
                  ) : null}
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-3">
                    <span className="inline-flex items-center gap-1 font-semibold text-coral-ink">
                      <span className="h-1.5 w-1.5 rounded-full bg-coral-ink" aria-hidden="true" />
                      Live
                    </span>
                    <span>{timeLeftLabel(room.endsAt, nowMs)}</span>
                    <span>Audio only · Not recorded</span>
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="px-1 text-[12px] text-ink-3">
        Listeners can raise a hand. The host chooses who speaks. Rooms cannot be recorded or
        replayed.
      </p>
    </div>
  );
};

/* ---------------------------------------------------------------- create */

const LiveRoomCreate: React.FC<{
  currentUser: AppUser;
  onBack: () => void;
  onCreated: (room: LiveRoom) => void;
}> = ({ currentUser, onBack, onCreated }) => {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState<LiveRoomAudience>('everyone');
  const [allowHandRaise, setAllowHandRaise] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (busy) return;
    setError(null);
    if (!title.trim()) {
      setError('Add a room name.');
      return;
    }
    if (isOffline()) {
      setError(OFFLINE_MESSAGE);
      return;
    }
    setBusy(true);
    try {
      const room = await createLiveRoom(currentUser, {
        title,
        topic,
        audience,
        allowHandRaise,
      });
      onCreated(room);
    } catch (err) {
      setError(requestErrorText(err, 'Could not start the room.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 px-4 pb-10">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to live rooms"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink hover:bg-fill"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <h2 className="text-[19px] font-bold text-ink">Start a live room</h2>
      </div>

      <div className="space-y-4 rounded-[22px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--line)]">
        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-ink-2">Room name</span>
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            placeholder="Example: CSC 301 revision Q&A"
            className="min-h-[48px] w-full rounded-[14px] bg-fill px-4 text-[16px] text-ink outline-none placeholder:text-ink-3 focus-visible:ring-2 focus-visible:ring-focus"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-ink-2">Topic (optional)</span>
          <input
            type="text"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            maxLength={200}
            placeholder="What is this room about?"
            className="min-h-[48px] w-full rounded-[14px] bg-fill px-4 text-[16px] text-ink outline-none placeholder:text-ink-3 focus-visible:ring-2 focus-visible:ring-focus"
          />
        </label>

        <div className="space-y-1.5">
          <span className="text-[13px] font-semibold text-ink-2">Who can listen</span>
          <ChipRow label="Who can listen">
            {(['everyone', 'connections', 'department'] as LiveRoomAudience[]).map((value) => (
              <Chip
                key={value}
                active={audience === value}
                onClick={() => {
                  haptic('selection');
                  setAudience(value);
                }}
              >
                {audienceLabel(value)}
              </Chip>
            ))}
          </ChipRow>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={allowHandRaise}
          onClick={() => {
            haptic('selection');
            setAllowHandRaise((value) => !value);
          }}
          className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[16px] bg-fill px-4 py-3 text-left"
        >
          <span>
            <span className="block text-[15px] font-semibold text-ink">Allow hand raise</span>
            <span className="block text-[12px] text-ink-2">
              Listeners can ask to speak. You choose who gets the mic.
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              allowHandRaise ? 'bg-brand' : 'bg-ink-3/40'
            }`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-transform ${
                allowHandRaise ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
        </button>
      </div>

      <div className="rounded-[18px] bg-brand-subtle px-4 py-3 text-[13px] leading-snug text-brand-ink">
        Audio only. The room is never recorded, and it ends automatically after 3 hours.
      </div>

      {error ? (
        <div role="alert" className="rounded-[16px] bg-danger-bg px-4 py-3 text-[13px] text-danger">
          {error}
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" size="md" onClick={onBack}>
          Cancel
        </Button>
        <Button variant="primary" size="md" loading={busy} loadingLabel="Starting…" onClick={() => void submit()}>
          <Radio className="h-[18px] w-[18px]" aria-hidden="true" />
          Go live
        </Button>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ room */

const LiveRoomSession: React.FC<{
  currentUser: AppUser;
  roomId: string;
  initial: LiveRoom | null;
  onBack: () => void;
}> = ({ currentUser, roomId, initial, onBack }) => {
  const [room, setRoom] = useState<LiveRoom | null>(initial);
  const [loading, setLoading] = useState(!initial);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinRetry, setJoinRetry] = useState(0);
  const [connectionState, setConnectionState] = useState<'connected' | 'reconnecting' | 'disconnected'>('connected');
  const [micMuted, setMicMuted] = useState(false);
  const [mutedByHost, setMutedByHost] = useState(false);
  const [mutedSpeakers, setMutedSpeakers] = useState<Set<string>>(() => new Set());
  const [handBusy, setHandBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [people, setPeople] = useState<Record<string, AppUser>>({});

  const connectionRef = useRef<AgoraConnection | null>(null);
  const signalRef = useRef<LiveRoomSignalChannel | null>(null);
  const autoEndedRef = useRef(false);

  const role = room ? liveRoomRoleFor(room, currentUser.uid) : null;
  const ended = Boolean(room && !isLiveRoomOpen(room, nowMs));

  // Initial load and live updates from the row.
  useEffect(() => {
    let active = true;
    if (!initial) setLoading(true);
    setLoadError(null);
    if (isOffline()) {
      setLoading(false);
      setLoadError(OFFLINE_MESSAGE);
      return () => {
        active = false;
      };
    }
    fetchLiveRoom(roomId)
      .then((next) => {
        if (!active) return;
        setRoom(next);
        setNowMs(Date.now());
      })
      .catch((err) => {
        if (active) setLoadError(requestErrorText(err, 'Could not open this room.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const unsubscribe = subscribeLiveRoom(roomId, (next) => {
      setRoom(next);
      setNowMs(Date.now());
    });
    return () => {
      active = false;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, retry]);

  useEffect(() => {
    if (!room) return;
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [room?.id]);

  // The 3-hour limit: the host closes the row; listeners see it end locally.
  useEffect(() => {
    if (!room || !role || ended) return;
    const remaining = room.endsAt - Date.now();
    if (remaining <= 0) {
      if (autoEndedRef.current) return;
      autoEndedRef.current = true;
      if (role === 'host') {
        void endLiveRoom(roomId)
          .then((next) => setRoom(next))
          .catch(() => setRoom((prev) => (prev ? { ...prev, status: 'ended', endedAt: Date.now() } : prev)));
      } else {
        setRoom((prev) => (prev ? { ...prev, status: 'ended', endedAt: Date.now() } : prev));
      }
      return;
    }
    const timer = setTimeout(() => {
      if (autoEndedRef.current) return;
      autoEndedRef.current = true;
      if (role === 'host') {
        void endLiveRoom(roomId)
          .then((next) => setRoom(next))
          .catch(() => setRoom((prev) => (prev ? { ...prev, status: 'ended', endedAt: Date.now() } : prev)));
      } else {
        setRoom((prev) => (prev ? { ...prev, status: 'ended', endedAt: Date.now() } : prev));
      }
    }, remaining);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.endsAt, room?.status, role, roomId, ended]);

  // Names for speakers and raised hands.
  const peopleKey = room
    ? [room.hostId, ...room.speakers, ...room.raisedHands].join(',')
    : '';
  useEffect(() => {
    if (!room) return;
    const ids = Array.from(new Set([room.hostId, ...room.speakers, ...room.raisedHands])).filter(
      (id) => id && id !== currentUser.uid
    );
    if (ids.length === 0) return;
    let active = true;
    resolveProfilesByIds(ids)
      .then((map) => {
        if (!active) return;
        setPeople((prev) => ({ ...prev, ...map }));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peopleKey, currentUser.uid]);

  // Join Agora with the right role. A listener promoted to speaker (or back)
  // rejoins with a new token; the host is always a publisher.
  useEffect(() => {
    if (!room || !role || ended) return;
    let cancelled = false;
    const previous = connectionRef.current;
    connectionRef.current = null;
    if (previous) void previous.leave().catch(() => undefined);
    setJoinError(null);
    setActionError(null);
    setMicMuted(false);
    setMutedByHost(false);
    setJoining(true);
    setConnectionState('connected');

    const run = async () => {
      try {
        const tokenRole = role === 'listener' ? 'subscriber' : 'publisher';
        const token = await fetchAgoraToken(agoraChannelFor('live', roomId), tokenRole);
        if (cancelled) return;
        const conn = new AgoraConnection({
          profile: 'live',
          role: tokenRole,
          media: 'voice',
          appId: token.appId,
          channel: token.channel,
          token: token.token,
          uid: token.uid,
          onState: (state) => {
            if (cancelled || connectionRef.current !== conn) return;
            if (state === 'connected') setConnectionState('connected');
            else if (state === 'reconnecting' || state === 'disconnected') setConnectionState(state);
          },
          onTokenWillExpire: () => {
            void fetchAgoraToken(agoraChannelFor('live', roomId), tokenRole)
              .then((next) => conn.renewToken(next.token))
              .catch(() => undefined);
          },
        });
        connectionRef.current = conn;
        await conn.join();
        if (cancelled || connectionRef.current !== conn) {
          await conn.leave().catch(() => undefined);
          return;
        }
        setJoining(false);
      } catch (error) {
        if (cancelled) return;
        setJoining(false);
        setJoinError(describeAgoraError(error, 'live'));
      }
    };
    void run();

    return () => {
      cancelled = true;
      const conn = connectionRef.current;
      connectionRef.current = null;
      if (conn) void conn.leave().catch(() => undefined);
      setJoining(false);
    };
  }, [roomId, role, ended, joinRetry]);

  // Host mute signal. A speaker receives it for their own uid only.
  useEffect(() => {
    const channel = openLiveRoomSignalChannel(roomId, (uid, muted) => {
      if (uid !== currentUser.uid) return;
      setMutedByHost(muted);
      if (muted) setMicMuted(true);
      void connectionRef.current?.setMuted(muted).catch(() => undefined);
      if (!muted) setMicMuted(false);
    });
    signalRef.current = channel;
    return () => {
      channel.close();
      if (signalRef.current === channel) signalRef.current = null;
    };
  }, [roomId, currentUser.uid]);

  const applyRoom = (next: LiveRoom) => {
    setRoom(next);
    setNowMs(Date.now());
  };

  const runRoomAction = async (action: () => Promise<LiveRoom>) => {
    setActionError(null);
    try {
      const next = await action();
      applyRoom(next);
    } catch (err) {
      setActionError(requestErrorText(err, 'Could not update the room.'));
    }
  };

  const handleLeave = () => {
    const conn = connectionRef.current;
    connectionRef.current = null;
    if (conn) void conn.leave().catch(() => undefined);
    onBack();
  };

  const handleEndRoom = () => {
    haptic('warning');
    setActionError(null);
    void endLiveRoom(roomId)
      .then((next) => {
        applyRoom(next);
        handleLeave();
      })
      .catch((err) => setActionError(requestErrorText(err, 'Could not end the room.')));
  };

  const handleRaiseHand = async () => {
    if (!room || handBusy) return;
    setHandBusy(true);
    setActionError(null);
    haptic('light');
    try {
      const next = room.raisedHands.includes(currentUser.uid)
        ? await lowerHand(roomId, currentUser.uid)
        : await raiseHand(roomId, currentUser.uid);
      applyRoom(next);
    } catch (err) {
      setActionError(requestErrorText(err, 'Could not change your hand.'));
    } finally {
      setHandBusy(false);
    }
  };

  const handleAllow = (uid: string) => {
    haptic('light');
    void runRoomAction(() => allowSpeaker(roomId, uid));
  };

  const handleDecline = (uid: string) => {
    void runRoomAction(() => declineHand(roomId, uid));
  };

  const handleRemoveSpeaker = (uid: string) => {
    void runRoomAction(() => removeSpeaker(roomId, uid));
  };

  const handleStopSpeaking = () => {
    void runRoomAction(() => stopSpeaking(roomId, currentUser.uid));
  };

  const handleHostMute = (uid: string) => {
    const nextMuted = !mutedSpeakers.has(uid);
    signalRef.current?.sendMute(uid, nextMuted);
    setMutedSpeakers((prev) => {
      const next = new Set(prev);
      if (nextMuted) next.add(uid);
      else next.delete(uid);
      return next;
    });
  };

  const toggleMic = () => {
    if (mutedByHost) return;
    const next = !micMuted;
    setMicMuted(next);
    void connectionRef.current?.setMuted(next).catch(() => undefined);
  };

  if (!room && loading) {
    return (
      <div className="space-y-3 px-4 pb-10">
        <div className="rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)]">
          <SkeletonRows label="Loading live room" rows={3} />
        </div>
      </div>
    );
  }

  if (!room && loadError) {
    return (
      <div className="space-y-3 px-4 pb-10">
        <div className="rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)]">
          <StateBlock
            kind="error"
            title="Could not open this room"
            body={loadError}
            actionLabel="Try again"
            onAction={() => setRetry((n) => n + 1)}
          />
        </div>
        <Button variant="outline" size="md" full onClick={onBack}>
          Back to Live rooms
        </Button>
      </div>
    );
  }

  if (!room) return null;

  if (ended || room.status === 'ended') {
    return (
      <div className="space-y-4 px-4 pb-10">
        <div className="rounded-[22px] bg-surface shadow-[0_0_0_0.5px_var(--line)]">
          <StateBlock
            kind="empty"
            icon={Radio}
            title="Room ended"
            body="This room has ended. Rooms are not recorded, so there is no replay."
            actionLabel="Back to Live rooms"
            onAction={onBack}
          />
        </div>
      </div>
    );
  }

  const isHost = role === 'host';
  const isSpeaker = role === 'speaker';
  const isListener = role === 'listener';
  const hostAvatar = people[room.hostId];
  const handRaised = room.raisedHands.includes(currentUser.uid);
  const speakers = room.speakers.filter((uid) => uid !== room.hostId);
  const hands = room.raisedHands;

  return (
    <div className="space-y-3 px-4 pb-10">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={isHost ? handleEndRoom : handleLeave}
          aria-label={isHost ? 'End room and go back' : 'Leave quietly'}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink hover:bg-fill"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-coral-ink">
            Live room · Audio only
          </p>
          <h2 className="truncate text-[19px] font-bold text-ink">{room.title}</h2>
        </div>
      </div>

      <div className="rounded-[22px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--line)]">
        <div className="flex items-center gap-3">
          <UserAvatar
            name={room.hostName}
            photoURL={hostAvatar?.photoURL}
            size="lg"
            roundedClass="rounded-full"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-semibold text-ink">{room.hostName}</p>
            <p className="text-[13px] text-ink-2">Host</p>
          </div>
          <div className="text-right text-[12px] text-ink-3">
            <p className="font-semibold text-coral-ink">Live</p>
            <p>{timeLeftLabel(room.endsAt, nowMs)}</p>
          </div>
        </div>
        {room.topic ? <p className="mt-3 text-[14px] text-ink-2">{room.topic}</p> : null}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-3">
          <span>{audienceLabel(room.audience)}</span>
          <span>Never recorded</span>
          <span>{room.speakers.length + 1} speaking</span>
        </div>
      </div>

      {joining ? (
        <div role="status" className="rounded-[18px] bg-fill px-4 py-3 text-[13px] font-medium text-ink-2">
          {isListener ? 'Joining room audio…' : 'Starting your microphone…'}
        </div>
      ) : null}

      {connectionState !== 'connected' && !joining && !joinError ? (
        <div role="status" className="rounded-[18px] bg-warn-bg px-4 py-3 text-[13px] text-warn">
          Reconnecting to room audio…
        </div>
      ) : null}

      {joinError ? (
        <div className="rounded-[20px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--line)]">
          <p role="alert" className="text-[14px] leading-snug text-danger">
            {joinError}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setJoinRetry((n) => n + 1)}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
            {isSpeaker ? (
              <Button variant="outline" size="sm" onClick={handleStopSpeaking}>
                Listen only
              </Button>
            ) : null}
            {isHost ? (
              <Button variant="danger" size="sm" onClick={handleEndRoom}>
                End room
              </Button>
            ) : null}
            {isListener ? (
              <Button variant="outline" size="sm" onClick={handleLeave}>
                Leave quietly
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {isListener ? (
        <div className="rounded-[22px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--line)]">
          <p className="text-[15px] font-semibold text-ink">
            {handRaised ? 'Your hand is up' : 'You are listening'}
          </p>
          <p className="mt-1 text-[13px] leading-snug text-ink-2">
            {handRaised
              ? 'The host can allow you to speak. Stay on this screen.'
              : room.allowHandRaise
                ? 'Raise your hand if you want to speak.'
                : 'Hand raise is off in this room.'}
          </p>
          {room.allowHandRaise ? (
            <div className="mt-3">
              <Button
                variant={handRaised ? 'outline' : 'secondary'}
                size="md"
                full
                loading={handBusy}
                loadingLabel={handRaised ? 'Lowering…' : 'Raising…'}
                onClick={() => void handleRaiseHand()}
              >
                <UserPlus className="h-[18px] w-[18px]" aria-hidden="true" />
                {handRaised ? 'Lower hand' : 'Raise hand'}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {isSpeaker ? (
        <div className="rounded-[22px] bg-brand-subtle p-4">
          <p className="text-[15px] font-semibold text-brand-ink">
            The host allowed you to speak
          </p>
          <p className="mt-1 text-[13px] leading-snug text-brand-ink">
            {mutedByHost ? 'The host muted your mic.' : 'Your mic is on. You can go back to listening at any time.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={toggleMic}
              disabled={mutedByHost}
              aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
              aria-pressed={micMuted}
            >
              {micMuted ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
              {micMuted ? 'Unmute' : 'Mute mic'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleStopSpeaking}>
              Listen only
            </Button>
          </div>
        </div>
      ) : null}

      {isHost ? (
        <div className="space-y-3 rounded-[22px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--line)]">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-brand">
              {micMuted ? (
                <MicOff className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Mic className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ink">Host tools</p>
              <p className="text-[12px] text-ink-2">
                {micMuted ? 'Your mic is muted' : 'Your mic is on'}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleMic}
              aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
              aria-pressed={micMuted}
            >
              {micMuted ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
              {micMuted ? 'Unmute' : 'Mute'}
            </Button>
          </div>

          <div>
            <p className="text-[13px] font-semibold text-ink-2">Raised hands</p>
            {hands.length === 0 ? (
              <p className="mt-1 text-[13px] text-ink-3">No raised hands.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {hands.map((uid) => (
                  <li
                    key={uid}
                    className="flex min-h-[52px] items-center gap-2 rounded-[16px] bg-fill px-3 py-2"
                  >
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">
                      {uid === currentUser.uid ? 'You' : nameFor(people, uid)}
                    </span>
                    <Button variant="secondary" size="sm" onClick={() => handleAllow(uid)}>
                      Allow
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDecline(uid)}>
                      Decline
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="text-[13px] font-semibold text-ink-2">Speakers</p>
            {speakers.length === 0 ? (
              <p className="mt-1 text-[13px] text-ink-3">No speakers yet. Allow a raised hand.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {speakers.map((uid) => {
                  const muted = mutedSpeakers.has(uid);
                  return (
                    <li
                      key={uid}
                      className="flex min-h-[52px] items-center gap-2 rounded-[16px] bg-fill px-3 py-2"
                    >
                      <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">
                        {nameFor(people, uid, 'Speaker')}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleHostMute(uid)}
                        aria-label={muted ? `Unmute ${nameFor(people, uid, 'speaker')}` : `Mute ${nameFor(people, uid, 'speaker')}`}
                        aria-pressed={muted}
                      >
                        {muted ? (
                          <VolumeX className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        )}
                        {muted ? 'Unmute' : 'Mute'}
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => handleRemoveSpeaker(uid)}>
                        Remove
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Button variant="dangerSolid" size="md" full onClick={handleEndRoom}>
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
            End room for everyone
          </Button>
        </div>
      ) : null}

      {actionError ? (
        <div role="alert" className="rounded-[16px] bg-danger-bg px-4 py-3 text-[13px] text-danger">
          {actionError}
        </div>
      ) : null}

      {!isHost ? (
        <div className="rounded-[18px] bg-surface px-4 py-3 shadow-[0_0_0_0.5px_var(--line)]">
          <Button variant="outline" size="md" full onClick={handleLeave}>
            Leave quietly
          </Button>
        </div>
      ) : null}

      <p className="flex items-center justify-center gap-1.5 px-1 text-center text-[12px] text-ink-3">
        <Users className="h-3.5 w-3.5" aria-hidden="true" />
        Rooms are not recorded. This room ends automatically after 3 hours.
      </p>
    </div>
  );
};

/* ---------------------------------------------------------------- facade */

type LiveRoomsViewState =
  | { kind: 'list' }
  | { kind: 'create' }
  | { kind: 'room'; roomId: string; initial: LiveRoom | null };

export const LiveRoomsView: React.FC<{ currentUser: AppUser }> = ({ currentUser }) => {
  const [view, setView] = useState<LiveRoomsViewState>({ kind: 'list' });

  if (view.kind === 'create') {
    return (
      <LiveRoomCreate
        currentUser={currentUser}
        onBack={() => setView({ kind: 'list' })}
        onCreated={(room) => setView({ kind: 'room', roomId: room.id, initial: room })}
      />
    );
  }

  if (view.kind === 'room') {
    return (
      <LiveRoomSession
        currentUser={currentUser}
        roomId={view.roomId}
        initial={view.initial}
        onBack={() => setView({ kind: 'list' })}
      />
    );
  }

  return (
    <LiveRoomList
      currentUser={currentUser}
      onOpen={(room) => setView({ kind: 'room', roomId: room.id, initial: room })}
      onStart={() => setView({ kind: 'create' })}
    />
  );
};
