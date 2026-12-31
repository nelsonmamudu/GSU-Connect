import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Phone,
  PhoneIncoming,
  PhoneOff,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { toMillis, type AppUser, type CallLogOutcome, type VoiceCallSession } from '../../types';
import {
  createCallSession,
  logVoiceCallMessage,
  subscribeToVoiceCall,
  updateCallSession,
} from '../../services/supabaseService';
import { AgoraConnection, describeAgoraError, formatCallDuration } from '../../services/agoraClient';
import { decodeCallSignal, fetchAgoraToken, isOffline } from '../../services/agoraToken';
import { UserAvatar } from '../UserAvatar';
import { Button } from '../ui/Button';
import { OverlayPortal } from '../ui/OverlayPortal';
import { OFFLINE_MESSAGE, requestErrorText } from '../../lib/requestError';
import { haptic } from '../../lib/haptics';

export interface CallStartRequest {
  nonce: number;
  target: AppUser;
  video: boolean;
}

interface CallsManagerProps {
  currentUser: AppUser;
  incomingCalls: VoiceCallSession[];
  startRequest: CallStartRequest | null;
  onStartHandled: () => void;
}

type CallPhase = 'incoming' | 'outgoing' | 'connecting' | 'connected' | 'ended' | 'failed';

interface ActiveCall {
  id: string | null;
  session: VoiceCallSession | null;
  peerId: string;
  peerName: string;
  peerAvatar?: string;
  peerDepartment: string;
  isCaller: boolean;
  video: boolean;
  phase: CallPhase;
  message: string;
  durationSec: number;
}

const RING_TIMEOUT_MS = 45_000;
const ENDED_AUTO_CLOSE_MS = 3_500;

function resolveAvatar(
  session: VoiceCallSession | null,
  isCaller: boolean
): { photoURL?: string; avatarId?: string } {
  return isCaller
    ? { photoURL: session?.receiverAvatar, avatarId: undefined }
    : { photoURL: session?.callerAvatar, avatarId: undefined };
}

