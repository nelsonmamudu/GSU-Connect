import React, { useEffect, useMemo, useRef, useState } from 'react';
import './library.css';
import {
  BookOpen,
  Check,
  Download,
  FileText,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createAcademicResource,
  deleteAcademicResource,
  incrementResourceDownload,
  reviewScopedItem,
} from '../services/supabaseService';
import {
  canReviewScopedItem,
  getScopedPublishMode,
  ScopeTier,
  usePermissions,
} from '../config/permissions';
import { saveFileToDevice } from '../lib/saveFile';
import {
  fetchResourceBlob,
  getOfflineResourceBlob,
  offlineSaveErrorMessage,
  useOfflineLibrary,
  type OfflineResourceMeta,
} from '../lib/offlineLibrary';
import { FilePreviewModal } from './FilePreviewModal';
import { Chip, ChipRow, SheetPicker } from './ui';

import {
  AcademicResource,
  AppUser,
  DepartmentItem,
  formatFileSize,
  formatFacultyLabel,
  GSU_FACULTIES,
  isAdminUser,
  MAX_RESOURCE_FILE_BYTES,
  RESOURCE_CATEGORIES,
  RESOURCE_LEVELS,
  ResourceCategory,
  ResourceLevel,
} from '../types';
import { haptic } from '../lib/haptics';
import { GlassSheet } from './ui/Glass';
import { useSheetOpen } from './ui/Glass';

interface RepositoryViewProps {
  currentUser: AppUser;
  resources: AcademicResource[];
  departments: DepartmentItem[];
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  /** Incremented by Create → Share a file / Material to open the upload sheet. */
  composeNonce?: number;
  /** Preselected category for Create → Share a file vs Material. */
  initialCategory?: ResourceCategory;
  /** Live connectivity from the shell; gates new downloads, never saved files. */
  isOnline?: boolean;
}

function resourceFromOfflineMeta(meta: OfflineResourceMeta): AcademicResource {
  return {
    id: meta.id,
    title: meta.title,
    description: meta.description,
    category: meta.category as AcademicResource['category'],
    faculty: meta.faculty,
    department: meta.department,
    level: meta.level as AcademicResource['level'],
    courseCode: meta.courseCode,
    fileName: meta.fileName,
    mimeType: meta.mimeType,
    fileSizeBytes: meta.fileSizeBytes,
    fileData: meta.sourceUrl,
    downloadCount: 0,
    authorId: '',
    authorName: meta.authorName,
    authorRole: 'student',
    approvalStatus: 'approved',
    createdAt: null,
  };
}

