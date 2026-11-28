"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Clock,
  MapPin,
  FileText,
  CheckSquare,
  Square,
  HelpCircle,
  Download,
  Check,
  Award,
  Send,
  Pin,
  UserCheck,
} from "lucide-react";
import { CourseHubItem } from "@/types/gsu";

type CourseSubTab = "Updates" | "Materials" | "Tasks" | "Q&A";

interface AcademicsViewProps {
  courses: CourseHubItem[];
  onToggleTask: (courseCode: string, taskId: string) => void;
  onToggleDownloadMaterial: (courseCode: string, materialId: string) => void;
  onAskQuestion: (courseCode: string, questionText: string) => void;
}

const SUB_TABS: CourseSubTab[] = ["Updates", "Materials", "Tasks", "Q&A"];

export function AcademicsView({
  courses,
  onToggleTask,
  onToggleDownloadMaterial,
  onAskQuestion,
}: AcademicsViewProps) {
  const [selectedCode, setSelectedCode] = useState<string>(
    courses[0]?.code ?? "CSC 311"
  );
  const [activeSubTab, setActiveSubTab] = useState<CourseSubTab>("Updates");
  const [newQuestion, setNewQuestion] = useState("");

  const activeCourse =
    courses.find((c) => c.code === selectedCode) ?? courses[0];

  const completedTasksCount = activeCourse.tasks.filter((t) => t.completed).length;
  const totalTasksCount = activeCourse.tasks.length;
  const dynamicTaskRatio =
    totalTasksCount > 0
      ? Math.round((completedTasksCount / totalTasksCount) * 100)
      : activeCourse.progressPercent;

  const blendedProgress = Math.round(
    (activeCourse.progressPercent + dynamicTaskRatio) / 2
  );

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onAskQuestion(activeCourse.code, trimmed);
    setNewQuestion("");
  };

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Semester Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gsu-700">
            First Semester · 2026/2027
          </p>
          <h2 className="text-base font-bold text-slate-900">
            300L Course Hub
          </h2>
        </div>
        <span className="rounded-xl bg-gsu-50 px-2.5 py-1 text-xs font-bold text-gsu-800 ring-1 ring-gsu-600/20">
          {courses.reduce((acc, c) => acc + c.units, 0)} Credit Units
        </span>
      </div>

      {/* Horizontal Course Switcher Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {courses.map((course) => {
          const isSelected = course.code === activeCourse.code;
          return (
            <button
              key={course.code}
              type="button"
              onClick={() => setSelectedCode(course.code)}
              className={`shrink-0 rounded-2xl border px-3.5 py-2 text-left transition-all ${
                isSelected
                  ? "border-gsu-800 bg-gsu-900 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-gsu-300"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold">{course.code}</span>
                <span
                  className={`rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                    isSelected
                      ? "bg-white/15 text-savanna-200"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {course.units}U
                </span>
              </div>
              <p
                className={`mt-0.5 max-w-[130px] truncate text-[10px] ${
                  isSelected ? "text-emerald-100" : "text-slate-500"
                }`}
              >
                {course.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Featured Course Hero Card with Progress Bar */}
      <div className="overflow-hidden rounded-2xl border border-emerald-900/15 bg-gradient-to-br from-gsu-950 via-gsu-900 to-emerald-900 p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-savanna-200">
              <BookOpen className="h-3 w-3" />
              <span>{activeCourse.code} · Core 300L</span>
            </div>
            <h3 className="mt-1.5 text-base font-bold leading-snug">
              {activeCourse.title}
            </h3>
            <p className="mt-0.5 text-xs text-emerald-100/90">
              Lecturer: <span className="font-semibold text-white">{activeCourse.lecturer}</span>
            </p>
          </div>
          <div className="rounded-xl bg-white/10 px-2.5 py-1.5 text-right backdrop-blur-xs">
            <span className="block text-[10px] text-emerald-200">Attendance</span>
            <span className="text-sm font-extrabold text-savanna-300">
              {activeCourse.attendancePercent}%
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-emerald-100">
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0 text-savanna-300" />
            <span className="truncate">{activeCourse.schedule}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-savanna-300" />
            <span className="truncate">{activeCourse.venue}</span>
          </div>
        </div>

        {/* Syllabus & CA Progress Bar */}
        <div className="mt-4 rounded-xl bg-black/25 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-100">
              Semester Syllabus & CA Progress
            </span>
            <span className="font-bold text-savanna-300">
              {blendedProgress}% Complete
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-savanna-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${blendedProgress}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-emerald-200/80">
            <span>
              Tasks done: {completedTasksCount}/{totalTasksCount}
            </span>
            <span>Next: {activeCourse.nextClassIn}</span>
          </div>
        </div>
      </div>

      {/* 4 Course Hub Sub-Tabs: Updates, Materials, Tasks, Q&A */}
      <div
        role="tablist"
        aria-label="Course Hub Sections"
        className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/75 p-1"
      >
        {SUB_TABS.map((tab) => {
          const isActive = activeSubTab === tab;
          const badge =
            tab === "Updates"
              ? activeCourse.updates.length
              : tab === "Materials"
                ? activeCourse.materials.length
                : tab === "Tasks"
                  ? activeCourse.tasks.filter((t) => !t.completed).length
                  : activeCourse.qa.length;

          return (
            <button
              key={tab}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => setActiveSubTab(tab)}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-gsu-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>{tab}</span>
              {badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    isActive
                      ? "bg-gsu-100 text-gsu-800"
                      : "bg-slate-300/70 text-slate-700"
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Sub-Tab Content Panels */}
      {activeSubTab === "Updates" && (
        <div className="space-y-3">
          {activeCourse.updates.map((upd) => (
            <div
              key={upd.id}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {upd.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                      <Pin className="h-2.5 w-2.5" />
                      Pinned
                    </span>
                  )}
                  <span className="rounded-md bg-gsu-50 px-2 py-0.5 text-[10px] font-semibold text-gsu-800">
                    {upd.role}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {upd.timestamp}
                </span>
              </div>
              <h4 className="mt-2 text-xs font-bold text-slate-900">
                {upd.title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {upd.body}
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-500">
                Posted by {upd.author}
              </p>
            </div>
          ))}
        </div>
      )}

      {activeSubTab === "Materials" && (
        <div className="space-y-2.5">
          {activeCourse.materials.map((mat) => (
            <div
              key={mat.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gsu-50 text-gsu-800 ring-1 ring-gsu-600/15">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                      {mat.week}
                    </span>
                    <span className="text-[10px] font-semibold text-gsu-700">
                      {mat.fileType} · {mat.fileSize}
                    </span>
                  </div>
                  <h4 className="mt-1 truncate text-xs font-bold text-slate-900">
                    {mat.title}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Uploaded by {mat.uploadedBy}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onToggleDownloadMaterial(activeCourse.code, mat.id)
                }
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  mat.downloaded
                    ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300"
                    : "bg-gsu-800 text-white hover:bg-gsu-900"
                }`}
              >
                {mat.downloaded ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Offline</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {activeSubTab === "Tasks" && (
        <div className="space-y-2.5">
          {activeCourse.tasks.map((task) => (
            <div
              key={task.id}
              onClick={() => onToggleTask(activeCourse.code, task.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onToggleTask(activeCourse.code, task.id);
                }
              }}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all ${
                task.completed
                  ? "border-emerald-200 bg-emerald-50/40"
                  : "border-slate-200 bg-white hover:border-gsu-300"
              }`}
            >
              <div className="mt-0.5 text-gsu-700">
                {task.completed ? (
                  <CheckSquare className="h-5 w-5 text-emerald-600" />
                ) : (
                  <Square className="h-5 w-5 text-slate-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                    {task.type}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    <Award className="h-3 w-3" />
                    {task.weight}
                  </span>
                </div>
                <h4
                  className={`mt-1 text-xs font-bold ${
                    task.completed
                      ? "line-through text-slate-500"
                      : "text-slate-900"
                  }`}
                >
                  {task.title}
                </h4>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
                  <span>{task.dueDate}</span>
                  <span className="font-medium text-slate-600">
                    {task.submissionMode}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeSubTab === "Q&A" && (
        <div className="space-y-3">
          <form
            onSubmit={handleSubmitQuestion}
            className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
          >
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Ask Lecturer or Course Rep ({activeCourse.code})
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="Ask about lab grading, algorithm proofs, or venue..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-gsu-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newQuestion.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-gsu-800 px-3 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-gsu-900"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Ask</span>
              </button>
            </div>
          </form>

          {activeCourse.qa.length > 0 ? (
            activeCourse.qa.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                    <HelpCircle className="h-3.5 w-3.5 text-gsu-700" />
                    {item.askedBy} · {item.timestamp}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.resolved
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {item.resolved ? "Resolved" : "Awaiting Reply"}
                  </span>
                </div>
                <p className="text-xs font-bold leading-relaxed text-slate-900">
                  {item.question}
                </p>

                {item.lecturerReply && (
                  <div className="rounded-xl border border-gsu-200 bg-gsu-50/70 p-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-gsu-900">
                      <UserCheck className="h-3.5 w-3.5 text-gsu-700" />
                      <span>{item.lecturerReply.responder}</span>
                      <span className="rounded bg-white px-1.5 py-0.2 text-[10px] text-gsu-800">
                        {item.lecturerReply.role}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                      {item.lecturerReply.answer}
                    </p>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
              No questions posted for {activeCourse.code} yet. Be the first to ask above!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
