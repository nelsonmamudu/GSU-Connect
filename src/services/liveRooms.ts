import { supabase } from '../lib/supabase';
import type { AppUser } from '../types';

export type LiveRoomAudience = 'everyone' | 'connections' | 'department';
export type LiveRoomStatus = 'live' | 'ended';

export interface LiveRoom {
  id: string;
  hostId: string;
  hostName: string;
  title: string;
  topic: string;
  audience: LiveRoomAudience;
  allowHandRaise: boolean;
  status: LiveRoomStatus;
  speakers: string[];
  raisedHands: string[];
  startedAt: number;
  endsAt: number;
  endedAt: number | null;
}

export interface CreateLiveRoomInput {
  title: string;
  topic: string;
  audience: LiveRoomAudience;
  allowHandRaise: boolean;
}

export const LIVE_ROOM_MAX_MS = 3 * 60 * 60 * 1000;

interface LiveRoomRow {
  id: string;
  host_id: string;
  host_name: string;
  title: string;
  topic: string | null;
  audience: string | null;
  allow_hand_raise: boolean | null;
  status: string | null;
  speakers: string[] | null;
  raised_hands: string[] | null;
  started_at: string | null;
  ends_at: string | null;
  ended_at: string | null;
}

function toMillis(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function uniqueIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(new Set(value.filter((item): item is string => typeof item === 'string' && item.length > 0)));
}

export function mapLiveRoomRow(row: LiveRoomRow): LiveRoom {
  const audience: LiveRoomAudience =
    row.audience === 'connections' || row.audience === 'department' ? row.audience : 'everyone';
  return {
    id: row.id,
    hostId: row.host_id,
    hostName: row.host_name || 'GSU Member',
    title: row.title,
    topic: row.topic || '',
    audience,
    allowHandRaise: row.allow_hand_raise !== false,
    status: row.status === 'ended' ? 'ended' : 'live',
    speakers: uniqueIds(row.speakers),
    raisedHands: uniqueIds(row.raised_hands),
    startedAt: toMillis(row.started_at),
    endsAt: toMillis(row.ends_at),
    endedAt: row.ended_at ? toMillis(row.ended_at) : null,
  };
}

export function isLiveRoomOpen(room: Pick<LiveRoom, 'status' | 'endsAt'>, nowMs = Date.now()): boolean {
  return room.status === 'live' && room.endsAt > nowMs;
}

export function liveRoomRoleFor(room: LiveRoom, uid: string): 'host' | 'speaker' | 'listener' {
  if (room.hostId === uid) return 'host';
  if (room.speakers.includes(uid)) return 'speaker';
  return 'listener';
}

export function timeLeftLabel(endsAt: number, nowMs = Date.now()): string {
  const remaining = endsAt - nowMs;
  if (!Number.isFinite(remaining) || remaining <= 0) return 'Ended';
  const totalMinutes = Math.ceil(remaining / 60_000);
  if (totalMinutes >= 60) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes > 0 ? `${hours}h ${minutes}m left` : `${hours}h left`;
  }
  return `${totalMinutes} min left`;
}

export function audienceLabel(audience: LiveRoomAudience): string {
  switch (audience) {
    case 'connections':
      return 'Connections';
    case 'department':
      return 'My department';
    default:
      return 'Everyone';
  }
}

const ROOM_COLUMNS =
  'id, host_id, host_name, title, topic, audience, allow_hand_raise, status, speakers, raised_hands, started_at, ends_at, ended_at';

export async function fetchOpenLiveRooms(limit = 40): Promise<LiveRoom[]> {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('live_rooms')
    .select(ROOM_COLUMNS)
    .eq('status', 'live')
    .gt('ends_at', nowIso)
    .order('started_at', { ascending: false })
    .limit(Math.max(1, Math.min(limit, 100)));
  if (error) throw new Error(error.message);
  return ((data || []) as LiveRoomRow[]).map(mapLiveRoomRow).filter((room) => isLiveRoomOpen(room));
}

