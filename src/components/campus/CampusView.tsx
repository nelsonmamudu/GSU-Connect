"use client";

import React, { useState } from "react";
import {
  Users,
  Calendar,
  MapPin,
  BadgeCheck,
  Check,
  Plus,
  Lock,
  Sparkles,
  Clock,
} from "lucide-react";
import { CampusEvent, CampusSpace } from "@/types/gsu";

interface CampusViewProps {
  spaces: CampusSpace[];
  events: CampusEvent[];
  focusMode: boolean;
  onToggleJoinSpace: (spaceId: string) => void;
  onToggleEventRsvp: (eventId: string) => void;
  onDisableFocusMode: () => void;
}

export function CampusView({
  spaces,
  events,
  focusMode,
  onToggleJoinSpace,
  onToggleEventRsvp,
  onDisableFocusMode,
}: CampusViewProps) {
  const [segment, setSegment] = useState<"Spaces" | "Events">("Spaces");
  const [bypassSocialLock, setBypassSocialLock] = useState(false);

  const socialLocked = focusMode && !bypassSocialLock;

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gsu-700">
            Tudun Wada Campus Life
          </p>
          <h2 className="text-base font-bold text-slate-900">
            Spaces, Clubs & Events
          </h2>
        </div>
        <div className="inline-flex rounded-xl bg-slate-200/80 p-1">
          {(["Spaces", "Events"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSegment(tab)}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition-all ${
                segment === tab
                  ? "bg-white text-gsu-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Focus Mode Social Distraction Shield */}
      {socialLocked && (
        <div className="rounded-2xl border border-amber-400/70 bg-gradient-to-br from-amber-950 via-slate-900 to-gsu-950 p-4 text-white shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
              <Lock className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <h3 className="text-xs font-bold text-amber-200">
                Class Focus Mode Active — Club Chatter Quietened
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                Official Faculty seminars & SIWES briefings stay unlocked below. Social club lounges are dimmed until your lecture ends.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBypassSocialLock(true)}
                  className="rounded-xl bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/25"
                >
                  Unlock Clubs Temporarily
                </button>
                <button
                  type="button"
                  onClick={onDisableFocusMode}
                  className="rounded-xl border border-amber-400/40 px-3 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-white/10"
                >
                  End Focus Mode
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spaces / Clubs List */}
      {segment === "Spaces" && (
        <div className="space-y-3">
          {spaces.map((space) => {
            const isDimmed =
              socialLocked && space.category !== "Faculty";

            return (
              <div
                key={space.id}
                className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-all ${
                  isDimmed ? "opacity-55 grayscale-[30%]" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-gsu-50 px-2 py-0.5 text-[10px] font-bold text-gsu-800">
                        {space.category}
                      </span>
                      {space.unreadPosts > 0 && !isDimmed && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          {space.unreadPosts} new
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {space.name}
                      </h3>
                      {space.verified && (
                        <BadgeCheck className="h-4 w-4 shrink-0 text-gsu-600" />
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isDimmed}
                    onClick={() => onToggleJoinSpace(space.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all disabled:cursor-not-allowed ${
                      space.joined
                        ? "border border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "bg-gsu-800 text-white hover:bg-gsu-900"
                    }`}
                  >
                    {space.joined ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Joined</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Join</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {space.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                    <Users className="h-3.5 w-3.5 text-gsu-700" />
                    {space.membersCount.toLocaleString()} members
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {space.meetingSpot}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Campus Events & Announcements Preview */}
      {segment === "Events" && (
        <div className="space-y-3">
          {events.map((evt) => {
            const isDimmed = socialLocked && !evt.official;

            return (
              <div
                key={evt.id}
                className={`rounded-2xl border bg-white p-4 shadow-xs transition-all ${
                  evt.official
                    ? "border-gsu-600/30"
                    : "border-slate-200"
                } ${isDimmed ? "opacity-55" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-gsu-900 px-2 py-0.5 text-[10px] font-bold text-white">
                      {evt.category}
                    </span>
                    {evt.official && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 ring-1 ring-emerald-600/20">
                        <Sparkles className="h-2.5 w-2.5" />
                        Official Faculty Event
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-gsu-800">
                    {evt.rsvpCount} attending
                  </span>
                </div>

                <h3 className="mt-2 text-sm font-bold leading-snug text-slate-900">
                  {evt.title}
                </h3>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  Hosted by {evt.organizer}
                </p>

                <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-700">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-gsu-700" />
                    <span className="font-semibold">{evt.dateLabel}</span>
                    <span className="text-slate-400">·</span>
                    <Clock className="h-3.5 w-3.5 text-gsu-700" />
                    <span>{evt.timeLabel}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-gsu-700" />
                    <span>{evt.venue}</span>
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    disabled={isDimmed}
                    onClick={() => onToggleEventRsvp(evt.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed ${
                      evt.going
                        ? "border border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "bg-gsu-800 text-white hover:bg-gsu-900"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{evt.going ? "RSVP Confirmed" : "RSVP to Attend"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
