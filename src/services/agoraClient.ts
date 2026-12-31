// Agora Web SDK wrapper. The SDK is a separate dynamic chunk, loaded only when
// a call or a Live room actually starts, so the first-load budget does not move.
import type {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
} from 'agora-rtc-sdk-ng';
import type { AgoraProfile } from './agoraTypes';

type AgoraSdk = typeof import('agora-rtc-sdk-ng').default;

let sdkPromise: Promise<AgoraSdk> | null = null;

export function loadAgoraSdk(): Promise<AgoraSdk> {
  if (!sdkPromise) {
    sdkPromise = import('agora-rtc-sdk-ng').then((mod) => (mod.default ?? mod) as AgoraSdk);
  }
  return sdkPromise;
}

export type AgoraConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface AgoraJoinOptions {
  profile: AgoraProfile;
  role: 'publisher' | 'subscriber';
  media?: 'voice' | 'video';
  appId: string;
  channel: string;
  token: string;
  uid: number;
  onState?: (state: AgoraConnectionState) => void;
  onRemoteVideo?: (hasVideo: boolean) => void;
  onTokenWillExpire?: () => void;
}

export function describeAgoraError(error: unknown, media: 'voice' | 'video' | 'live'): string {
  const raw = error instanceof Error ? `${error.name} ${error.message}` : String(error || '');
  if (/permission|notallowed|denied|not_readable_permission/i.test(raw)) {
    if (media === 'video') {
      return 'Camera and microphone permission is blocked. Allow them in settings and try again.';
    }
    return 'Microphone permission is blocked. Allow it in settings and try again.';
  }
  if (/notfound|devicesnotfound|no device|not_found/i.test(raw)) {
    return media === 'voice'
      ? 'No microphone was found on this device.'
      : 'No microphone or camera was found on this device.';
  }
  if (/notreadable|trackstart|device in use|not_readable/i.test(raw)) {
    return 'Another app is using your microphone or camera. Close it and try again.';
  }
  if (/offline|network|failed to fetch/i.test(raw)) {
    return 'You appear to be offline. Check your connection and try again.';
  }
  return media === 'live'
    ? 'Could not join the room audio. Try again.'
    : 'Could not start the call audio. Try again.';
}

