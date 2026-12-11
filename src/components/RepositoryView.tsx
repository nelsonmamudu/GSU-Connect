import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, FileText, Folder, Search, Upload, Users, GraduationCap, Plus } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/Button';
import { GlassSheet } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';
import { ListGroup, ListRow } from './ui/ListGroup';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { StateBlock } from './ui/StateBlock';
import { SkeletonRows } from './ui/DataState';
import { haptic } from '../lib/haptics';
import { formatShortTime } from '../types';
import type { AppUser } from '../types';

interface RepositoryFile {
  id: string;
  name: string;
  course?: string;
  type?: string;
  sizeBytes?: number;
  uploadedBy?: string;
  createdAt?: string;
  url?: string;
}

interface RepositoryCourse {
  id: string;
  code: string;
  name: string;
  fileCount?: number;
  color?: string;
}

interface RepositoryViewProps {
  currentUser: AppUser;
  files?: RepositoryFile[];
  filesLoading?: boolean;
  filesError?: string | null;
  onRetryFiles?: () => void;
  courses?: RepositoryCourse[];
  coursesLoading?: boolean;
  onOpenFile?: (fileId: string) => void;
  onOpenCourse?: (courseId: string) => void;
  onUpload?: () => void;
  onOpenFolder?: (folderId: string) => void;
  folders?: { id: string; name: string; fileCount: number }[];
}

export const RepositoryView: React.FC<RepositoryViewProps> = ({
  currentUser,
  files = [],
  filesLoading,
  filesError,
  onRetryFiles,
  courses = [],
  coursesLoading,
  onOpenFile,
  onOpenCourse,
  onUpload,
  onOpenFolder,
  folders = [],
}) => {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'courses' | 'recent' | 'folders'>('courses');

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => (f.name || '').toLowerCase().includes(q) || (f.course || '').toLowerCase().includes(q));
  }, [files, query]);

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((c) => (c.code || '').toLowerCase().includes(q) || (c.name || '').toLowerCase().includes(q));
  }, [courses, query]);

  return (
    <div data-shell-screen="repository" className="mx-auto w-full max-w-[760px] space-y-5 pb-6">
      {/* Header */}
      <section className="flex items-center justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-2">Repository</p>
          <h1 className="font-display text-[26px] font-bold leading-tight text-ink">Library</h1>
        </div>
        {onUpload && (
          <button type="button" onClick={() => { haptic('light'); onUpload(); }} aria-label="Upload file" className="gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-4 text-[14px] font-semibold text-on-brand shadow-[0_2px_6px_rgba(18,105,76,0.35)]">
            <Upload className="h-4 w-4" aria-hidden="true" />
            Upload
          </button>
        )}
      </section>

      {/* Search */}
      <div className="glass-bar sticky top-0 z-10 -mx-4 px-4 py-2.5">
        <label className="flex min-h-[44px] items-center gap-2.5 rounded-full bg-fill px-4">
          <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search files and courses"
            aria-label="Search repository"
            className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2"
          />
        </label>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {(['courses','recent','folders'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { haptic('selection'); setTab(t); }}
            className={`min-h-[40px] rounded-full px-4 text-[13px] font-semibold capitalize transition-colors ${
              tab === t ? 'bg-brand text-on-brand' : 'bg-surface text-ink-2 ring-[0.5px] ring-line hover:text-ink'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'courses' && (
        <section aria-label="Courses" className="space-y-2.5">
          {coursesLoading && filteredCourses.length === 0 ? (
            <SkeletonRows label="Loading courses…" rows={4} className="-mx-4" />
          ) : filteredCourses.length === 0 ? (
            <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
              <StateBlock kind="empty" icon={BookOpen} title="No courses yet" body="Courses with shared files will appear here." />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {filteredCourses.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => { haptic('light'); onOpenCourse?.(c.id); }}
                  className="gx-press flex items-center gap-3 rounded-[22px] bg-surface p-3.5 text-left ring-[0.5px] ring-line hover:bg-sunken/40"
                >
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white"
                    style={{ background: c.color || 'linear-gradient(135deg, #8b5cf6, #c4b5fd)' }}
                  >
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-ink">{c.code}</span>
                    <span className="block truncate text-[12px] text-ink-2">{c.name}</span>
                    {typeof c.fileCount === 'number' && <span className="block text-[11px] text-ink-3">{c.fileCount} files</span>}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'recent' && (
        <section aria-label="Recent files" className="space-y-2.5">
          {filesLoading && filteredFiles.length === 0 ? (
            <SkeletonRows label="Loading files…" rows={4} className="-mx-4" />
          ) : filesError && filteredFiles.length === 0 ? (
            <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
              <StateBlock kind="error" title="Could not load files" body={filesError} actionLabel="Try again" onAction={onRetryFiles} />
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
              <StateBlock kind="empty" icon={FileText} title="No files yet" body="Upload a file to share with campus." actionLabel={onUpload ? 'Upload file' : undefined} onAction={onUpload} />
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFiles.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => { haptic('light'); onOpenFile?.(f.id); }}
                  className="block w-full rounded-[22px] bg-surface p-4 text-left ring-[0.5px] ring-line hover:bg-sunken/40"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-soft text-sky-ink">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold text-ink">{f.name}</p>
                      <p className="mt-0.5 truncate text-[12px] text-ink-2">
                        {f.course || 'General'}{f.uploadedBy ? ` · ${f.uploadedBy}` : ''}{f.createdAt ? ` · ${formatShortTime(f.createdAt as any)}` : ''}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'folders' && (
        <section aria-label="Folders" className="space-y-2.5">
          {folders.length === 0 ? (
            <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
              <StateBlock kind="empty" icon={Folder} title="No folders yet" body="Create a folder to organise your files." />
            </div>
          ) : (
            <div className="space-y-2.5">
              {folders.map((fd) => (
                <button
                  key={fd.id}
                  type="button"
                  onClick={() => { haptic('light'); onOpenFolder?.(fd.id); }}
                  className="block w-full rounded-[22px] bg-surface p-4 text-left ring-[0.5px] ring-line hover:bg-sunken/40"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold-soft text-gold-ink">
                      <Folder className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold text-ink">{fd.name}</p>
                      <p className="mt-0.5 text-[12px] text-ink-2">{fd.fileCount} files</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
