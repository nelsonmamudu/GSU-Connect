import React, { useMemo, useState } from 'react';
import { Search, Users, GraduationCap, MessageCircle, UserPlus, Sparkles, BookOpen } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/Button';
import { GlassSheet } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';
import { ListGroup, ListRow } from './ui/ListGroup';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { StateBlock } from './ui/StateBlock';
import { SkeletonRows } from './ui/DataState';
import { haptic } from '../lib/haptics';
import { avatarGradientClass } from '../lib/avatarGradient';
import { formatCompactLevelLabel } from '../types';
import type { AppUser } from '../types';

interface PeopleViewProps {
  currentUser: AppUser;
  people?: AppUser[];
  peopleLoading?: boolean;
  peopleError?: string | null;
  onRetryPeople?: () => void;
  onOpenPerson?: (uid: string) => void;
  onMessagePerson?: (uid: string) => void;
  onOpenStudyPartners?: () => void;
  onOpenGroups?: () => void;
  onOpenChats?: () => void;
}

export const PeopleView: React.FC<PeopleViewProps> = ({
  currentUser,
  people = [],
  peopleLoading,
  peopleError,
  onRetryPeople,
  onOpenPerson,
  onMessagePerson,
  onOpenStudyPartners,
  onOpenGroups,
  onOpenChats,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'sameDept' | 'sameLevel' | 'study'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = people.filter((p) => p.uid !== currentUser.uid);
    if (filter === 'sameDept') list = list.filter((p) => p.department === currentUser.department);
    if (filter === 'sameLevel') list = list.filter((p) => p.level === currentUser.level);
    if (filter === 'study') list = list.filter((p) => (p.studyCourses?.length || 0) > 0);
    if (q) list = list.filter((p) => (p.fullName || '').toLowerCase().includes(q) || (p.department || '').toLowerCase().includes(q) || (p.idNumber || '').toLowerCase().includes(q));
    return list;
  }, [people, query, filter, currentUser]);

  return (
    <div data-shell-screen="people" className="mx-auto w-full max-w-[760px] space-y-5 pb-6">
      {/* Header */}
      <section className="flex items-center justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-2">People</p>
          <h1 className="font-display text-[26px] font-bold leading-tight text-ink">Campus members</h1>
        </div>
        <span className="rounded-full bg-brand-soft px-3 py-1.5 text-[12px] font-semibold text-brand-ink">
          {people.length} members
        </span>
      </section>

      {/* Search */}
      <div className="glass-bar sticky top-0 z-10 -mx-4 px-4 py-2.5">
        <label className="flex min-h-[44px] items-center gap-2.5 rounded-full bg-fill px-4">
          <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, ID or department"
            aria-label="Search people"
            className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2"
          />
        </label>
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {([
          { key: 'all', label: 'All' },
          { key: 'sameDept', label: 'Same department' },
          { key: 'sameLevel', label: 'Same level' },
          { key: 'study', label: 'Study partners' },
        ] as const).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => { haptic('selection'); setFilter(f.key); }}
            className={`shrink-0 min-h-[40px] rounded-full px-4 text-[13px] font-semibold transition-colors ${
              filter === f.key ? 'bg-brand text-on-brand' : 'bg-surface text-ink-2 ring-[0.5px] ring-line hover:text-ink'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Quick doors */}
      <section aria-label="Quick doors" className="grid grid-cols-3 gap-2.5">
        {[
          { label: 'Study partners', icon: BookOpen, tone: 'blue' as IconTileTone, onClick: onOpenStudyPartners },
          { label: 'Groups', icon: Users, tone: 'green' as IconTileTone, onClick: onOpenGroups },
          { label: 'Chats', icon: MessageCircle, tone: 'coral' as IconTileTone, onClick: onOpenChats },
        ].map((d) => {
          const Icon = d.icon;
          return (
            <button
              key={d.label}
              type="button"
              onClick={() => { haptic('light'); d.onClick?.(); }}
              className="gx-press flex flex-col items-center gap-2 rounded-[22px] bg-surface p-3 text-center ring-[0.5px] ring-line hover:bg-sunken/40"
            >
              <span className={`grid h-10 w-10 place-items-center rounded-2xl text-white`} style={{ background: 'linear-gradient(135deg, var(--tint-2), var(--brand-deep))' }}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-[12px] font-semibold text-ink">{d.label}</span>
            </button>
          );
        })}
      </section>

      {/* People list */}
      <section aria-label="People list" className="space-y-2.5">
        {peopleLoading && filtered.length === 0 ? (
          <SkeletonRows label="Loading people…" rows={5} className="-mx-4" />
        ) : peopleError && filtered.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock kind="error" title="Could not load people" body={peopleError} actionLabel="Try again" onAction={onRetryPeople} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <StateBlock kind="empty" icon={Users} title="No people found" body="Try a different search or filter." />
          </div>
        ) : (
          <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
            {filtered.map((p, idx) => (
              <div key={p.uid} className={`flex min-h-[64px] items-center gap-3 px-4 py-2 ${idx > 0 ? 'border-t border-line/60' : ''}`}>
                <button type="button" onClick={() => { haptic('light'); onOpenPerson?.(p.uid); }} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <UserAvatar name={p.fullName} photoURL={p.photoURL} avatarId={p.avatarId} size="md" className="!h-[40px] !w-[40px]" fallbackClassName={avatarGradientClass(p.uid || p.fullName)} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{p.fullName}</span>
                    <span className="block truncate text-[12.5px] text-ink-2">
                      {p.department} · {formatCompactLevelLabel(p.level, p.is_alumni)}
                    </span>
                  </span>
                </button>
                <button type="button" onClick={() => { haptic('light'); onMessagePerson?.(p.uid); }} aria-label={`Message ${p.fullName}`} className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-fill text-brand">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
