"use client";

import React from "react";
import { Lock } from "lucide-react";
import { ScopeFilter } from "@/types/gsu";

interface ScopeFilterChipsProps {
  activeScope: ScopeFilter;
  onSelectScope: (scope: ScopeFilter) => void;
  focusMode: boolean;
  counts: Record<ScopeFilter, number>;
}

const SCOPES: ScopeFilter[] = ["All", "Official", "Comp Sci", "300L", "Clubs"];

export function ScopeFilterChips({
  activeScope,
  onSelectScope,
  focusMode,
  counts,
}: ScopeFilterChipsProps) {
  return (
    <div className="sticky top-[57px] z-20 -mx-4 border-b border-slate-200/80 bg-slate-50/95 px-4 py-2.5 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {SCOPES.map((scope) => {
          const isSelected = activeScope === scope;
          const isClubsLocked = focusMode && scope === "Clubs";

          return (
            <button
              key={scope}
              type="button"
              onClick={() => onSelectScope(scope)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                isSelected
                  ? "bg-gsu-800 text-white shadow-sm ring-1 ring-gsu-900"
                  : isClubsLocked
                    ? "border border-amber-300/70 bg-amber-50/80 text-amber-900/70"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-gsu-300 hover:bg-gsu-50/50"
              }`}
            >
              {isClubsLocked && <Lock className="h-3 w-3 text-amber-700" />}
              <span>{scope}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {counts[scope]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
