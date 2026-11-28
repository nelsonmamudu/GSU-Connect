"use client";

import React, { useState } from "react";
import {
  ThumbsUp,
  Award,
  MessageSquare,
  Flag,
  FileText,
  Send,
  Lock,
  BadgeCheck,
} from "lucide-react";
import { AuthorRole, FeedPost } from "@/types/gsu";

interface FeedPostCardProps {
  post: FeedPost;
  focusMode: boolean;
  onToggleReaction: (postId: string, type: "kudos" | "helpful") => void;
  onAddComment: (postId: string, commentText: string) => void;
  onOpenReport: (post: FeedPost) => void;
}

function getRoleBadgeStyle(role: AuthorRole) {
  switch (role) {
    case "Lecturer":
      return "bg-indigo-50 text-indigo-800 ring-indigo-600/20";
    case "HOD":
      return "bg-purple-50 text-purple-800 ring-purple-600/20";
    case "Course Rep":
      return "bg-gsu-50 text-gsu-800 ring-gsu-600/25";
    case "Management":
      return "bg-amber-50 text-amber-900 ring-amber-600/25";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-500/15";
  }
}

export function FeedPostCard({
  post,
  focusMode,
  onToggleReaction,
  onAddComment,
  onOpenReport,
}: FeedPostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draftComment, setDraftComment] = useState("");
  const [unlockedAnyway, setUnlockedAnyway] = useState(false);

  const isDimmedByFocus =
    focusMode && !post.isAcademicEssential && !unlockedAnyway;

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftComment.trim();
    if (!trimmed) return;
    onAddComment(post.id, trimmed);
    setDraftComment("");
  };

  return (
    <article className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all">
      {/* Focus Mode Overlay for Social / Non-academic posts */}
      {isDimmedByFocus && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/85 px-6 text-center backdrop-blur-[3px]">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-950 text-amber-200 shadow-sm">
            <Lock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-xs font-bold text-slate-900">
            Social Feed Paused (Class in Session)
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600">
            Post from <span className="font-semibold">{post.authorName}</span> is hidden while Focus Mode is active.
          </p>
          <button
            type="button"
            onClick={() => setUnlockedAnyway(true)}
            className="mt-2.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Peek anyway
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
              post.authorRole === "Lecturer" || post.authorRole === "HOD"
                ? "bg-indigo-900 text-white"
                : post.authorRole === "Course Rep"
                  ? "bg-gsu-800 text-white"
                  : "bg-slate-200 text-slate-800"
            }`}
          >
            {post.avatarInitials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate text-sm font-bold text-slate-900">
                {post.authorName}
              </h3>
              {(post.authorRole === "Lecturer" ||
                post.authorRole === "Course Rep" ||
                post.authorRole === "HOD") && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-gsu-600" />
              )}
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${getRoleBadgeStyle(
                  post.authorRole
                )}`}
              >
                {post.authorRole}
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-500">
              {post.authorMeta} · {post.timestamp}
            </p>
          </div>
        </div>

        {/* Report Trigger */}
        <button
          type="button"
          onClick={() => onOpenReport(post)}
          title="Report post to Faculty / Moderation"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <Flag className="h-3.5 w-3.5" />
          <span className="sr-only sm:not-sr-only">Report</span>
        </button>
      </div>

      {/* Scope & Course Chips */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {post.courseTag && (
          <span className="rounded-md bg-gsu-900 px-2 py-0.5 text-[10px] font-bold text-white">
            {post.courseTag}
          </span>
        )}
        {post.scopeTags.map((tag) => (
          <span
            key={tag}
            className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
          >
            #{tag}
          </span>
        ))}
      </div>

      {/* Body Content */}
      <p className="mt-2.5 text-[13px] leading-relaxed text-slate-800">
        {post.content}
      </p>

      {/* Optional Attachment Card */}
      {post.attachment && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gsu-100 text-gsu-800">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">
                {post.attachment.title}
              </p>
              <p className="text-[10px] text-slate-500">
                {post.attachment.type} · {post.attachment.size}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[10px] font-semibold text-gsu-800 ring-1 ring-slate-200">
            Preview
          </span>
        </div>
      )}

      {/* Reactions / Kudos / Comments Bar */}
      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleReaction(post.id, "kudos")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
              post.kudosByMe
                ? "bg-gsu-100 text-gsu-900 ring-1 ring-gsu-500/30"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Award
              className={`h-3.5 w-3.5 ${
                post.kudosByMe ? "text-gsu-700" : "text-slate-500"
              }`}
            />
            <span>Kudos</span>
            <span className="text-[11px] font-bold">{post.kudosCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleReaction(post.id, "helpful")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
              post.helpfulByMe
                ? "bg-amber-100 text-amber-950 ring-1 ring-amber-500/30"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ThumbsUp
              className={`h-3.5 w-3.5 ${
                post.helpfulByMe ? "text-amber-700" : "text-slate-500"
              }`}
            />
            <span>Helpful</span>
            <span className="text-[11px] font-bold">{post.helpfulCount}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCommentsOpen((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            commentsOpen
              ? "bg-slate-900 text-white"
              : "bg-slate-50 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>{post.commentsCount}</span>
          <span className="text-[11px]">
            {post.commentsCount === 1 ? "Reply" : "Replies"}
          </span>
        </button>
      </div>

      {/* Expandable Comments Thread */}
      {commentsOpen && (
        <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
          {post.comments.map((comment) => (
            <div
              key={comment.id}
              className="rounded-xl bg-slate-50 px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800">
                    {comment.authorName}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200">
                    {comment.authorRole}
                    {comment.level ? ` · ${comment.level}` : ""}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {comment.timestamp}
                </span>
              </div>
              <p className="mt-1 text-slate-700 leading-relaxed">
                {comment.content}
              </p>
            </div>
          ))}

          <form onSubmit={handleSubmitComment} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={draftComment}
              onChange={(e) => setDraftComment(e.target.value)}
              placeholder="Reply to thread as Ibrahim (300L)..."
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-gsu-600 focus:outline-none focus:ring-2 focus:ring-gsu-600/15"
            />
            <button
              type="submit"
              disabled={!draftComment.trim()}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gsu-800 text-white disabled:opacity-40 hover:bg-gsu-900"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