export async function fetchLiveRoom(roomId: string): Promise<LiveRoom> {
  const { data, error } = await supabase
    .from('live_rooms')
    .select(ROOM_COLUMNS)
    .eq('id', roomId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Room not found');
  return mapLiveRoomRow(data as LiveRoomRow);
}

export async function createLiveRoom(host: AppUser, input: CreateLiveRoomInput): Promise<LiveRoom> {
  const title = input.title.trim().slice(0, 120);
  if (!title) throw new Error('Add a room name.');
  const { data, error } = await supabase
    .from('live_rooms')
    .insert({
      host_id: host.uid,
      host_name: (host.fullName || 'GSU Member').slice(0, 100),
      title,
      topic: input.topic.trim().slice(0, 200),
      audience: input.audience,
      allow_hand_raise: input.allowHandRaise,
    })
    .select(ROOM_COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return mapLiveRoomRow(data as LiveRoomRow);
}

export function subscribeLiveRooms(onChange: () => void): () => void {
  const channel = supabase
    .channel('live-rooms-list')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'live_rooms' }, () => onChange())
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeLiveRoom(roomId: string, onRoom: (room: LiveRoom) => void): () => void {
  const channel = supabase
    .channel(`live-room:${roomId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'live_rooms', filter: `id=eq.${roomId}` },
      (payload) => {
        if (payload.new) onRoom(mapLiveRoomRow(payload.new as LiveRoomRow));
      }
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

async function updateRoomArrays(
  roomId: string,
  patch: { raised_hands?: string[]; speakers?: string[]; status?: LiveRoomStatus; ended_at?: string | null }
): Promise<LiveRoom> {
  const { data, error } = await supabase
    .from('live_rooms')
    .update(patch)
    .eq('id', roomId)
    .select(ROOM_COLUMNS)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Room not found');
  return mapLiveRoomRow(data as LiveRoomRow);
}

export async function raiseHand(roomId: string, uid: string): Promise<LiveRoom> {
  const room = await fetchLiveRoom(roomId);
  if (!isLiveRoomOpen(room)) throw new Error('This room has ended.');
  if (!room.allowHandRaise) throw new Error('Hand raise is off in this room.');
  if (room.raisedHands.includes(uid)) return room;
  return updateRoomArrays(roomId, { raised_hands: [...room.raisedHands, uid] });
}

export async function lowerHand(roomId: string, uid: string): Promise<LiveRoom> {
  const room = await fetchLiveRoom(roomId);
  if (!room.raisedHands.includes(uid)) return room;
  return updateRoomArrays(roomId, { raised_hands: room.raisedHands.filter((id) => id !== uid) });
}

export async function allowSpeaker(roomId: string, uid: string): Promise<LiveRoom> {
  const room = await fetchLiveRoom(roomId);
  return updateRoomArrays(roomId, {
    speakers: room.speakers.includes(uid) ? room.speakers : [...room.speakers, uid],
    raised_hands: room.raisedHands.filter((id) => id !== uid),
  });
}

export async function declineHand(roomId: string, uid: string): Promise<LiveRoom> {
  return lowerHand(roomId, uid);
}

export async function removeSpeaker(roomId: string, uid: string): Promise<LiveRoom> {
  const room = await fetchLiveRoom(roomId);
  if (!room.speakers.includes(uid)) return room;
  return updateRoomArrays(roomId, { speakers: room.speakers.filter((id) => id !== uid) });
}

/** A speaker goes back to listening on their own. */
export async function stopSpeaking(roomId: string, uid: string): Promise<LiveRoom> {
  return removeSpeaker(roomId, uid);
}

export async function endLiveRoom(roomId: string): Promise<LiveRoom> {
  return updateRoomArrays(roomId, { status: 'ended', ended_at: new Date().toISOString() });
}

export interface LiveRoomSignalChannel {
  sendMute: (uid: string, muted: boolean) => void;
  close: () => void;
}

/** Lightweight broadcast for a host muting or unmuting a speaker's microphone. */
export function openLiveRoomSignalChannel(
  roomId: string,
  onMute?: (uid: string, muted: boolean) => void
): LiveRoomSignalChannel {
  const channel = supabase.channel(`live-room-signal:${roomId}`, {
    config: { broadcast: { self: false } },
  });
  if (onMute) {
    channel.on('broadcast', { event: 'mute' }, (message) => {
      const payload = message.payload as { uid?: unknown; muted?: unknown } | undefined;
      if (typeof payload?.uid === 'string') onMute(payload.uid, payload.muted !== false);
    });
  }
  channel.subscribe();
  return {
    sendMute(uid: string, muted: boolean) {
      void channel
        .send({ type: 'broadcast', event: 'mute', payload: { uid, muted } })
        .catch(() => undefined);
    },
    close() {
      supabase.removeChannel(channel);
    },
  };
}
