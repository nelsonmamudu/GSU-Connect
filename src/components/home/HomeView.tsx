"use client";

import React, { useMemo, useState } from "react";
import { PenSquare, Sparkles, Filter } from "lucide-react";
import { FeedPost, OfficialNotice, PublishRole, ScopeFilter } from "@/types/gsu";
import { ScopeFilterChips } from "./ScopeFilterChips";
import { PinnedOfficialNoticeCard } from "./PinnedOfficialNoticeCard";
import { FeedPostCard } from "./FeedPostCard";

interface HomeViewProps {
  notices: OfficialNotice[];
  posts: FeedPost[];
  focusMode: boolean;
  selectedPublishRole: PublishRole;
  onToggleAcknowledge: (noticeId: string) => void;
  onToggleReaction: (postId: string, type: "kudos" | "helpful") => void;
  onAddComment: (postId: string, commentText: string) => void;
  onOpenReport: (post: FeedPost) => void;
  onOpenComposer: () => void;
  /** Lets the shell refetch the server feed for the newly selected scope. */
  onScopeChange?: (scope: ScopeFilter) => void;
}

export function HomeView({
  notices,
  posts,
  focusMode,
  selectedPublishRole,
  onToggleAcknowledge,
  onToggleReaction,
  onAddComment,
  onOpenReport,
  onOpenComposer,
  onScopeChange,
}: HomeViewProps) {
  const [activeScope, setActiveScope] = useState<ScopeFilter>("All");

  const handleSelectScope = (scope: ScopeFilter) => {
    setActiveScope(scope);
    onScopeChange?.(scope);
  };

  const counts = useMemo<Record<ScopeFilter, number>>(() => {
    const countFor = (scope: Exclude<ScopeFilter, "All">) => {
      const nCount = notices.filter((n) => n.scopeTags.includes(scope)).length;
      const pCount = posts.filter((p) => p.scopeTags.includes(scope)).length;
      return nCount + pCount;
    };
    return {
      All: notices.length + posts.length,
      Official: countFor("Official"),
      "Comp Sci": countFor("Comp Sci"),
      "300L": countFor("300L"),
      Clubs: countFor("Clubs"),
    };
  }, [notices, posts]);

  const filteredNotices = useMemo(() => {
    if (activeScope === "All") return notices;
    return notices.filter((n) => n.scopeTags.includes(activeScope));
  }, [notices, activeScope]);

  const filteredPosts = useMemo(() => {
    if (activeScope === "All") return posts;
    if (activeScope === "Official") {
      return posts.filter(
        (p) =>
          p.authorRole === "Lecturer" ||
          p.authorRole === "HOD" ||
          p.authorRole === "Management"
      );
    }
    return posts.filter((p) => p.scopeTags.includes(activeScope));
  }, [posts, activeScope]);

  return (
    <div className="px-4 pb-6">
      {/* Pilot Context Strip */}
      <div className="mt-3 flex items-center justify-between rounded-2xl bg-gradient-to-r from-gsu-900 via-gsu-800 to-emerald-800 px-3.5 py-2.5 text-white shadow-sm">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-savanna-300">
            Pilot Scope · Gombe State University
          </p>
          <p className="truncate text-xs font-bold">
            Faculty of Science · Dept. of Computer Science
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenComposer}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/25 backdrop-blur-xs hover:bg-white/25"
        >
          <PenSquare className="h-3.5 w-3.5 text-savanna-300" />
          <span>Compose ({selectedPublishRole})</span>
        </button>
      </div>

      {/* Audience / Scope Filter Chips */}
      <ScopeFilterChips
        activeScope={activeScope}
        onSelectScope={handleSelectScope}
        focusMode={focusMode}
        counts={counts}
      />

      {/* Pinned Official Notices Section */}
      {filteredNotices.length > 0 && (
        <section aria-label="Pinned Official Notices" className="mt-3 space-y-3">
          {filteredNotices.map((notice) => (
            <PinnedOfficialNoticeCard
              key={notice.id}
              notice={notice}
              onToggleAcknowledge={onToggleAcknowledge}
            />
          ))}
        </section>
      )}

      {/* Feed Section Header */}
      <div className="mt-5 mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-gsu-700" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            {activeScope === "All"
              ? "Department & Cohort Stream"
              : `${activeScope} Feed`}
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
          <Filter className="h-3 w-3" />
          {filteredPosts.length} {filteredPosts.length === 1 ? "post" : "posts"}
        </span>
      </div>

      {/* Student / Course Rep / Lecturer Feed Cards */}
      {filteredPosts.length > 0 ? (
        <section aria-label="Campus Feed" className="space-y-3.5">
          {filteredPosts.map((post) => (
            <FeedPostCard
              key={post.id}
              post={post}
              focusMode={focusMode}
              onToggleReaction={onToggleReaction}
              onAddComment={onAddComment}
              onOpenReport={onOpenReport}
            />
          ))}
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-xs font-semibold text-slate-700">
            No feed posts in &ldquo;{activeScope}&rdquo; right now.
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Official notices above remain pinned for 300L Computer Science.
          </p>
        </div>
      )}
    </div>
  );
}
