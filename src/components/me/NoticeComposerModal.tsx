"use client";

import React, { useState } from "react";
import {
  X,
  Megaphone,
  ShieldCheck,
  AlertTriangle,
  MapPin,
  Users,
  Send,
} from "lucide-react";
import { OfficialNotice, PublishRole, ScopeFilter } from "@/types/gsu";

interface NoticeComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRole: PublishRole;
  onPublishNotice: (notice: OfficialNotice) => void;
}

const ROLE_META: Record<
  PublishRole,
  {
    authorName: string;
    authorTitle: string;
    defaultScope: string;
    targetCount: number;
    refPrefix: string;
  }
> = {
  "Course Rep": {
    authorName: "Ibrahim Musa Danjuma",
    authorTitle: "300L Course Representative · Computer Science",
    defaultScope: "Dept. of Computer Science · 300L Cohort",
    targetCount: 168,
    refPrefix: "GSU/CSC/300L/REP",
  },
  HOD: {
    authorName: "Dr. Abubakar Sadiq Bello",
    authorTitle: "Head of Department, Computer Science",
    defaultScope: "Faculty of Science · All Computer Science Levels",
    targetCount: 620,
    refPrefix: "GSU/FSC/CSC/HOD",
  },
  Management: {
    authorName: "Registry · Academic Affairs Division",
    authorTitle: "Gombe State University Management",
    defaultScope: "All Tudun Wada Campus Faculties",
    targetCount: 2150,
    refPrefix: "GSU/REG/CIR",
  },
};

export function NoticeComposerModal({
  isOpen,
  onClose,
  defaultRole,
  onPublishNotice,
}: NoticeComposerModalProps) {
  const [role, setRole] = useState<PublishRole>(defaultRole);
  const [priority, setPriority] = useState<"Official" | "Urgent">("Official");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [venue, setVenue] = useState("Software Lab 2 · Faculty of Science");
  const [selectedTags, setSelectedTags] = useState<
    Exclude<ScopeFilter, "All">[]
  >(["Official", "Comp Sci", "300L"]);

  React.useEffect(() => {
    setRole(defaultRole);
  }, [defaultRole]);

  if (!isOpen) return null;

  const meta = ROLE_META[role];

  const toggleTag = (tag: Exclude<ScopeFilter, "All">) => {
    if (tag === "Official") return;
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    const newNotice: OfficialNotice = {
      id: `notice-${Date.now()}`,
      title: title.trim(),
      summary:
        body.trim().length > 120
          ? `${body.trim().slice(0, 117)}...`
          : body.trim(),
      body: body.trim(),
      authorName: meta.authorName,
      authorTitle: meta.authorTitle,
      role,
      departmentScope: meta.defaultScope,
      scopeTags: selectedTags,
      timestamp: "Just now",
      priority,
      venue: venue.trim() || undefined,
      acknowledgedCount: 1,
      totalTargetStudents: meta.targetCount,
      acknowledgedByMe: true,
      referenceCode: `${meta.refPrefix}/26/${Math.floor(20 + Math.random() * 75)}`,
    };

    onPublishNotice(newNotice);
    setTitle("");
    setBody("");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-2 sm:p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-[420px] overflow-y-auto rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/10">
        {/* Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-4 py-3.5 backdrop-blur-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gsu-900 text-savanna-300">
              <Megaphone className="h-4 w-4" />
            </span>
            <div>
              <h3
                id="composer-modal-title"
                className="text-sm font-bold text-slate-900"
              >
                Scoped Notice Composer
              </h3>
              <p className="text-[11px] text-slate-500">
                Role-verified broadcast to Home & Inbox
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Scoped Role Selector (Course Rep / HOD / Management) */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              1. Acting Scoped Role (Simulation)
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(["Course Rep", "HOD", "Management"] as PublishRole[]).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl border py-2 px-2 text-xs font-bold transition-all ${
                      role === r
                        ? "border-gsu-800 bg-gsu-900 text-white shadow-xs"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {r}
                  </button>
                )
              )}
            </div>
            <div className="mt-2 flex items-center justify-between rounded-xl bg-gsu-50/80 px-3 py-2 text-[11px] text-gsu-900 ring-1 ring-gsu-600/20">
              <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-gsu-700" />
                {meta.authorName}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-bold text-gsu-800">
                <Users className="h-3 w-3" />
                {meta.targetCount}
              </span>
            </div>
          </div>

          {/* Priority Level */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              2. Delivery Priority & Focus Bypass
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPriority("Official")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold ${
                  priority === "Official"
                    ? "border-gsu-700 bg-gsu-50 text-gsu-900"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Official Memo</span>
              </button>
              <button
                type="button"
                onClick={() => setPriority("Urgent")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold ${
                  priority === "Urgent"
                    ? "border-amber-600 bg-amber-950 text-amber-100"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Urgent (Bypasses Quiet)</span>
              </button>
            </div>
          </div>

          {/* Audience Scope Chips */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              3. Target Audience Chips
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(["Official", "Comp Sci", "300L", "Clubs"] as Exclude<
                ScopeFilter,
                "All"
              >[]).map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-gsu-800 text-white"
                        : "border border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notice Title & Body */}
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Notice Headline
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CSC 311 Practical Group B Rescheduled to 2:00 PM"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-gsu-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Campus Venue / Hall (Optional)
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Tudun Wada SLT 2 / ICT CBT Hall"
                  className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-gsu-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Official Instruction & Details
              </label>
              <textarea
                rows={3}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write clear instructions for students to read and acknowledge..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-gsu-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Submit */}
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
              className="inline-flex flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-gsu-800 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-gsu-900"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Pin & Broadcast Notice</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
