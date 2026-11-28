"use client";

import React from "react";
import {
  Home,
  BookOpen,
  Compass,
  Inbox,
  UserCheck,
  Lock,
} from "lucide-react";
import { NavTabId } from "@/types/gsu";

interface BottomNavProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  unreadInboxCount: number;
  unacknowledgedCount: number;
  focusMode: boolean;
}

const NAV_ITEMS: {
  id: NavTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "academics", label: "Academics", icon: BookOpen },
  { id: "campus", label: "Campus", icon: Compass },
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "me", label: "Me", icon: UserCheck },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  unreadInboxCount,
  unacknowledgedCount,
  focusMode,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className="sticky bottom-0 z-30 border-t border-slate-200/90 bg-white/95 px-2 pt-1.5 pb-2.5 backdrop-blur-md"
    >
      <ul className="grid grid-cols-5 items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const isSocialDimmed = focusMode && item.id === "campus";

          const badgeCount =
            item.id === "inbox"
              ? unreadInboxCount
              : item.id === "home"
                ? unacknowledgedCount
                : 0;

          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex w-full flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition-all ${
                  isActive
                    ? "bg-gsu-50 text-gsu-800 font-semibold"
                    : isSocialDimmed
                      ? "text-slate-400 opacity-65 hover:opacity-90"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                <div className="relative flex h-6 w-6 items-center justify-center">
                  <Icon
                    className={`h-[19px] w-[19px] transition-transform ${
                      isActive ? "scale-105 stroke-[2.4]" : "stroke-[1.9]"
                    }`}
                  />
                  {badgeCount > 0 && (
                    <span
                      className={`absolute -top-1 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white shadow-sm ${
                        item.id === "home" ? "bg-amber-600" : "bg-gsu-700"
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                  {isSocialDimmed && (
                    <span
                      title="Social clubs dimmed during Class Focus Mode"
                      className="absolute -bottom-0.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-900 text-amber-200"
                    >
                      <Lock className="h-2 w-2" />
                    </span>
                  )}
                </div>
                <span className="text-[11px] leading-tight">{item.label}</span>
                {isActive && (
                  <span className="mt-0.5 h-1 w-5 rounded-full bg-gsu-700" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