export const RepositoryView: React.FC<RepositoryViewProps> = ({
  currentUser,
  resources,
  departments,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  composeNonce = 0,
  initialCategory,
  isOnline = true,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [onlyCourses, setOnlyCourses] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<AcademicResource | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [previewIsOffline, setPreviewIsOffline] = useState(false);
  const [openingPreviewId, setOpeningPreviewId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [confirmRemoveOfflineId, setConfirmRemoveOfflineId] = useState<string | null>(null);
  const offline = useOfflineLibrary(currentUser.uid);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Upload form state
  const userDeptObj = useMemo(
    () => departments.find((d) => d.name === currentUser.department),
    [departments, currentUser.department]
  );

  const [title, setTitle] = useState('');
  const [uploadScopeTier, setUploadScopeTier] = useState<ScopeTier>('department');
  const [courseCode, setCourseCode] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('Past Questions');
  const [uploadFaculty, setUploadFaculty] = useState<string>(
    userDeptObj?.faculty || GSU_FACULTIES[0]
  );
  const [uploadDepartment, setUploadDepartment] = useState<string>(
    currentUser.department || departments[0]?.name || 'Science Laboratory Technology'
  );
  const [uploadLevel, setUploadLevel] = useState<ResourceLevel>(
    currentUser.level === 'Staff' ? 'General' : (currentUser.level as ResourceLevel)
  );
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const facultyOptions = useMemo(() => {
    const set = new Set<string>(GSU_FACULTIES);
    departments.forEach((d) => {
      if (d.faculty) set.add(d.faculty);
    });
    return Array.from(set).sort();
  }, [departments]);

  const uploadDepartments = useMemo(() => {
    const matching = departments.filter((d) => d.faculty === uploadFaculty);
    return matching.length > 0 ? matching : departments;
  }, [departments, uploadFaculty]);

  const permissions = usePermissions(currentUser);

  const scopedItemFor = (item: AcademicResource) => ({
    scopeTier: item.scopeTier || 'department',
    targetFaculty: item.targetFaculty || item.faculty,
    targetDepartment: item.targetDepartment || item.department,
    targetLevel: item.targetLevel || (item.level === 'General' ? null : item.level),
  });
  const isPendingMaterial = (item: AcademicResource) =>
    item.approvalStatus === 'pending';
  const isRejectedMaterial = (item: AcademicResource) =>
    item.approvalStatus === 'rejected';
  const canReviewMaterial = (item: AcademicResource) =>
    isPendingMaterial(item) && canReviewScopedItem(currentUser, scopedItemFor(item));

  const reviewQueue = useMemo(
    () => resources.filter(canReviewMaterial),
    // canReviewMaterial depends on these profile fields.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resources, currentUser.role, currentUser.department, currentUser.level, currentUser.faculty]
  );

  const publishMode = getScopedPublishMode(currentUser, uploadScopeTier, {
    targetFaculty: uploadFaculty,
    targetDepartment: uploadDepartment,
    targetLevel: uploadLevel === 'General' ? null : uploadLevel,
  });

  // Saved offline materials stay listed even before the server list arrives
  // (e.g. opening Academics → Materials with no connection).
  const mergedResources = useMemo(() => {
    const known = new Set(resources.map((item) => item.id));
    const offlineOnly = Object.values(offline.entries)
      .filter((meta) => !known.has(meta.id))
      .map(resourceFromOfflineMeta);
    return offlineOnly.length > 0 ? [...offlineOnly, ...resources] : resources;
  }, [resources, offline.entries]);

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = mergedResources.filter((item) => {
      if (onlyCourses && item.department !== currentUser.department) return false;
      if (onlyCourses && userDeptObj?.faculty && item.faculty !== userDeptObj.faculty) return false;
      if (onlyCourses && currentUser.level !== 'Staff' && item.level !== currentUser.level) return false;
      if (isPendingMaterial(item) || isRejectedMaterial(item)) {
        if (item.authorId !== currentUser.uid && !canReviewMaterial(item)) return false;
      }
      if (selectedCategory === 'Past questions' && item.category !== 'Past Questions') return false;
      if (selectedCategory === 'Handouts' && !['Lecture Handout', 'Lab Manual'].includes(item.category)) return false;
      if (selectedCategory === 'Notes' && !['Lecture Notes', 'Study Guide'].includes(item.category)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.courseCode.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.faculty.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });

    return list;
  }, [
    mergedResources,
    offline.entries,
    searchQuery,
    selectedCategory,
    onlyCourses,
    currentUser.uid,
    currentUser.department,
    currentUser.level,
    userDeptObj,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ]);

  const initialCategoryRef = useRef(initialCategory);
  initialCategoryRef.current = initialCategory;

  const openUploadModal = (preferred?: ResourceCategory) => {
    if (uploading) return;
    haptic('light');
    const defaultFaculty = userDeptObj?.faculty || GSU_FACULTIES[0];
    setUploadFaculty(defaultFaculty);
    setUploadDepartment(
      currentUser.department ||
        departments.find((d) => d.faculty === defaultFaculty)?.name ||
        departments[0]?.name ||
        'Science Laboratory Technology'
    );
    setUploadLevel(
      currentUser.level === 'Staff' ? 'General' : (currentUser.level as ResourceLevel)
    );
    setTitle('');
    setCourseCode('');
    setCategory(preferred ?? initialCategoryRef.current ?? 'Past Questions');
    setDescription('');
    setSelectedFile(null);
    setFormError(null);
    setUploadNotice(null);
    setUploadScopeTier('department');
    setUploadOpen(true);
  };

  // Start at 0 (not composeNonce): when Create → Share a file mounts Academics
  // directly onto Materials with composeNonce > 0, that first mount IS a new
  // compose request and must open the upload form (Tour finding C).
  const lastComposeNonceRef = useRef(0);
  useEffect(() => {
    if (!composeNonce || composeNonce === lastComposeNonceRef.current) return;
    lastComposeNonceRef.current = composeNonce;
    openUploadModal(initialCategoryRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composeNonce]);

  useSheetOpen(uploadOpen, () => {
    if (!uploading) setUploadOpen(false);
  });

  const handleUploadFacultyChange = (nextFaculty: string) => {
    setUploadFaculty(nextFaculty);
    const matching = departments.filter((d) => d.faculty === nextFaculty);
    if (matching.length > 0 && !matching.some((d) => d.name === uploadDepartment)) {
      setUploadDepartment(matching[0].name);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size === 0) {
      setFormError('Selected file is empty. Please choose another file.');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_RESOURCE_FILE_BYTES) {
      setFormError(
        `File is ${formatFileSize(file.size)}. Maximum allowed file size is ${formatFileSize(
          MAX_RESOURCE_FILE_BYTES
        )}.`
      );
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) {
      const stripped = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      setTitle(stripped.slice(0, 140));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    setFormError(null);

    if (!selectedFile) {
      setFormError('Please select a document, PDF, image, or note file to upload.');
      return;
    }
    if (selectedFile.size > MAX_RESOURCE_FILE_BYTES) {
      setFormError(`Maximum allowed file size is ${formatFileSize(MAX_RESOURCE_FILE_BYTES)}.`);
      return;
    }

    setUploading(true);
    try {
      const outcome = await createAcademicResource(currentUser, {
        title,
        description,
        category,
        faculty: uploadFaculty,
        department: uploadDepartment,
        level: uploadLevel,
        courseCode,
        file: selectedFile,
        scopeTier: uploadScopeTier,
      });
      setUploadNotice(
        outcome === 'pending'
          ? 'Sent to the approval queue. It will appear for others once reviewed.'
          : 'Published instantly to the selected scope.'
      );
      setUploadOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to upload resource.');
    } finally {
      setUploading(false);
    }
  };

  const closePreview = () => {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl(null);
    setPreviewIsOffline(false);
    setPreviewItem(null);
  };

  useEffect(
    () => () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    },
    [previewObjectUrl],
  );

  const handleRemoveOffline = async (item: AcademicResource) => {
    setConfirmRemoveOfflineId(null);
    try {
      await offline.remove(item.id);
      haptic('light');
      setUploadNotice(`Removed "${item.title}" from offline files on this phone.`);
    } catch {
      setBannerError('Could not remove the offline copy. Try again.');
    }
  };

  const handleOpenPreview = async (item: AcademicResource) => {
    if (openingPreviewId) return;
    setBannerError(null);
    setConfirmRemoveOfflineId(null);
    if (offline.entries[item.id]) {
      setOpeningPreviewId(item.id);
      try {
        const blob = await getOfflineResourceBlob(currentUser.uid, item.id);
        if (blob) {
          if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
          setPreviewObjectUrl(URL.createObjectURL(blob));
          setPreviewIsOffline(true);
          setPreviewItem(item);
          return;
        }
      } catch {
        setBannerError('Could not read this offline copy. Try again, or remove and save it again while online.');
        return;
      } finally {
        setOpeningPreviewId(null);
      }
    }
    if (!isOnline) {
      setBannerError(
        'This file is not saved offline yet. Connect once to preview it, or open a file marked Offline.',
      );
      return;
    }
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl(null);
    setPreviewIsOffline(false);
    setPreviewItem(item);
  };

  const handleDownload = async (item: AcademicResource) => {
    if (downloadingId) return;
    setBannerError(null);
    setDownloadingId(item.id);
    try {
      const fileName = item.fileName || `${item.courseCode || 'gsu-resource'}`;
      const cachedBlob = offline.entries[item.id]
        ? await getOfflineResourceBlob(currentUser.uid, item.id)
        : null;

      if (cachedBlob) {
        await saveFileToDevice({ blob: cachedBlob, fileName });
        return;
      }

      if (!isOnline) {
        throw new Error('You are offline. Only files marked Offline can be saved right now.');
      }

      // Fetch once: keep an offline copy on the phone AND hand the file to the
      // device download / share sheet. A full offline quota must never block
      // saving the file to the phone's own storage.
      const blob = await fetchResourceBlob(item.fileData);
      let offlineWarning: string | null = null;
      try {
        await offline.save(item, blob);
      } catch (offlineErr) {
        offlineWarning = offlineSaveErrorMessage(offlineErr);
      }
      await saveFileToDevice({ blob, fileName });
      if (offlineWarning) {
        setBannerError(`Saved to your device, but not kept offline: ${offlineWarning}`);
      } else {
        setUploadNotice(`Downloaded "${item.title}". It also opens offline here anytime.`);
      }
      if (isOnline) {
        await incrementResourceDownload(item.id).catch(() => undefined);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not complete download.';
      setBannerError(message);
      // When invoked from FilePreviewModal, let the modal surface it in view too.
      if (previewItem?.id === item.id) throw err;
    } finally {
      setDownloadingId(null);
    }
  };

  const handleReview = async (item: AcademicResource, decision: 'approve' | 'reject') => {
    if (reviewingId) return;
    setBannerError(null);
    setReviewingId(item.id);
    try {
      await reviewScopedItem('resource', item.id, decision);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to review this material.');
    } finally {
      setReviewingId(null);
    }
  };

  const handleDelete = async (item: AcademicResource) => {
    setBannerError(null);
    setDeletingId(item.id);
    try {
      await deleteAcademicResource(item.id);
      if (confirmDeleteId === item.id) setConfirmDeleteId(null);
      if (previewItem?.id === item.id) closePreview();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not delete resource.');
    } finally {
      setDeletingId(null);
    }
  };

  const libraryCategories = ['All', 'Past questions', 'Handouts', 'Notes'];

  return (
    <div className="lib-screen">
      <div className="lib-search-wrap">
        <Search className="lib-search-icon" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search materials"
          aria-label="Search academic resources"
          className="lib-search"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear resource search"
            className="lib-search-clear hit-44"
          >
            <X aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="lib-chips" role="group" aria-label="Filter by material type">
        {libraryCategories.map((option) => {
          const active = selectedCategory === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(option)}
              className={`lib-chip hit-44${active ? ' is-active' : ''}`}
            >
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      <div className="lib-course-filter-wrap">
        <div className="lib-course-filter">
          <div className="lib-course-icon"><BookOpen aria-hidden="true" /></div>
          <span className="t-sub lib-course-label">My courses only</span>
          <button
            type="button"
            role="switch"
            aria-label="My courses only"
            aria-checked={onlyCourses}
            onClick={() => {
              haptic('light');
              setOnlyCourses((value) => !value);
            }}
            className={`lib-switch hit-44${onlyCourses ? ' is-on' : ''}`}
          >
            <span />
          </button>
        </div>
      </div>

      {bannerError && (
        <div role="alert" className="lib-message is-error">
          <span>{bannerError}</span>
          <button type="button" onClick={() => setBannerError(null)} aria-label="Dismiss error"><X aria-hidden="true" /></button>
        </div>
      )}
      {uploadNotice && (
        <div role="status" className="lib-message">
          <span>{uploadNotice}</span>
          <button type="button" onClick={() => setUploadNotice(null)} aria-label="Dismiss upload message"><X aria-hidden="true" /></button>
        </div>
      )}

      {reviewQueue.length > 0 && (
        <section
          aria-label="Pending Materials review queue"
          className="space-y-2 rounded-2xl border border-line/80 glass-card p-4"
        >
          <h3 className="text-[13px] font-semibold text-ink">
            Pending Materials ({reviewQueue.length})
          </h3>
          {reviewQueue.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sunken px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink">{item.title}</p>
                <p className="text-[12px] text-ink-muted">
                  {item.authorName} · {item.courseCode}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={reviewingId === item.id}
                  onClick={() => handleReview(item, 'approve')}
                  className="min-h-[44px] rounded-md bg-brand px-3 text-[12px] font-semibold text-on-brand disabled:opacity-60 cursor-pointer"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={reviewingId === item.id}
                  onClick={() => handleReview(item, 'reject')}
                  className="min-h-[44px] rounded-md border border-danger-line px-3 text-[12px] font-semibold text-danger disabled:opacity-60 cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {filteredResources.length === 0 ? (
        <section className="lib-empty" aria-label="Study materials">
          <div className="lib-empty-icon"><BookOpen aria-hidden="true" /></div>
          <h2>No files match</h2>
          <p>Try another filter, or upload a material for your course.</p>
          <button type="button" className="lib-upload-cta hit-44" onClick={() => openUploadModal()}>
            <Upload aria-hidden="true" /> Upload material
          </button>
        </section>
      ) : (
        <div className="grp lib-file-list" aria-label="Study materials">
          {filteredResources.map((item) => {
            const canDelete = item.authorId === currentUser.uid || isAdminUser(currentUser);
            const isSavedOffline = Boolean(offline.entries[item.id]);
            const isDeleting = deletingId === item.id;
            const meta = [
              item.courseCode?.trim(),
              item.category,
              item.fileSizeBytes ? formatFileSize(item.fileSizeBytes) : '',
            ].filter(Boolean).join(' · ');
            return (
              <article key={item.id} className="grp-row lib-file-row">
                <div className="lib-file-icon"><FileText aria-hidden="true" /></div>
                <div className="lib-file-copy">
                  <button type="button" className="t-sub lib-file-title hit-44" aria-label={`Preview ${item.title}`} onClick={() => void handleOpenPreview(item)}>
                    {item.title}
                  </button>
                  {meta && <p className="t-foot lib-file-meta">{meta}</p>}
                  <p className="t-cap lib-file-byline">by {item.authorName} · {item.downloadCount || 0} downloads</p>
                  {canDelete && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {confirmDeleteId === item.id ? (
                        <>
                          <button type="button" className="hit-44 min-h-[36px] rounded-xl bg-danger px-2.5 text-xs font-semibold text-danger-on" disabled={isDeleting} onClick={() => void handleDelete(item)}>{isDeleting ? 'Deleting…' : 'Confirm delete'}</button>
                          <button type="button" className="hit-44 min-h-[36px] rounded-xl bg-fill px-2.5 text-xs font-semibold text-ink-muted" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
                        </>
                      ) : (
                        <button type="button" className="hit-44 inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-fill px-2.5 text-xs font-semibold text-ink-muted" aria-label={`Delete ${item.title}`} onClick={() => setConfirmDeleteId(item.id)}><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete</button>
                      )}
                    </div>
                  )}
                </div>
                {confirmRemoveOfflineId === item.id ? (
                  <div className="flex shrink-0 gap-1">
                    <button type="button" className="hit-44 min-h-[36px] rounded-xl bg-brand-fill px-2.5 text-xs font-semibold text-on-brand" onClick={() => void handleRemoveOffline(item)}>Remove offline</button>
                    <button type="button" className="hit-44 min-h-[36px] rounded-xl bg-fill px-2.5 text-xs font-semibold text-ink-muted" aria-label={`Keep ${item.title} offline`} onClick={() => setConfirmRemoveOfflineId(null)}>Keep</button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => isSavedOffline ? setConfirmRemoveOfflineId(item.id) : void handleDownload(item)}
                    disabled={downloadingId === item.id}
                    aria-label={isSavedOffline ? 'Saved offline' : `Save ${item.title} for offline reading`}
                    data-offline-badge={isSavedOffline ? item.id : undefined}
                    title={isSavedOffline ? 'Saved offline' : `Download ${item.title}`}
                    className={`circ s lib-download hit-44${isSavedOffline ? ' is-saved' : ''}`}
                  >
                    {downloadingId === item.id ? <Loader2 className="spin" aria-hidden="true" /> : isSavedOffline ? <Check aria-hidden="true" /> : <Download aria-hidden="true" />}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      <p className="lib-footnote">Saved files open offline.</p>

      {hasMore && onLoadMore && (
        <div className="lib-load-more">
          <button type="button" disabled={loadingMore} onClick={onLoadMore}>
            {loadingMore ? 'Loading more…' : 'Load more study materials'}
          </button>
        </div>
      )}

      {/* Upload Material Modal */}
      <GlassSheet
        open={uploadOpen}
        onClose={() => {
          if (!uploading) setUploadOpen(false);
        }}
        title="Share a file"
        size="tall"
        footer={<button type="button" disabled={uploading} onClick={() => setUploadOpen(false)} className="min-h-[44px] w-full rounded-full bg-tint-bg px-4 font-semibold text-brand disabled:opacity-50">Cancel</button>}
        action={
          <button
            type="submit"
            form="upload-material-form"
            disabled={uploading}
            className="gx-press inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand-fill px-4 text-[14px] font-bold text-on-brand disabled:opacity-60"
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </button>
        }
      >
        {formError && (
          <div role="alert" className="mb-3 rounded-xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 p-3 text-xs text-danger">
            {formError}
          </div>
        )}
        <form id="upload-material-form" onSubmit={handleUploadSubmit} aria-busy={uploading}>
          <fieldset disabled={uploading} className="min-w-0 space-y-3.5 border-0 p-0">
            <legend className="sr-only">Material upload details</legend>
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  File (PDF, image or notes · max {formatFileSize(MAX_RESOURCE_FILE_BYTES)})
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[56px] px-4 py-3 rounded-2xl border border-dashed border-line bg-sunken/70 dark:bg-sunken/60 hover:border-brand text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Upload className="w-4 h-4 text-brand shrink-0" />
                    <span className="text-xs font-medium text-ink-soft truncate">
                      {selectedFile
                        ? selectedFile.name
                        : 'Choose a file from your device...'}
                    </span>
                  </div>
                  {selectedFile && (
                    <span className="text-[12px] font-mono text-ink-muted shrink-0">
                      {formatFileSize(selectedFile.size)}
                    </span>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="resCourseCode"
                    className="block text-xs font-semibold text-ink-soft mb-1"
                  >
                    Course Code
                  </label>
                  <input
                    id="resCourseCode"
                    type="text"
                    required
                    maxLength={20}
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="e.g., PHYS 401"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-line glass-field text-sm text-ink uppercase focus:outline-none focus:border-focus"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-ink-soft mb-1">
                    Material Type
                  </span>
                  <SheetPicker
                    id="resCategory"
                    label="Material Type"
                    value={category}
                    options={RESOURCE_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
                    onChange={(next) => setCategory(next as ResourceCategory)}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="resTitle"
                  className="block text-xs font-semibold text-ink-soft mb-1"
                >
                  Title
                </label>
                <input
                  id="resTitle"
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Quantum Mechanics Past Questions (2021–2024)"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-focus"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-ink-soft mb-1">
                  Who can see it
                </span>
                <ChipRow label="Who can see it">
                  {(
                    [
                      ['global', 'University-wide'],
                      ['faculty', 'Faculty'],
                      ['department', 'Department'],
                      ['level', 'Level'],
                    ] as const
                  ).map(([tier, tierLabel]) => (
                    <Chip
                      key={tier}
                      active={uploadScopeTier === tier}
                      onClick={() => setUploadScopeTier(tier)}
                    >
                      {tierLabel}
                    </Chip>
                  ))}
                </ChipRow>
                <p
                  className={`mt-1.5 text-[12px] font-medium ${
                    publishMode === 'queue' ? 'text-warn' : 'text-brand'
                  }`}
                >
                  {publishMode === 'queue'
                    ? 'Approval queue: an approver must review this upload.'
                    : 'Instant publish: your role covers this tier.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <span className="block text-xs font-semibold text-ink-soft mb-1">
                    Faculty
                  </span>
                  <SheetPicker
                    id="resFaculty"
                    label="Faculty"
                    value={uploadFaculty}
                    options={facultyOptions.map((fac) => ({ value: fac, label: fac }))}
                    onChange={(next) => handleUploadFacultyChange(next)}
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-ink-soft mb-1">
                    Department
                  </span>
                  <SheetPicker
                    id="resDepartment"
                    label="Department"
                    value={uploadDepartment}
                    options={uploadDepartments.map((dept) => ({
                      value: dept.name,
                      label: dept.name,
                    }))}
                    onChange={(next) => setUploadDepartment(next)}
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-ink-soft mb-1">
                    Level
                  </span>
                  <SheetPicker
                    id="resLevel"
                    label="Level"
                    value={uploadLevel}
                    options={RESOURCE_LEVELS.map((lvl) => ({
                      value: lvl,
                      label: lvl === 'General' ? 'General' : `${lvl} Level`,
                    }))}
                    onChange={(next) => setUploadLevel(next as ResourceLevel)}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="resDesc"
                  className="block text-xs font-semibold text-ink-soft mb-1"
                >
                  Short Notes / Topics Covered (optional)
                </label>
                <textarea
                  id="resDesc"
                  rows={2}
                  maxLength={400}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mention lecturer name, semester, or key chapters included..."
                  className="w-full p-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-focus"
                />
              </div>

        </fieldset>
        </form>
      </GlassSheet>
      <FilePreviewModal
        file={
          previewItem
            ? {
                fileName: previewItem.fileName,
                mimeType: previewItem.mimeType,
                dataUrl: previewObjectUrl ?? previewItem.fileData,
                subtitle: `${previewItem.courseCode} · ${previewItem.category} · ${formatFileSize(
                  previewItem.fileSizeBytes
                )}`,
                offline: previewIsOffline,
              }
            : null
        }
        onClose={closePreview}
        onDownload={previewItem ? () => handleDownload(previewItem) : undefined}
      />
    </div>
  );
};
