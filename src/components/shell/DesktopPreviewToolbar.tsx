"use client";

import React from "react";
import { Smartphone, Monitor, ShieldAlert, PenSquare, CheckCircle2 } from "lucide-react";
import { PublishRole } from "@/types/gsu";

interface DesktopPreviewToolbarProps {
  phoneFrame: boolean;
  onTogglePhoneFrame: () => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onOpenComposer: () => void;
  selectedPublishRole: PublishRole;
}

export function DesktopPreviewToolbar({
  phoneFrame,
  onTogglePhoneFrame,
  focusMode,
  onToggleFocusMode,
  onOpenComposer,
  selectedPublishRole,
}: DesktopPreviewToolbarProps) {
  return (
    <div className="hidden md:flex mx-auto mb-4 w-full max-w-4xl items-center justify-between gap-4 rounded-2xl border border-emerald-900/15 bg-white/90 px-4 py-2.5 shadow-sm backdrop-blur-md">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gsu-900 px-2.5 py-1 text-[11px] font-semibold text-emerald-100">
          <CheckCircle2 className="h-3.5 w-3.5 text-savanna-300" />
          Phase 1 Pilot Preview
        </span>
        <p className="text-xs text-slate-600">
          Gombe State University ·{" "}
          <span className="font-semibold text-slate-900">
            Faculty of Science · Computer Science (300L)
          </span>
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onTogglePhoneFrame}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
            phoneFrame
              ? "border-gsu-700 bg-gsu-50 text-gsu-900"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          {phoneFrame ? (
            <>
              <Smartphone className="h-3.5 w-3.5 text-gsu-700" />
              <span>Phone Bezel (412px)</span>
            </>
          ) : (
            <>
              <Monitor className="h-3.5 w-3.5 text-slate-600" />
              <span>Clean Column (430px)</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleFocusMode}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
            focusMode
              ? "border-amber-600 bg-amber-950 text-amber-100"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <ShieldAlert
            className={`h-3.5 w-3.5 ${
              focusMode ? "text-amber-300" : "text-slate-500"
            }`}
          />
          <span>{focusMode ? "Focus Mode: ON" : "Simulate Class Focus"}</span>
        </button>

        <button
          type="button"
          onClick={onOpenComposer}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gsu-800 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-gsu-900"
        >
          <PenSquare className="h-3.5 w-3.5" />
          <span>Post as {selectedPublishRole}</span>
        </button>
      </div>
    </div>
  );
}
