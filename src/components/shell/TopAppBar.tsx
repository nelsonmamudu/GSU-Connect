"use client";

import React from "react";
import { ShieldCheck, Sparkles, GraduationCap, MapPin } from "lucide-react";

interface TopAppBarProps {
  focusMode: boolean;
  onToggleFocusMode: () => void;
  phoneFrame: boolean;
  unreadOfficialCount: number;
}

export function TopAppBar({
  focusMode,
  onToggleFocusMode,
  unreadOfficialCount,
}: TopAppBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur-md">
      {/* Main Brand Row */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gsu-700 to-gsu-900 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-savanna-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-[15px] font-bold tracking-tight text-slate-900">
                GSU Connect
              </h1>
              <span className="inline-flex items-center rounded-full bg-gsu-50 px-1.5 py-0.5 text-[10px] font-semibold text-gsu-800 ring-1 ring-inset ring-gsu-600/20">
                300L CSC
              </span>
            </div>
            <p className="flex items-center gap-1 truncate text-[11px] text-slate-500">
              <MapPin className="h-3 w-3 shrink-0 text-gsu-600" />
              <span>Tudun Wada · Faculty of Science</span>
            </p>
          </div>
        </div>

        {/* Focus Mode ("Class in session") Toggle Pill */}
        <button
          type="button"
          onClick={onToggleFocusMode}
          aria-pressed={focusMode}
          className={`group relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
            focusMode
              ? "bg-amber-950 text-amber-100 shadow-sm ring-2 ring-amber-400/70"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full transition-colors ${
              focusMode ? "animate-pulse bg-amber-400" : "bg-slate-400"
            }`}
          />
          <span>{focusMode ? "In Class" : "Focus"}</span>
          <Sparkles
            className={`h-3.5 w-3.5 ${
              focusMode ? "text-amber-300" : "text-slate-500"
            }`}
          />
        </button>
      </div>

      {/* Active Focus Mode Banner ("Class in session" simulation) */}
      {focusMode && (
        <div className="border-t border-amber-500/20 bg-gradient-to-r from-amber-950 via-gsu-950 to-slate-900 px-4 py-2 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="h-4 w-4 shrink-0 text-amber-300" />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-amber-200">
                  Class in Session · CSC 311 (SLT 2 / Lab 2)
                </p>
                <p className="truncate text-[10px] text-slate-300">
                  Social chatter dimmed · {unreadOfficialCount > 0 ? `${unreadOfficialCount} official alert active` : "Official & urgent notices stay unlocked"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleFocusMode}
              className="shrink-0 rounded-md bg-white/10 px-2 py-1 text-[10px] font-medium text-amber-100 hover:bg-white/20"
            >
              Exit
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
