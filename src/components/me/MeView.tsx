"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Shield,
  Moon,
  EyeOff,
  Megaphone,
  Building2,
  GraduationCap,
  MapPin,
  Smartphone,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { PublishRole, StudentProfile } from "@/types/gsu";

interface MeViewProps {
  profile: StudentProfile;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  phoneFrame: boolean;
  onTogglePhoneFrame: () => void;
  selectedPublishRole: PublishRole;
  onChangePublishRole: (role: PublishRole) => void;
  onOpenComposer: () => void;
}

export function MeView({
  profile,
  focusMode,
  onToggleFocusMode,
  phoneFrame,
  onTogglePhoneFrame,
  selectedPublishRole,
  onChangePublishRole,
  onOpenComposer,
}: MeViewProps) {
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(true);
  const [hideMatricPublicly, setHideMatricPublicly] = useState(true);
  const [dmScopeRepsOnly, setDmScopeRepsOnly] = useState(false);

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Verified Student Digital ID Card */}
      <section
        aria-label="Verified Student Profile"
        className="relative overflow-hidden rounded-3xl border border-emerald-900/20 bg-gradient-to-br from-gsu-950 via-gsu-900 to-emerald-900 p-4 text-white shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-savanna-300 to-savanna-500 text-lg font-extrabold text-gsu-950 shadow-sm">
              ID
            </div>
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200 ring-1 ring-emerald-300/30">
                <BadgeCheck className="h-3.5 w-3.5 text-savanna-300" />
                <span>GSU Portal Verified</span>
              </div>
              <h2 className="mt-1 text-base font-extrabold leading-tight">
                {profile.fullName}
              </h2>
              <p className="font-mono text-[11px] text-emerald-200/90">
                {hideMatricPublicly
                  ? "GSU/2023/FSC/CSC/••42 (Masked)"
                  : profile.matricNumber}
              </p>
            </div>
          </div>
        </div>

        {/* Verified Academic Scope Pill Strip */}
        <div className="mt-4 rounded-2xl bg-black/25 p-3 backdrop-blur-xs">
          <div className="flex items-center gap-1.5 text-xs font-bold text-savanna-300">
            <GraduationCap className="h-4 w-4 shrink-0" />
            <span>
              {profile.faculty} · {profile.department} · {profile.level}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-100/85">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-savanna-300" />
              {profile.campus}
            </span>
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
              {profile.semester}
            </span>
          </div>
        </div>
      </section>

      {/* Scoped Governance & Notice Composer Card */}
      <section className="rounded-2xl border border-gsu-600/25 bg-gradient-to-b from-gsu-50/70 to-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gsu-900 text-savanna-300">
              <Megaphone className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Scoped Role & Notice Composer
              </h3>
              <p className="text-[11px] text-slate-500">
                Preview publishing permissions for authorized GSU roles
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
            Active Role Simulation:
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {profile.activeScopes.map((role) => {
              const active = selectedPublishRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => onChangePublishRole(role)}
                  className={`rounded-xl border py-2 px-2 text-xs font-bold transition-all ${
                    active
                      ? "border-gsu-800 bg-gsu-800 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenComposer}
          className="mt-3 flex w-full items-center justify-between rounded-xl bg-gsu-900 px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-gsu-950"
        >
          <span className="inline-flex items-center gap-2">
            <Building2 className="h-4 w-4 text-savanna-300" />
            <span>Open Notice Composer ({selectedPublishRole})</span>
          </span>
          <ChevronRight className="h-4 w-4 text-emerald-200" />
        </button>
      </section>

      {/* Privacy, Quiet Hours & Focus Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-gsu-700" />
          <h3 className="text-sm font-bold text-slate-900">
            Wellbeing, Quiet Hours & Privacy
          </h3>
        </div>

        {/* Toggle 1: Class Focus Mode */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Focus Mode (&ldquo;Class in Session&rdquo;)
              </p>
              <p className="text-[11px] text-slate-500">
                Dims club chatter while keeping HOD & Lecturer notices unlocked
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={focusMode}
            onClick={onToggleFocusMode}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              focusMode ? "bg-amber-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                focusMode ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Toggle 2: Night Quiet Hours */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-start gap-2.5">
            <Moon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Scheduled Quiet Hours (10:30 PM – 6:30 AM)
              </p>
              <p className="text-[11px] text-slate-500">
                Silences push pings after library closing; Urgent memos still alert
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={quietHoursEnabled}
            onClick={() => setQuietHoursEnabled((v) => !v)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              quietHoursEnabled ? "bg-gsu-700" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                quietHoursEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Toggle 3: Matric Number Privacy */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-start gap-2.5">
            <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-gsu-700" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Mask Matric Number on Public Club Threads
              </p>
              <p className="text-[11px] text-slate-500">
                Lecturers & HOD still see full verification on course hubs
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={hideMatricPublicly}
            onClick={() => setHideMatricPublicly((v) => !v)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              hideMatricPublicly ? "bg-gsu-700" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                hideMatricPublicly ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Toggle 4: Direct Message Guard */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-start gap-2.5">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Restrict DMs to Faculty of Science Peers & Staff
              </p>
              <p className="text-[11px] text-slate-500">
                Blocks unsolicited messages outside verified courses
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={dmScopeRepsOnly}
            onClick={() => setDmScopeRepsOnly((v) => !v)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              dmScopeRepsOnly ? "bg-gsu-700" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                dmScopeRepsOnly ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Desktop Phone Frame Toggle */}
        <div className="hidden md:flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-start gap-2.5">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-gsu-700" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Desktop Phone Bezel Preview Frame
              </p>
              <p className="text-[11px] text-slate-500">
                Toggle hardware frame bezel around the 412px mobile viewport
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={phoneFrame}
            onClick={onTogglePhoneFrame}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              phoneFrame ? "bg-gsu-700" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                phoneFrame ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </section>
    </div>
  );
}
