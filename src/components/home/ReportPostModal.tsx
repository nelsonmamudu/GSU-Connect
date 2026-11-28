"use client";

import React, { useState } from "react";
import { Flag, X, ShieldAlert, CheckCircle2 } from "lucide-react";
import { FeedPost } from "@/types/gsu";

interface ReportPostModalProps {
  post: FeedPost | null;
  onClose: () => void;
  onSubmitReport: (postId: string, reason: string, details: string) => void;
}

const REPORT_REASONS = [
  "Misleading exam / venue / CA date rumor",
  "Impersonating Lecturer, HOD, or Course Rep",
  "Harassment or off-topic spam in academic scope",
  "Unverified external payment / handout link",
];

export function ReportPostModal({
  post,
  onClose,
  onSubmitReport,
}: ReportPostModalProps) {
  const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!post) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitReport(post.id, selectedReason, details);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setDetails("");
      onClose();
    }, 1100);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-3 backdrop-blur-xs"
    >
      <div className="w-full max-w-[400px] overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/10">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Flag className="h-4 w-4" />
            </span>
            <div>
              <h3
                id="report-modal-title"
                className="text-sm font-bold text-slate-900"
              >
                Report Feed Item
              </h3>
              <p className="text-[11px] text-slate-500">
                Faculty of Science · Trust & Safety Queue
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h4 className="mt-3 text-sm font-bold text-slate-900">
              Flagged for Departmental Review
            </h4>
            <p className="mt-1 text-xs text-slate-600">
              CS Moderators & Staff Adviser have received an anonymized report receipt.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
            <div className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
              <span className="font-semibold text-slate-800">
                {post.authorName}
              </span>{" "}
              ({post.authorRole}): &ldquo;{post.content.slice(0, 88)}...&rdquo;
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Select violation category
              </label>
              {REPORT_REASONS.map((reason) => (
                <label
                  key={reason}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
                    selectedReason === reason
                      ? "border-red-500 bg-red-50/60 font-semibold text-red-950"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    checked={selectedReason === reason}
                    onChange={() => setSelectedReason(reason)}
                    className="accent-red-600"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Optional context for Course Rep / Staff Adviser
              </label>
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="e.g. Official timetable from HOD says Hall B, not SLT 1..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
              <span>Your matric identity stays masked from the post author.</span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-red-700"
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
