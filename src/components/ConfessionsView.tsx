import React, { useMemo, useState } from 'react';
import { Heart, MessageCircle, Plus, Search, Sparkles, X } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/Button';
import { GlassSheet } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';
import { ListGroup, ListRow } from './ui/ListGroup';
import { StateBlock } from './ui/StateBlock';
import { SkeletonRows } from './ui/DataState';
import { haptic } from '../lib/haptics';
import { avatarGradientClass } from '../lib/avatarGradient';
import { formatShortTime } from '../types';
import type { AppUser, CampusConfession } from '../types';

interface ConfessionsViewProps {
  currentUser: AppUser;
  posts?: CampusConfession[];
  postsLoading?: boolean;
  postsError?: string | null;
  onRetryPosts?: () => void;
  onOpenPost?: (postId: string) => void;
  onComposePost?: () => void;
  onOpenMoment?: (momentId: string) => void;
  moments?: { id: string; posterUrl?: string; durationSeconds: number }[];
}

export const ConfessionsView: React.FC<ConfessionsViewProps> = ({
  currentUser,
  posts = [],
  postsLoading,
  postsError,
  onRetryPosts,
  onOpenPost,
  onComposePost,
  onOpenMoment,
  moments = [],
}) => {
  const [query, setQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [anon, setAnon] = useState(true);
  const [pollOpen, setPollOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((p) => (p.text || '').toLowerCase().includes(q));
  }, [posts, query]);

  return (
    <div data-shell-screen="confessions" className="mx-auto w-full max-w-[760px] space-y-5 pb-6">
      {/* Header */}
      <section className="flex items-center justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-2">Confessions</p>
          <h1 className="font-display text-[26px] font-bold leading-tight text-ink">Whispers & polls</h1>
        </div>
        <button type="button" onClick={() => { haptic('light'); setComposerOpen(true); }} aria-label="New confession" className="gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-4 text-[14px] font-semibold text-on-brand shadow-[0_2px_6px_rgba(18,105,76,0.35)]">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Confess
        </button>
      </section>

      {/* Search */}
      <div className="glass-bar sticky top-0 z-10 -mx-4 px-4 py-2.5">
        <label className="flex min-h-[44px] items-center gap-2.5 rounded-full bg-fill px-4">
          <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search confessions" aria-label="Search confessions" className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="grid h-8 w-8 place-items-center rounded-full text-ink-2 hover:text-ink"><X className="h-4 w-4" /></button>}
        </label>
      </div>

      {/* Feed */}
      <section aria-label="Confessions feed" className="space-y-2.5">
        {postsLoading && filtered.length === 0 ? (
          <SkeletonRows label="Loading confessions…" rows={4} className="-mx-4" />
        ) : postsError && filtered.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock kind="error" title="Could not load confessions" body={postsError} actionLabel="Try again" onAction={onRetryPosts} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock kind="empty" icon={Sparkles} title="No confessions yet" body="Be the first to share anonymously." actionLabel={onComposePost ? 'Write a confession' : undefined} onAction={onComposePost} />
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((post) => (
              <button key={post.id} type="button" onClick={() => { haptic('light'); onOpenPost?.(post.id); }} className="block w-full rounded-[22px] bg-surface p-4 text-left ring-[0.5px] ring-line hover:bg-sunken/40">
                <div className="flex items-start gap-3">
                  <UserAvatar name={post.postAs === 'anonymous' ? 'Anonymous' : post.authorName || 'GSU Student'} size="md" fallbackClassName="bg-sunken text-ink-2" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[15px] font-semibold text-ink">{post.postAs === 'anonymous' ? 'Anonymous' : post.authorName || 'GSU Student'}</span>
                      <span className="shrink-0 text-[12px] text-ink-3">{formatShortTime(post.createdAt)}</span>
                    </div>
                    {post.text && <p className="mt-2 line-clamp-5 whitespace-pre-wrap break-words text-[15px] leading-snug text-ink">{post.text}</p>}
                    {post.poll?.question && (
                      <div className="mt-2 rounded-2xl bg-sunken px-3 py-2.5">
                        <p className="text-[14px] font-bold text-ink">{post.poll.question}</p>
                        <p className="mt-0.5 text-[12px] text-ink-2">{post.poll.options?.length ?? 0} options · tap to vote</p>
                      </div>
                    )}
                    <div className="mt-3 flex items-center gap-4 text-[13px] text-ink-2">
                      <span className="inline-flex items-center gap-1.5"><Heart className="h-4 w-4" />{post.upvotes ?? 0}</span>
                      <span className="inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" />{post.commentCount ?? 0}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Composer sheet */}
      <GlassSheet open={composerOpen} onClose={() => setComposerOpen(false)} title="New confession" subtitle="Share anonymously or as yourself.">
        <div className="space-y-3">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What's on your mind?" rows={5} className="w-full rounded-2xl bg-sunken p-3 text-[15px] text-ink outline-none placeholder:text-ink-3" />
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setAnon((a) => !a)} className={`min-h-[44px] rounded-full px-4 text-[13px] font-semibold ${anon ? 'bg-brand-soft text-brand-ink' : 'bg-surface text-ink-2 ring-[0.5px] ring-line'}`}>
              {anon ? 'Anonymous' : 'Named'}
            </button>
            <Button onClick={() => { haptic('light'); setComposerOpen(false); setDraft(''); }}>Post</Button>
          </div>
          <button type="button" onClick={() => setPollOpen((p) => !p)} className="text-[13px] font-semibold text-brand">{pollOpen ? 'Remove poll' : 'Add a poll'}</button>
          {pollOpen && (
            <div className="space-y-2 rounded-2xl bg-sunken p-3">
              <input placeholder="Poll question" className="w-full rounded-xl bg-surface px-3 py-2 text-[14px] text-ink outline-none" />
              <input placeholder="Option 1" className="w-full rounded-xl bg-surface px-3 py-2 text-[14px] text-ink outline-none" />
              <input placeholder="Option 2" className="w-full rounded-xl bg-surface px-3 py-2 text-[14px] text-ink outline-none" />
            </div>
          )}
        </div>
      </GlassSheet>
    </div>
  );
};