export const CallsManager: React.FC<CallsManagerProps> = ({
  currentUser,
  incomingCalls,
  startRequest,
  onStartHandled,
}) => {
  const [active, setActive] = useState<ActiveCall | null>(null);
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [remoteHasVideo, setRemoteHasVideo] = useState(false);
  const [agoraState, setAgoraState] = useState<'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeRef = useRef<ActiveCall | null>(null);
  const connectionRef = useRef<AgoraConnection | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const acceptedAtRef = useRef<number | null>(null);
  const finishingRef = useRef(false);
  const handledIncomingRef = useRef<Set<string>>(new Set());
  const ringTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastStartNonceRef = useRef(0);
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const localVideoRef = useRef<HTMLDivElement | null>(null);
  const remoteVideoRef = useRef<HTMLDivElement | null>(null);

  const updateActive = (patch: Partial<ActiveCall>) => {
    const prev = activeRef.current;
    if (!prev) return;
    const next = { ...prev, ...patch };
    activeRef.current = next;
    setActive(next);
  };

  const clearTimers = () => {
    if (ringTimerRef.current) {
      clearTimeout(ringTimerRef.current);
      ringTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const leaveMedia = () => {
    const conn = connectionRef.current;
    connectionRef.current = null;
    if (conn) void conn.leave().catch(() => undefined);
  };

  const resetControls = () => {
    setMuted(false);
    setSpeakerOn(true);
    setCameraOn(false);
    setRemoteHasVideo(false);
    setAgoraState('idle');
    setElapsedSec(0);
    setActionError(null);
  };

  const dismiss = () => {
    clearTimers();
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;
    leaveMedia();
    finishingRef.current = false;
    acceptedAtRef.current = null;
    activeRef.current = null;
    setActive(null);
    resetControls();
  };

  const showEnded = (message: string, durationSec = 0, autoClose = true) => {
    clearTimers();
    leaveMedia();
    updateActive({ phase: 'ended', message, durationSec });
    if (autoClose) {
      closeTimerRef.current = setTimeout(() => dismiss(), ENDED_AUTO_CLOSE_MS);
    }
  };

  const showFailed = (message: string) => {
    clearTimers();
    leaveMedia();
    updateActive({ phase: 'failed', message });
  };

  const logCall = (session: VoiceCallSession | null, outcome: CallLogOutcome, durationSec: number) => {
    if (!session) return;
    const user = currentUserRef.current;
    void logVoiceCallMessage({
      callId: session.id,
      dmChatId: session.dmChatId,
      peerId: session.callerId === user.uid ? session.receiverId : session.callerId,
      actor: user,
      outcome,
      durationSec,
    }).catch(() => undefined);
  };

  const currentDuration = () =>
    acceptedAtRef.current ? Math.max(0, Math.round((Date.now() - acceptedAtRef.current) / 1000)) : 0;

  const finishFromRemote = (session: VoiceCallSession) => {
    const activeNow = activeRef.current;
    if (!activeNow || activeNow.id !== session.id || finishingRef.current) return;
    finishingRef.current = true;
    clearTimers();
    const duration = currentDuration();
    const message =
      session.status === 'declined'
        ? 'Call declined'
        : session.status === 'missed'
          ? 'No answer'
          : 'Call ended';
    showEnded(message, duration);
  };

  const handleCallUpdate = (session: VoiceCallSession) => {
    const activeNow = activeRef.current;
    if (!activeNow || activeNow.id !== session.id) return;
    if (session.status === 'accepted') {
      if (!acceptedAtRef.current) acceptedAtRef.current = Date.now();
      if (ringTimerRef.current) {
        clearTimeout(ringTimerRef.current);
        ringTimerRef.current = null;
      }
      if (activeNow.isCaller && (activeNow.phase === 'outgoing' || activeNow.phase === 'connecting')) {
        updateActive({ phase: 'connected' });
      }
      return;
    }
    if (session.status === 'declined' || session.status === 'missed' || session.status === 'ended') {
      finishFromRemote(session);
    }
  };

  const subscribeCall = (callId: string) => {
    unsubscribeRef.current?.();
    unsubscribeRef.current = subscribeToVoiceCall(callId, {
      onCallUpdate: (session) => handleCallUpdateRef.current(session),
    });
  };
  // Stable indirection so a subscription created in an older render always sees
  // the latest handler without being torn down on every state change.
  const handleCallUpdateRef = useRef(handleCallUpdate);
  handleCallUpdateRef.current = handleCallUpdate;

  const joinCallMedia = async (session: VoiceCallSession, video: boolean): Promise<AgoraConnection> => {
    const meta = decodeCallSignal(session.offer);
    const channel = meta?.channel || `call_${session.id.replace(/-/g, '')}`;
    const token = await fetchAgoraToken(channel, 'publisher');
    const conn = new AgoraConnection({
      profile: 'rtc',
      role: 'publisher',
      media: video ? 'video' : 'voice',
      appId: token.appId,
      channel,
      token: token.token,
      uid: token.uid,
      onState: (state) => {
        if (connectionRef.current === conn) setAgoraState(state);
      },
      onRemoteVideo: (hasVideo) => {
        if (connectionRef.current === conn) setRemoteHasVideo(hasVideo);
      },
      onTokenWillExpire: () => {
        void fetchAgoraToken(channel, 'publisher')
          .then((next) => conn.renewToken(next.token))
          .catch(() => undefined);
      },
    });
    connectionRef.current = conn;
    conn.setLocalVideoElement(localVideoRef.current);
    conn.setRemoteVideoElement(remoteVideoRef.current);
    try {
      await conn.join();
    } catch (error) {
      if (connectionRef.current === conn) connectionRef.current = null;
      void conn.leave().catch(() => undefined);
      throw error;
    }
    return conn;
  };

  const startOutgoing = async (target: AppUser, video: boolean) => {
    if (activeRef.current) return;
    finishingRef.current = false;
    acceptedAtRef.current = null;
    setActionError(null);
    setMuted(false);
    setSpeakerOn(true);
    setCameraOn(video);
    setRemoteHasVideo(false);
    setElapsedSec(0);
    setAgoraState('idle');

    if (isOffline()) {
      activeRef.current = {
        id: null,
        session: null,
        peerId: target.uid,
        peerName: target.fullName || 'GSU Member',
        peerAvatar: target.photoURL,
        peerDepartment: target.department || '',
        isCaller: true,
        video,
        phase: 'failed',
        message: OFFLINE_MESSAGE,
        durationSec: 0,
      };
      setActive(activeRef.current);
      return;
    }

    let session: VoiceCallSession;
    try {
      session = await createCallSession(currentUserRef.current, target, { video });
    } catch (error) {
      activeRef.current = {
        id: null,
        session: null,
        peerId: target.uid,
        peerName: target.fullName || 'GSU Member',
        peerAvatar: target.photoURL,
        peerDepartment: target.department || '',
        isCaller: true,
        video,
        phase: 'failed',
        message: requestErrorText(error, 'Could not start the call.'),
        durationSec: 0,
      };
      setActive(activeRef.current);
      return;
    }

    activeRef.current = {
      id: session.id,
      session,
      peerId: target.uid,
      peerName: target.fullName || session.receiverName || 'GSU Member',
      peerAvatar: target.photoURL,
      peerDepartment: target.department || session.receiverDepartment || '',
      isCaller: true,
      video,
      phase: 'outgoing',
      message: 'Ringing…',
      durationSec: 0,
    };
    setActive(activeRef.current);
    subscribeCall(session.id);

    ringTimerRef.current = setTimeout(() => {
      const activeNow = activeRef.current;
      if (!activeNow || activeNow.id !== session.id || activeNow.phase !== 'outgoing') return;
      finishingRef.current = true;
      void updateCallSession(session.id, { status: 'missed' }).catch(() => undefined);
      logCall(session, 'missed', 0);
      showEnded('No answer', 0);
    }, RING_TIMEOUT_MS);

    try {
      await joinCallMedia(session, video);
      const activeNow = activeRef.current;
      if (!activeNow || activeNow.id !== session.id || finishingRef.current) {
        leaveMedia();
      }
    } catch (error) {
      const activeNow = activeRef.current;
      if (!activeNow || activeNow.id !== session.id) return;
      finishingRef.current = true;
      clearTimers();
      void updateCallSession(session.id, { status: 'ended' }).catch(() => undefined);
      logCall(session, 'cancelled', 0);
      showFailed(describeAgoraError(error, video ? 'video' : 'voice'));
    }
  };

  const openIncoming = (session: VoiceCallSession) => {
    if (activeRef.current) return;
    finishingRef.current = false;
    acceptedAtRef.current = null;
    const meta = decodeCallSignal(session.offer);
    const video = meta?.video === true;
    setMuted(false);
    setSpeakerOn(true);
    setCameraOn(video);
    setRemoteHasVideo(false);
    setElapsedSec(0);
    setAgoraState('idle');
    setActionError(null);
    activeRef.current = {
      id: session.id,
      session,
      peerId: session.callerId,
      peerName: session.callerName || 'GSU Member',
      peerAvatar: session.callerAvatar,
      peerDepartment: session.callerDepartment || '',
      isCaller: false,
      video,
      phase: 'incoming',
      message: 'Incoming call',
      durationSec: 0,
    };
    setActive(activeRef.current);
    subscribeCall(session.id);
  };

  const acceptIncoming = async () => {
    const activeNow = activeRef.current;
    if (!activeNow?.session || activeNow.phase !== 'incoming') return;
    const session = activeNow.session;
    const video = activeNow.video;
    finishingRef.current = false;
    acceptedAtRef.current = Date.now();
    updateActive({ phase: 'connecting' });
    try {
      await updateCallSession(session.id, { status: 'accepted', setAcceptedAt: true });
    } catch {
      finishingRef.current = true;
      showFailed('This call is no longer available.');
      return;
    }
    try {
      await joinCallMedia(session, video);
      const still = activeRef.current;
      if (still && still.id === session.id && !finishingRef.current) {
        updateActive({ phase: 'connected' });
        setAgoraState('connected');
      } else {
        leaveMedia();
      }
    } catch (error) {
      const still = activeRef.current;
      if (!still || still.id !== session.id) return;
      finishingRef.current = true;
      void updateCallSession(session.id, { status: 'ended' }).catch(() => undefined);
      logCall(session, 'cancelled', 0);
      showFailed(describeAgoraError(error, video ? 'video' : 'voice'));
    }
  };

  const declineIncoming = () => {
    const activeNow = activeRef.current;
    if (!activeNow?.session || activeNow.phase !== 'incoming') return;
    if (finishingRef.current) return;
    finishingRef.current = true;
    haptic('warning');
    void updateCallSession(activeNow.session.id, { status: 'declined' }).catch(() => undefined);
    logCall(activeNow.session, 'declined', 0);
    showEnded('Call declined', 0);
  };

  const endLocal = (outcome: CallLogOutcome) => {
    const activeNow = activeRef.current;
    if (!activeNow || finishingRef.current) return;
    finishingRef.current = true;
    clearTimers();
    const duration = currentDuration();
    const status =
      outcome === 'declined' ? 'declined' : outcome === 'missed' ? 'missed' : 'ended';
    if (activeNow.id) {
      void updateCallSession(activeNow.id, { status }).catch(() => undefined);
      logCall(activeNow.session, outcome, duration);
    }
    leaveMedia();
    const message =
      outcome === 'completed'
        ? 'Call ended'
        : outcome === 'declined'
          ? 'Call declined'
          : outcome === 'missed'
            ? 'No answer'
            : 'Call cancelled';
    showEnded(message, duration);
  };

  const hangUp = () => {
    const activeNow = activeRef.current;
    if (!activeNow) return;
    haptic('warning');
    if (activeNow.phase === 'incoming') {
      declineIncoming();
      return;
    }
    endLocal(acceptedAtRef.current ? 'completed' : 'cancelled');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    void connectionRef.current?.setMuted(next).catch(() => undefined);
  };

  const toggleSpeaker = () => {
    const next = !speakerOn;
    setSpeakerOn(next);
    connectionRef.current?.setSpeaker(next);
  };

  const toggleCamera = async () => {
    const activeNow = activeRef.current;
    if (!activeNow) return;
    const next = !cameraOn;
    setActionError(null);
    try {
      await connectionRef.current?.setCameraEnabled(next);
      setCameraOn(next);
      if (next) updateActive({ video: true });
    } catch (error) {
      setActionError(describeAgoraError(error, 'video'));
    }
  };

  const switchCamera = async () => {
    setActionError(null);
    try {
      const switched = await connectionRef.current?.switchCamera();
      if (switched === false) setActionError('No second camera was found.');
    } catch (error) {
      setActionError(describeAgoraError(error, 'video'));
    }
  };

  useEffect(() => {
    if (!startRequest || startRequest.nonce === lastStartNonceRef.current) return;
    lastStartNonceRef.current = startRequest.nonce;
    void startOutgoing(startRequest.target, startRequest.video);
    onStartHandled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startRequest, onStartHandled]);

  useEffect(() => {
    if (activeRef.current) return;
    const now = Date.now();
    const createdAtOf = (call: VoiceCallSession) => toMillis(call.createdAt);
    const candidate = incomingCalls
      .filter(
        (call) =>
          call.receiverId === currentUser.uid &&
          call.status === 'ringing' &&
          !handledIncomingRef.current.has(call.id) &&
          now - createdAtOf(call) < 60_000
      )
      .sort((a, b) => createdAtOf(b) - createdAtOf(a))[0];
    if (!candidate) return;
    handledIncomingRef.current.add(candidate.id);
    openIncoming(candidate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingCalls, currentUser.uid]);

  useEffect(() => {
    if (active?.phase !== 'connected') {
      setElapsedSec(0);
      return;
    }
    const tick = () => setElapsedSec(currentDuration());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.phase]);

  useEffect(() => {
    connectionRef.current?.setLocalVideoElement(localVideoRef.current);
    connectionRef.current?.setRemoteVideoElement(remoteVideoRef.current);
  }, [active?.phase, active?.video, cameraOn, remoteHasVideo]);

  useEffect(() => {
    return () => {
      clearTimers();
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      leaveMedia();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!active) return null;

  const avatar = resolveAvatar(active.session, active.isCaller);
  const isVideoMode = active.video || cameraOn || remoteHasVideo;
  const statusLine =
    active.phase === 'outgoing'
      ? 'Ringing…'
      : active.phase === 'connecting'
        ? 'Connecting…'
        : active.phase === 'connected'
          ? agoraState === 'reconnecting' || agoraState === 'disconnected'
            ? 'Reconnecting…'
            : formatCallDuration(elapsedSec)
          : '';

  return (
    <OverlayPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          active.phase === 'incoming'
            ? 'Incoming call'
            : active.phase === 'failed'
              ? 'Call failed'
              : active.phase === 'ended'
                ? active.message
                : active.video
                  ? 'Video call'
                  : 'Voice call'
        }
        className="fixed inset-0 z-[85] flex flex-col overflow-hidden bg-[#0b1512] text-white"
        style={{
          paddingTop: 'max(16px, env(safe-area-inset-top, 0px))',
          paddingBottom: 'max(20px, env(safe-area-inset-bottom, 0px))',
        }}
      >
        {active.phase === 'incoming' ? (
          <div className="flex flex-1 flex-col items-center justify-between px-6 py-6 text-center">
            <div className="space-y-2 pt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold text-white/80">
                <PhoneIncoming className="h-3.5 w-3.5" aria-hidden="true" />
                {active.video ? 'Incoming video call' : 'Incoming voice call'}
              </span>
              <div className="flex justify-center pt-4">
                <UserAvatar
                  name={active.peerName}
                  photoURL={active.peerAvatar}
                  size="2xl"
                  roundedClass="rounded-full"
                  fallbackClassName="bg-white/15 text-white"
                />
              </div>
              <h2 className="text-[24px] font-bold leading-tight text-white">{active.peerName}</h2>
              {active.peerDepartment ? (
                <p className="text-[14px] text-white/70">{active.peerDepartment}</p>
              ) : null}
              <p className="pt-1 text-[13px] text-white/60">Not recorded</p>
            </div>
            <div className="grid w-full max-w-[360px] grid-cols-2 gap-3">
              <Button
                variant="dangerSolid"
                size="lg"
                full
                onClick={declineIncoming}
                aria-label="Decline call"
              >
                <PhoneOff className="h-[18px] w-[18px]" aria-hidden="true" />
                Decline
              </Button>
              <Button
                variant="primary"
                size="lg"
                full
                onClick={() => void acceptIncoming()}
                aria-label="Accept call"
              >
                <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
                Accept
              </Button>
            </div>
          </div>
        ) : active.phase === 'ended' || active.phase === 'failed' ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex justify-center">
              <UserAvatar
                name={active.peerName}
                photoURL={active.peerAvatar}
                size="2xl"
                roundedClass="rounded-full"
                fallbackClassName="bg-white/15 text-white"
              />
            </div>
            <h2 className="mt-5 text-[22px] font-bold text-white">{active.peerName}</h2>
            <p
              role={active.phase === 'failed' ? 'alert' : 'status'}
              className="mt-2 max-w-[34ch] text-[15px] leading-snug text-white/80"
            >
              {active.phase === 'failed' ? active.message : active.message}
            </p>
            {active.phase === 'ended' && active.durationSec > 0 ? (
              <p className="mt-1 text-[13px] tabular-nums text-white/60">
                Duration {formatCallDuration(active.durationSec)}
              </p>
            ) : null}
            <Button
              variant="gray"
              size="lg"
              className="mt-6"
              onClick={dismiss}
              aria-label="Close call screen"
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
              Close
            </Button>
          </div>
        ) : (
          <div className="relative flex flex-1 flex-col">
            {isVideoMode && remoteHasVideo ? (
              <div
                ref={(node) => {
                  remoteVideoRef.current = node;
                  connectionRef.current?.setRemoteVideoElement(node);
                }}
                className="absolute inset-0 z-0 h-full w-full bg-black"
                aria-label="Remote video"
              />
            ) : (
              <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
                <UserAvatar
                  name={active.peerName}
                  photoURL={active.peerAvatar}
                  size="2xl"
                  roundedClass="rounded-full"
                  fallbackClassName="bg-white/15 text-white"
                />
                <h2 className="mt-5 text-[24px] font-bold leading-tight text-white">
                  {active.peerName}
                </h2>
                {active.peerDepartment ? (
                  <p className="mt-1 text-[14px] text-white/70">{active.peerDepartment}</p>
                ) : null}
              </div>
            )}

            {isVideoMode && cameraOn ? (
              <div
                ref={(node) => {
                  localVideoRef.current = node;
                  connectionRef.current?.setLocalVideoElement(node);
                }}
                className="absolute right-4 top-4 z-20 h-[132px] w-[98px] overflow-hidden rounded-[18px] bg-black shadow-lg"
                aria-label="Your camera"
              />
            ) : null}

            <div className="relative z-20 flex items-start justify-between gap-3 px-4">
              <div className="rounded-full bg-black/45 px-3 py-1.5 text-[12px] font-semibold text-white/90">
                {active.video ? 'Video call' : 'Voice call'} · Not recorded
              </div>
              <div
                role="status"
                className="rounded-full bg-black/45 px-3 py-1.5 text-[13px] font-semibold tabular-nums text-white"
              >
                {statusLine}
              </div>
            </div>

            {actionError ? (
              <div
                role="alert"
                className="relative z-20 mx-4 mt-3 rounded-[16px] bg-[#7f1d1d] px-3.5 py-2.5 text-[13px] text-white"
              >
                {actionError}
              </div>
            ) : null}

            <div className="relative z-20 mt-auto px-4 pb-2">
              <div className="mx-auto flex max-w-[420px] items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                  aria-pressed={muted}
                  className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold ${
                    muted ? 'bg-white text-[#0b1512]' : 'bg-white/15 text-white'
                  }`}
                >
                  {muted ? (
                    <MicOff className="h-[20px] w-[20px]" aria-hidden="true" />
                  ) : (
                    <Mic className="h-[20px] w-[20px]" aria-hidden="true" />
                  )}
                  <span>{muted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleSpeaker}
                  aria-label={speakerOn ? 'Turn speaker off' : 'Turn speaker on'}
                  aria-pressed={speakerOn}
                  className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold ${
                    speakerOn ? 'bg-white/15 text-white' : 'bg-white text-[#0b1512]'
                  }`}
                >
                  {speakerOn ? (
                    <Volume2 className="h-[20px] w-[20px]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-[20px] w-[20px]" aria-hidden="true" />
                  )}
                  <span>Speaker</span>
                </button>
                <button
                  type="button"
                  onClick={() => void toggleCamera()}
                  aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
                  aria-pressed={cameraOn}
                  className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold ${
                    cameraOn ? 'bg-white/15 text-white' : 'bg-white text-[#0b1512]'
                  }`}
                >
                  {cameraOn ? (
                    <Video className="h-[20px] w-[20px]" aria-hidden="true" />
                  ) : (
                    <VideoOff className="h-[20px] w-[20px]" aria-hidden="true" />
                  )}
                  <span>Camera</span>
                </button>
                {cameraOn ? (
                  <button
                    type="button"
                    onClick={() => void switchCamera()}
                    aria-label="Switch camera"
                    className="flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full bg-white/15 text-[10px] font-semibold text-white"
                  >
                    <SwitchCamera className="h-[20px] w-[20px]" aria-hidden="true" />
                    <span>Flip</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={hangUp}
                  aria-label="End call"
                  className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full bg-[#d92d20] text-white shadow-lg"
                >
                  <PhoneOff className="h-[22px] w-[22px]" aria-hidden="true" />
                  <span className="sr-only">End call</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </OverlayPortal>
  );
};
