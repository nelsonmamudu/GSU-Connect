"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCheck,
  Bell,
  MailOpen,
  AlertCircle,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { InboxItem } from "@/types/gsu";

interface InboxViewProps {
  items: InboxItem[];
  focusMode: boolean;
  onToggleRead: (id: string) => void;
  onMarkAllRead: () => void;
}

type InboxFilter = "All" | "Unread" | "Official" | "Course" | "Direct";

export function InboxView({
  items,
  focusMode,
  onToggleRead,
  onMarkAllRead,
}: InboxViewProps) {
  const [filter, setFilter] = useState<InboxFilter>("All");
  const [expandedId, setExpandedId] = useState<string | null>(
    items[0]?.id ?? null
  );

  const unreadCount = useMemo(
    () => items.filter((item) => item.unread).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === "Unread") return item.unread;
      if (filter === "Official") return item.category === "Official";
      if (filter === "Course") return item.category === "Course";
      if (filter === "Direct")
        return item.category === "Direct" || item.category === "Mention";
      return true;
    });
  }, [items, filter]);

  const handleSelectItem = (item: InboxItem) => {
    setExpandedId((prev) => (prev === item.id ? null : item.id));
    if (item.unread) {
      onToggleRead(item.id);
    }
  };

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gsu-700">
            Alerts & Scoped Messages
          </p>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">Inbox</h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-gsu-800 px-2 py-0.5 text-[11px] font-bold text-white">
                {unreadCount} unread
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={unreadCount === 0}
          onClick={onMarkAllRead}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <CheckCheck className="h-3.5 w-3.5 text-gsu-700" />
          <span>Mark all read</span>
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(["All", "Unread", "Official", "Course", "Direct"] as InboxFilter[]).map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                filter === tab
                  ? "bg-gsu-800 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab}
            </button>
          )
        )}
      </div>

      {focusMode && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
          <Bell className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            <strong>Focus Mode:</strong> Non-urgent @mentions are muted; HOD & Lecturer alerts remain prioritized at the top.
          </span>
        </div>
      )}

      {/* Messages & Notifications List */}
      {filteredItems.length > 0 ? (
        <div className="space-y-2.5">
          {filteredItems.map((item) => {
            const isExpanded = expandedId === item.id;
            const isMentionDimmed = focusMode && item.category === "Mention";

            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-2xl border transition-all ${
                  item.unread
                    ? "border-gsu-600/35 bg-white shadow-xs"
                    : "border-slate-200 bg-slate-50/70"
                } ${isMentionDimmed ? "opacity-60" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectItem(item)}
                  className="flex w-full items-start gap-3 p-3.5 text-left"
                >
                  {/* Unread Dot + Category Icon */}
                  <div className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gsu-50 text-gsu-800">
                    {item.category === "Official" ? (
                      <ShieldCheck className="h-4 w-4 text-gsu-700" />
                    ) : item.urgent ? (
                      <AlertCircle className="h-4 w-4 text-amber-700" />
                    ) : (
                      <MessageCircle className="h-4 w-4 text-slate-600" />
                    )}
                    {item.unread && (
                      <span
                        aria-label="Unread indicator"
                        className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-gsu-600"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate text-xs font-bold text-slate-900">
                          {item.sender}
                        </span>
                        {item.courseCode && (
                          <span className="shrink-0 rounded bg-gsu-900 px-1.5 py-0.2 text-[10px] font-bold text-white">
                            {item.courseCode}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-[10px] font-medium text-slate-400">
                        {item.timestamp}
                      </span>
                    </div>

                    <p
                      className={`mt-0.5 text-xs ${
                        item.unread
                          ? "font-bold text-slate-900"
                          : "font-medium text-slate-700"
                      }`}
                    >
                      {item.subject}
                    </p>
                    <p
                      className={`mt-1 text-xs leading-relaxed text-slate-600 ${
                        isExpanded ? "" : "line-clamp-2"
                      }`}
                    >
                      {item.preview}
                    </p>
                  </div>
                </button>

                {isExpanded && (
                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-[11px]">
                    <span className="text-slate-500">
                      Channel: <strong>{item.category}</strong> ({item.senderRole})
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleRead(item.id)}
                      className="inline-flex items-center gap-1 font-semibold text-gsu-800 hover:underline"
                    >
                      <MailOpen className="h-3.5 w-3.5" />
                      <span>{item.unread ? "Mark read" : "Mark unread"}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-xs font-bold text-slate-700">
            All caught up in &ldquo;{filter}&rdquo;
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            No pending notifications matching this filter.
          </p>
        </div>
      )}
    </div>
  );
}
