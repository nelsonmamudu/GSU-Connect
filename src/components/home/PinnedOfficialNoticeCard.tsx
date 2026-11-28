"use client";

import React, { useState } from "react";
import {
  Pin,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  ChevronDown,
  ChevronUp,
  Eye,
  AlertTriangle,
} from "lucide-react";
import { OfficialNotice } from "@/types/gsu";

interface PinnedOfficialNoticeCardProps {
  notice: OfficialNotice;
  onToggleAcknowledge: (id: string) => void;
}

export function PinnedOfficialNoticeCard({
  notice,
  onToggleAcknowledge,
}: PinnedOfficialNoticeCardProps) {
  const [expanded, setExpanded] = useState(false);

  const readRatePercent = Math.min(
    100,
    Math.round((notice.acknowledgedCount / notice.totalTargetStudents) * 100)
  );

  const isUrgent = notice.priority === "Urgent";

  return (
    <article
      className={`overflow-hidden rounded-2xl border shadow-sm transition-all ${
        isUrgent
          ? "border-amber-400/70 bg-gradient-to-b from-amber-50/90 via-white to-white"
          : "border-gsu-600/30 bg-gradient-to-b from-gsu-50/70 via-white to-white"
      }`}
    >
      {/* Top Status Strip */}
      <div
        className={`flex items-center justify-between px-3.5 py-2 text-[11px] font-semibold ${
          isUrgent
            ? "bg-amber-950 text-amber-100"
            : "bg-gsu-900 text-emerald-50"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <Pin className="h-3.5 w-3.5 rotate-12 text-savanna-300" />
          <span>PINNED OFFICIAL NOTICE</span>
          <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wider">
            {notice.role}
          </span>
        </div>
        <span className="font-mono text-[10px] opacity-80">
          {notice.timestamp}
        </span>
      </div>

      <div className="p-4">
        {/* Reference + Priority */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600">
            <ShieldCheck className="h-3 w-3 text-gsu-700" />
            {notice.referenceCode}
          </span>
          {isUrgent && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
              <AlertTriangle className="h-3 w-3" />
              Action Required
            </span>
          )}
        </div>

        {/* Headline & Summary */}
        <h2 className="text-[15px] font-bold leading-snug text-slate-900">
          {notice.title}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
          {notice.summary}
        </p>

        {expanded && (
          <div className="mt-2.5 rounded-xl border border-slate-200/80 bg-slate-50/90 p-3 text-xs leading-relaxed text-slate-700">
            {notice.body}
          </div>
        )}

        {/* Venue & Author Metadata */}
        <div className="mt-3 flex flex-col gap-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
          {notice.venue && (
            <div className="flex items-center gap-1.5 font-medium text-slate-800">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-gsu-700" />
              <span>{notice.venue}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-slate-500">
            <span className="truncate">
              Signed: <strong className="text-slate-700">{notice.authorName}</strong> ({notice.authorTitle})
            </span>
          </div>
        </div>

        {/* Read-Rate Progress Bar Preview */}
        <div className="mt-3.5 rounded-xl bg-slate-50 p-2.5 ring-1 ring-inset ring-slate-200/75">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
              <Eye className="h-3.5 w-3.5 text-gsu-700" />
              300L Cohort Read-Rate
            </span>
            <span className="font-bold text-gsu-800">
              {notice.acknowledgedCount}/{notice.totalTargetStudents} ({readRatePercent}%)
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-gsu-600 to-emerald-500 transition-all duration-500"
              style={{ width: `${readRatePercent}%` }}
            />
          </div>
          <p className="mt-1 text-[10px] text-slate-500">
            Scope: {notice.departmentScope}
          </p>
        </div>

        {/* Interactive Actions Row */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>{expanded ? "Less detail" : "Read full memo"}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleAcknowledge(notice.id)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition-all ${
              notice.acknowledgedByMe
                ? "border border-emerald-300 bg-emerald-50 text-emerald-900"
                : "bg-gsu-800 text-white hover:bg-gsu-900 active:scale-[0.99]"
            }`}
          >
            <CheckCircle2
              className={`h-4 w-4 ${
                notice.acknowledgedByMe ? "text-emerald-600" : "text-savanna-300"
              }`}
            />
            <span>
              {notice.acknowledgedByMe
                ? "Acknowledged ✓"
                : "Acknowledge Notice"}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
