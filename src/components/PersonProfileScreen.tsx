import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, MapPin, MessageCircle, MoreHorizontal, UserRound, VolumeX } from 'lucide-react';
import type { AppUser, CampusConfession } from '../types';
import { formatCompactLevelLabel, formatShortTime } from '../types';
import { setStudyPartnerInvite, listOutgoingStudyPartnerInvites, openOrCreateDmChat, toggleBlockUser } from '../services/supabaseService';
import { fetchMutedUserIds, setMuted } from '../services/postEngagementService';
import { RoleBadge } from './RoleBadge';
import { UserAvatar } from './UserAvatar';
import { HeroZoomViewer } from './ui/HeroZoomViewer';
import { StateBlock } from './ui/StateBlock';
import { Button } from './ui/Button';
import { shortName } from '../lib/personName';
import { requestErrorText } from '../lib/requestError';

interface PersonProfileScreenProps {
  currentUser: AppUser;
  person: AppUser;
  posts: CampusConfession[];
  nowMs: number;
  onOpenPost: (postId: string) => void;
  onOpenChat: (chatId: string) => void;
  /** Re-read the feed after a mute change so hidden posts leave at once. */
  onMutesChanged?: () => void;
}

export const PersonProfileScreen: React.FC<PersonProfileScreenProps> = ({
  currentUser,
  person,
  posts,
  nowMs,
  onOpenPost,
  onOpenChat,
  onMutesChanged,
}) => {
  const [tab, setTab] = useState<'posts' | 'about'>('posts');
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [blocked, setBlocked] = useState(Boolean(currentUser.blockedUsers?.includes(person.uid)));
  const [blocking, setBlocking] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [muting, setMuting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [zoomAvatarRect, setZoomAvatarRect] = useState<DOMRect | null>(null);
  const [zoomAvatarOpen, setZoomAvatarOpen] = useState(false);

  useEffect(() => {
    let live = true;
    listOutgoingStudyPartnerInvites(currentUser.uid)
      .then((ids) => { if (live) setConnected(ids.includes(person.uid)); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [currentUser.uid, person.uid]);

  useEffect(() => {
    let live = true;
    fetchMutedUserIds(currentUser.uid)
      .then((ids) => { if (live) setMutedState(ids.includes(person.uid)); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [currentUser.uid, person.uid]);

  useEffect(() => {
    const onMore = () => setMoreOpen((open) => !open);
    window.addEventListener('gsu:person-more', onMore);
    return () => window.removeEventListener('gsu:person-more', onMore);
  }, []);

  const visiblePosts = useMemo(() => posts.filter((post) => {
    if (post.status !== 'approved' || post.postAs !== 'named' || post.authorName?.trim() !== person.fullName.trim()) return false;
    if (post.audience === 'dept' && (post.authorDepartment || '').trim().toLowerCase() !== currentUser.department.trim().toLowerCase()) return false;
    if (post.audience === 'class' && (post.authorDepartment || '').trim().toLowerCase() !== currentUser.department.trim().toLowerCase()) return false;
    return !post.expiresAt || post.expiresAt.toMillis() > nowMs;
  }), [posts, person.fullName, currentUser.department, nowMs]);

  const handleConnect = async () => {
    if (connecting || person.uid === currentUser.uid) return;
    setConnecting(true);
    setError(null);
    try {
      await setStudyPartnerInvite(currentUser.uid, person.uid, !connected);
      setConnected((value) => !value);
    } catch (err) {
      setError(requestErrorText(err, 'Could not update this study connection.'));
    } finally {
      setConnecting(false);
    }
  };

  const handleBlock = async () => {
    if (blocking || person.uid === currentUser.uid) return;
    setBlocking(true);
    setError(null);
    try {
      await toggleBlockUser(currentUser.uid, currentUser.blockedUsers || [], person.uid, !blocked);
      setBlocked((value) => !value);
      setMoreOpen(false);
    } catch (err) {
      setError(requestErrorText(err, 'Could not update the block.'));
    } finally {
      setBlocking(false);
    }
  };

  const handleMute = async () => {
    if (muting || person.uid === currentUser.uid) return;
    setMuting(true);
    setError(null);
    try {
      const ids = await setMuted(currentUser.uid, person.uid, !muted);
      setMutedState(ids.includes(person.uid));
      setMoreOpen(false);
      onMutesChanged?.();
    } catch (err) {
      setError(requestErrorText(err, 'Could not update the mute.'));
    } finally {
      setMuting(false);
    }
  };

  const handleMessage = async () => {
    if (person.uid === currentUser.uid || blocked) return;
    setError(null);
    try {
      onOpenChat(await openOrCreateDmChat(currentUser, person));
    } catch (err) {
      setError(requestErrorText(err, 'Could not open a conversation.'));
    }
  };

  return (
    <div data-shell-screen="person" className="mx-auto w-full max-w-[720px] space-y-4 pb-10 min-[1000px]:pb-12">
      {moreOpen && (
        <div role="menu" aria-label={`${person.fullName} profile actions`} className="flex justify-end">
          <div className="glass rounded-[18px] p-1 shadow-float">
            <button type="button" role="menuitem" disabled={blocking} onClick={() => void handleBlock()} className="min-h-[44px] rounded-[14px] px-4 text-left text-[14px] font-semibold text-danger">
              {blocking ? 'Saving…' : blocked ? 'Unblock' : 'Block'} {shortName(person.fullName)}
            </button>
            {person.uid !== currentUser.uid && (
              <button type="button" role="menuitem" disabled={muting} onClick={() => void handleMute()} className="flex min-h-[44px] items-center gap-2 rounded-[14px] px-4 text-left text-[14px] font-semibold text-ink-2">
                <VolumeX className="h-[16px] w-[16px] shrink-0" aria-hidden="true" />
                {muting ? 'Saving…' : muted ? 'Unmute' : 'Mute'} {shortName(person.fullName)}
              </button>
            )}
          </div>
        </div>
      )}
      <section className="flex flex-col items-center px-5 pb-1 pt-2 text-center">
        {person.photoURL ? (
          <button
            type="button"
            onClick={(e) => {
              setZoomAvatarRect(e.currentTarget.getBoundingClientRect());
              setZoomAvatarOpen(true);
            }}
            aria-label={`View ${person.fullName}'s photo`}
            className="gx-press min-h-[44px] min-w-[44px] rounded-full p-[3px] ring-2 ring-tint-2 ring-offset-4 ring-offset-bg"
          >
            <UserAvatar name={person.fullName} photoURL={person.photoURL} avatarId={person.avatarId} size="2xl" roundedClass="rounded-full" className="!h-[94px] !w-[94px] !text-[30px]" />
          </button>
        ) : (
          <div className="rounded-full p-[3px] ring-2 ring-tint-2 ring-offset-4 ring-offset-bg">
            <UserAvatar name={person.fullName} photoURL={person.photoURL} avatarId={person.avatarId} size="2xl" roundedClass="rounded-full" className="!h-[94px] !w-[94px] !text-[30px]" />
          </div>
        )}
        <h2 className="t-t2 mt-4 break-words text-ink">{person.fullName}</h2>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
          <RoleBadge role={person.role} />
          <span className="l2 t-sub text-ink-2">{person.department} · {formatCompactLevelLabel(person.level, person.is_alumni)}</span>
        </div>
        {person.studyBio?.trim() && <p className="t-body mt-3 max-w-[280px] break-words text-ink-2">{person.studyBio}</p>}
      </section>

      <div className="flex gap-2 px-4">
        <Button onClick={() => void handleMessage()} disabled={person.uid === currentUser.uid || blocked} className="min-h-[48px] flex-1 rounded-full">
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> Message
        </Button>
        <button type="button" onClick={() => void handleConnect()} disabled={connecting || person.uid === currentUser.uid} className={`gx-press min-h-[48px] min-w-[130px] rounded-full px-4 text-[14px] font-semibold ${connected ? 'bg-brand-fill text-on-brand' : 'bg-tint-bg text-brand'}`}>
          {connecting ? 'Saving…' : connected ? 'Connected' : 'Connect'}
        </button>
      </div>
      {error && <p role="alert" className="mx-4 rounded-[16px] bg-danger-bg px-3.5 py-2.5 text-[13px] text-danger">{error}</p>}
      {muted && (
        <p className="mx-4 rounded-[16px] bg-fill px-3.5 py-2.5 text-[13px] leading-snug text-ink-2">
          {shortName(person.fullName)} is muted. Their Pulse posts and comments are hidden from you. Their chat messages still arrive normally.
        </p>
      )}

      <div className="px-4 pb-1">
        <div role="tablist" aria-label="Profile sections" className="glass flex rounded-full p-1">
          {(['posts', 'about'] as const).map((item) => (
            <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={`gx-press min-h-[44px] flex-1 rounded-full px-4 text-[14px] font-semibold capitalize ${tab === item ? 'bg-surface text-ink shadow-sm' : 'text-ink-2'}`}>
              {item === 'posts' ? 'Posts' : 'About'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'posts' ? (
        visiblePosts.length ? (
          <div className="space-y-3 px-4">
            {visiblePosts.map((post) => (
              <button key={post.id} type="button" onClick={() => onOpenPost(post.id)} className="gx-press w-full rounded-[22px] bg-surface p-4 text-left ring-[0.5px] ring-line">
                <div className="flex items-center gap-2">
                  <UserAvatar name={person.fullName} photoURL={person.photoURL} avatarId={person.avatarId} size="xs" roundedClass="rounded-full" />
                  <span className="text-[14px] font-semibold text-ink">{person.fullName}</span>
                  <RoleBadge role={person.role} compact />
                  <span className="ml-auto text-[12px] text-ink-3">{formatShortTime(post.createdAt)}</span>
                </div>
                {post.text && <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink">{post.text}</p>}
                {post.poll && <p className="mt-3 rounded-[14px] bg-fill p-3 text-[14px] font-semibold text-ink">{post.poll.question}</p>}
              </button>
            ))}
          </div>
        ) : (
          <StateBlock kind="empty" icon={UserRound} title="No posts yet" body={`When ${shortName(person.fullName)} shares something, it will show up here.`} />
        )
      ) : (
        <div className="space-y-5 px-4">
          {(person.studyCourses?.length ?? 0) > 0 && <section>
            <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">Courses</h3>
            <div className="flex flex-wrap gap-2">
              {person.studyCourses!.map((course) => <span key={course} className="rounded-full bg-tint-bg px-3 py-1.5 font-mono text-[13px] font-semibold text-brand">{course}</span>)}
            </div>
          </section>}
          {(person.studySpot?.trim() || person.studyBio?.trim()) && <section>
            <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">Study profile</h3>
            <div className="divide-y divide-line overflow-hidden rounded-[20px] bg-surface ring-[0.5px] ring-line">
              {person.studySpot?.trim() && <div className="flex items-center gap-3 px-4 py-3"><MapPin className="h-4 w-4 text-brand" aria-hidden="true" /><span className="text-[14px] text-ink">{person.studySpot}</span></div>}
              {person.studyBio?.trim() && <div className="flex items-start gap-3 px-4 py-3"><BookOpen className="mt-0.5 h-4 w-4 text-brand" aria-hidden="true" /><span className="text-[14px] leading-snug text-ink-2">{person.studyBio}</span></div>}
            </div>
          </section>}
          {!person.studyCourses?.length && !person.studySpot?.trim() && !person.studyBio?.trim() && <StateBlock kind="empty" icon={BookOpen} title="No study profile yet" body="Courses and study details will appear here when shared." />}
        </div>
      )}

      <HeroZoomViewer
        target={
          zoomAvatarOpen && person.photoURL
            ? {
                src: person.photoURL,
                alt: person.fullName,
                caption: person.fullName,
                originRect: zoomAvatarRect,
                circular: true,
              }
            : null
        }
        onClose={() => setZoomAvatarOpen(false)}
      />
    </div>
  );
};