export function formatCallDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export class AgoraConnection {
  private sdk: AgoraSdk | null = null;
  private client: IAgoraRTCClient | null = null;
  private micTrack: IMicrophoneAudioTrack | null = null;
  private cameraTrack: ICameraVideoTrack | null = null;
  private remoteVideoTrack: IAgoraRTCRemoteUser['videoTrack'] | null = null;
  private localVideoEl: HTMLElement | null = null;
  private remoteVideoEl: HTMLElement | null = null;
  private speakerOn = true;
  private closed = false;
  private options: AgoraJoinOptions;

  constructor(options: AgoraJoinOptions) {
    this.options = options;
  }

  get hasCamera(): boolean {
    return Boolean(this.cameraTrack);
  }

  async join(): Promise<void> {
    const sdk = await loadAgoraSdk();
    this.sdk = sdk;
    const { options } = this;
    const client = sdk.createClient({
      mode: options.profile === 'live' ? 'live' : 'rtc',
      codec: 'vp8',
    });
    this.client = client;

    client.on('connection-state-change', (state) => {
      if (this.closed) return;
      const next = String(state).toLowerCase();
      if (next === 'connected' || next === 'connecting' || next === 'reconnecting' || next === 'disconnected') {
        this.options.onState?.(next as AgoraConnectionState);
      }
    });

    client.on('user-published', async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);
      } catch {
        return;
      }
      if (this.closed) return;
      if (mediaType === 'audio') {
        user.audioTrack?.play();
        this.applySpeaker();
      } else if (mediaType === 'video' && user.videoTrack) {
        this.remoteVideoTrack = user.videoTrack;
        if (this.remoteVideoEl) user.videoTrack.play(this.remoteVideoEl);
        options.onRemoteVideo?.(true);
      }
    });

    client.on('user-unpublished', (_user, mediaType) => {
      if (mediaType === 'video') {
        this.remoteVideoTrack = null;
        options.onRemoteVideo?.(false);
      }
    });

    client.on('user-left', (user) => {
      if (this.remoteVideoTrack && user.videoTrack === this.remoteVideoTrack) {
        this.remoteVideoTrack = null;
        options.onRemoteVideo?.(false);
      }
    });

    client.on('token-privilege-will-expire', () => {
      if (!this.closed) options.onTokenWillExpire?.();
    });

    try {
      if (options.profile === 'live') {
        await client.setClientRole(options.role === 'publisher' ? 'host' : 'audience');
      }
      await client.join(options.appId, options.channel, options.token, options.uid);
      if (this.closed) {
        await client.leave().catch(() => undefined);
        return;
      }
      if (options.role === 'publisher') {
        const mic = await sdk.createMicrophoneAudioTrack({
          AEC: true,
          ANS: true,
          AGC: true,
        });
        this.micTrack = mic;
        const tracks: Array<IMicrophoneAudioTrack | ICameraVideoTrack> = [mic];
        if (options.media === 'video') {
          const camera = await sdk.createCameraVideoTrack({ facingMode: 'user' });
          this.cameraTrack = camera;
          tracks.push(camera);
        }
        await client.publish(tracks);
        if (this.cameraTrack && this.localVideoEl) this.cameraTrack.play(this.localVideoEl);
      }
    } catch (error) {
      await this.leave();
      throw error;
    }
  }

  setLocalVideoElement(el: HTMLElement | null): void {
    this.localVideoEl = el;
    if (el && this.cameraTrack) this.cameraTrack.play(el);
  }

  setRemoteVideoElement(el: HTMLElement | null): void {
    this.remoteVideoEl = el;
    if (el && this.remoteVideoTrack) this.remoteVideoTrack.play(el);
  }

  async setMuted(muted: boolean): Promise<void> {
    if (!this.micTrack) return;
    await this.micTrack.setEnabled(!muted);
  }

  async setCameraEnabled(enabled: boolean): Promise<void> {
    const client = this.client;
    const sdk = this.sdk;
    if (!client || !sdk) return;
    if (enabled) {
      if (this.cameraTrack) return;
      const camera = await sdk.createCameraVideoTrack({ facingMode: 'user' });
      this.cameraTrack = camera;
      await client.publish(camera);
      if (this.localVideoEl) camera.play(this.localVideoEl);
      return;
    }
    if (!this.cameraTrack) return;
    const camera = this.cameraTrack;
    this.cameraTrack = null;
    await client.unpublish(camera);
    camera.stop();
    camera.close();
  }

  async switchCamera(): Promise<boolean> {
    const sdk = this.sdk;
    const camera = this.cameraTrack;
    if (!sdk || !camera) return false;
    const cameras = await sdk.getCameras().catch(() => []);
    if (cameras.length < 2) return false;
    const current = camera.getMediaStreamTrack().getSettings().deviceId;
    const index = cameras.findIndex((item) => item.deviceId === current);
    const next = cameras[(index + 1 + cameras.length) % cameras.length];
    if (!next) return false;
    await camera.setDevice(next.deviceId);
    return true;
  }

  setSpeaker(on: boolean): void {
    this.speakerOn = on;
    this.applySpeaker();
  }

  private applySpeaker(): void {
    const client = this.client;
    if (!client) return;
    const volume = this.speakerOn ? 100 : 0;
    for (const user of client.remoteUsers) {
      user.audioTrack?.setVolume(volume);
    }
  }

  async renewToken(token: string): Promise<void> {
    if (this.client && !this.closed) await this.client.renewToken(token);
  }

  async leave(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    const client = this.client;
    const tracks: Array<IMicrophoneAudioTrack | ICameraVideoTrack> = [];
    if (this.micTrack) tracks.push(this.micTrack);
    if (this.cameraTrack) tracks.push(this.cameraTrack);
    this.micTrack = null;
    this.cameraTrack = null;
    this.remoteVideoTrack = null;
    for (const track of tracks) {
      try {
        track.stop();
      } catch {
        // already stopped
      }
      try {
        track.close();
      } catch {
        // already closed
      }
    }
    this.client = null;
    if (client) {
      try {
        client.removeAllListeners?.();
      } catch {
        // ignore
      }
      try {
        await client.leave();
      } catch {
        // already left
      }
    }
  }
}
