import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  CheckCircle2,
  Download,
  Eye,
  Filter,
  Folder,
  GraduationCap,
  HardDriveDownload,
  Plus,
  Search,
  Trash2,
  Upload,
  WifiOff,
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
import { getFilePreviewKind } from '../utils/fileHelpers';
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
  fileTypeLabel,
  formatCompactLevelLabel,
  formatFacultyLabel,
  formatShortTime,
  GSU_FACULTIES,
  isAdminUser,
  MAX_RESOURCE_FILE_BYTES,
  RESOURCE_CATEGORIES,
  RESOURCE_LEVELS,
  roleLabel,
  ResourceCategory,
  ResourceLevel,
} from '../types';
import { haptic } from '../lib/haptics';
import { RoleBadge } from './RoleBadge';
import { GlassSheet } from './ui/Glass';
import { useSheetOpen } from './ui/Glass';

function fileTypeTone(fileName: string, mimeType?: string): string {
  const probe = `${fileName} ${mimeType || ''}`.toLowerCase();
  if (probe.includes('pdf')) return 'bg-coral-soft text-coral-ink';
  if (/\.pptx?\b|presentation|powerpoint/.test(probe)) return 'bg-gold-soft text-gold-ink';
  if (/\.docx?\b|wordprocessingml|msword/.test(probe)) return 'bg-sky-soft text-sky-ink';
  if (/\.(png|jpe?g|webp|gif)\b|image\//.test(probe)) return 'bg-pink-soft text-ink';
  return 'bg-brand-soft text-brand-ink';
}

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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterPanelId = useId();
  const [selectedFaculty, setSelectedFaculty] = useState<string>('All');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'downloads' | 'courseCode'>('newest');
  const [onlyMine, setOnlyMine] = useState(false);
  const [onlyOffline, setOnlyOffline] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<AcademicResource | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [previewIsOffline, setPreviewIsOffline] = useState(false);
  const [openingPreviewId, setOpeningPreviewId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [savingOfflineId, setSavingOfflineId] = useState<string | null>(null);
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

  const filterDepartments = useMemo(() => {
    if (selectedFaculty === 'All') return departments;
    return departments.filter((d) => d.faculty === selectedFaculty);
  }, [departments, selectedFaculty]);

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

  // Prototype Library: a row of course folders above the category chips.
  const courseFolders = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of mergedResources) {
      const code = (item.courseCode || '').trim();
      if (!code) continue;
      counts.set(code, (counts.get(code) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([code, count]) => ({ code, count }));
  }, [mergedResources]);

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = mergedResources.filter((item) => {
      if (onlyOffline && !offline.entries[item.id]) return false;
      if (onlyMine && item.authorId !== currentUser.uid) return false;
      if (isPendingMaterial(item) || isRejectedMaterial(item)) {
        if (item.authorId !== currentUser.uid && !canReviewMaterial(item)) return false;
      }
      if (selectedFaculty !== 'All' && item.faculty !== selectedFaculty) return false;
      if (selectedDepartment !== 'All' && item.department !== selectedDepartment) return false;
      if (selectedLevel !== 'All' && item.level !== selectedLevel) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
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

    if (sortBy === 'downloads') {
      return [...list].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0));
    }
    if (sortBy === 'courseCode') {
      return [...list].sort((a, b) => a.courseCode.localeCompare(b.courseCode));
    }
    return list;
  }, [
    mergedResources,
    offline.entries,
    searchQuery,
    selectedFaculty,
    selectedDepartment,
    selectedLevel,
    selectedCategory,
    sortBy,
    onlyMine,
    onlyOffline,
    currentUser.uid,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ]);

  const myDeptFaculty = userDeptObj?.faculty || 'All';
  const myTargetLevel: string = currentUser.level === 'Staff' ? 'All' : currentUser.level;
  const isMyDeptLevelActive =
    selectedDepartment === currentUser.department &&
    selectedLevel === myTargetLevel &&
    selectedFaculty === myDeptFaculty;

  const advancedFilterCount = [
    selectedFaculty !== 'All',
    selectedDepartment !== 'All',
    selectedLevel !== 'All',
    sortBy !== 'newest',
  ].filter(Boolean).length;

  const hasActiveFilters =
    onlyMine ||
    onlyOffline ||
    searchQuery.trim().length > 0 ||
    selectedFaculty !== 'All' ||
    selectedDepartment !== 'All' ||
    selectedLevel !== 'All' ||
    selectedCategory !== 'All' ||
    sortBy !== 'newest';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedFaculty('All');
    setSelectedDepartment('All');
    setSelectedLevel('All');
    setSelectedCategory('All');
    setSortBy('newest');
    setOnlyMine(false);
    setOnlyOffline(false);
  };

  const toggleMyDeptLevel = () => {
    if (isMyDeptLevelActive) {
      resetFilters();
    } else {
      setSelectedFaculty(myDeptFaculty);
      setSelectedDepartment(currentUser.department);
      setSelectedLevel(myTargetLevel);
    }
  };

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

  const handleSaveOffline = async (item: AcademicResource) => {
    if (savingOfflineId) return;
    setBannerError(null);
    setUploadNotice(null);
    if (!isOnline && !offline.entries[item.id]) {
      setBannerError('You are offline. Connect to the internet once to save this file.');
      return;
    }
    setSavingOfflineId(item.id);
    try {
      await offline.save(item);
      haptic('success');
      setUploadNotice(`"${item.title}" is saved on this phone and opens without internet.`);
    } catch (err) {
      setBannerError(offlineSaveErrorMessage(err));
    } finally {
      setSavingOfflineId(null);
    }
  };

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

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {/* Secondary actions — the title, blurb and Share live in the shell header */}
      <div className="flex flex-wrap items-center gap-2 px-1">
          <button
            type="button"
            onClick={() => {
              haptic('light');
              setOnlyOffline((v) => !v);
            }}
            aria-pressed={onlyOffline}
            className={`gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors ${
              onlyOffline
                ? 'chip-selected'
                : 'border border-line bg-surface text-ink-2 hover:bg-sunken'
            }`}
          >
            <WifiOff className="h-4 w-4" aria-hidden="true" />
            Offline{offline.ready ? ` (${offline.count})` : ''}
          </button>
          <button
            type="button"
            onClick={() => {
              haptic('light');
              setOnlyMine((v) => !v);
            }}
            aria-pressed={onlyMine}
            className={`gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors ${
              onlyMine
                ? 'chip-selected'
                : 'border border-line bg-surface text-ink-2 hover:bg-sunken'
            }`}
          >
            My uploads
          </button>
        </div>

      {/* Keep discovery ahead of configuration. Scope and sorting are disclosed
          in place, not a second nested sheet around the shared SheetPickers. */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search materials"
            aria-label="Search academic resources"
            className="w-full min-h-[44px] pl-10 pr-12 rounded-full border border-transparent bg-fill text-[16px] text-ink placeholder:text-ink-2 focus:outline-none focus:bg-surface focus:border-focus focus:ring-2 focus:ring-focus/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear resource search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-ink-muted hover:text-ink-soft cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Prototype: a row of course folders above the category chips. */}
        {courseFolders.length > 0 && (
          <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pt-1 pb-1">
            {courseFolders.map((folder, index) => {
              const grads = [
                'linear-gradient(135deg,#058c5c,#2fd48c)',
                'linear-gradient(135deg,#2563eb,#60a5fa)',
                'linear-gradient(135deg,#7c3aed,#a78bfa)',
                'linear-gradient(135deg,#e89b00,#ffc94d)',
                'linear-gradient(135deg,#e0457b,#ff9ec0)',
                'linear-gradient(135deg,#0f766e,#2dd4bf)',
              ];
              return (
                <button
                  key={folder.code}
                  type="button"
                  onClick={() => {
                    haptic('light');
                    setSearchQuery(folder.code);
                  }}
                  className="gx-press relative flex h-[84px] w-auto min-w-[120px] max-w-[220px] shrink-0 flex-col justify-end overflow-hidden rounded-[22px] p-3 text-left text-white shadow-[0_8px_18px_rgba(0,0,0,0.12)]"
                  style={{ background: grads[index % grads.length] }}
                >
                  <Folder className="gx-foldericon absolute right-3 top-3 h-5 w-5 opacity-70" aria-hidden="true" />
                  <span className="text-[17px] font-bold leading-none">{folder.code}</span>
                  <span className="mt-1 text-[12px] font-medium opacity-90">
                    {folder.count} {folder.count === 1 ? 'file' : 'files'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* The primary material categories stay visible, like the prototype. */}
        <div
          role="group"
          aria-label="Filter by material type"
          className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pt-2.5 pb-0.5 sm:flex-wrap sm:overflow-visible"
        >
          {[{ value: 'All', label: 'All' }, ...RESOURCE_CATEGORIES.map((cat) => ({ value: cat, label: cat }))].map(
            (option) => {
              const on = selectedCategory === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelectedCategory(option.value as typeof selectedCategory)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full px-4 text-[14px] font-semibold transition-colors ${
                    on
                      ? 'bg-brand-fill text-on-brand'
                      : 'bg-surface text-ink-2 ring-[0.5px] ring-line'
                  }`}
                >
                  {option.label}
                </button>
              );
            }
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls={filterPanelId}
            onClick={() => {
              haptic('light');
              setFiltersOpen((open) => !open);
            }}
            className={`gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-semibold ${
              advancedFilterCount ? 'chip-selected' : 'bg-surface text-ink-2 ring-[0.5px] ring-line'
            }`}
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            Filters{advancedFilterCount > 0 ? ` · ${advancedFilterCount}` : ''}
            <ChevronDown className={`h-4 w-4 ${filtersOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggleMyDeptLevel}
            aria-pressed={isMyDeptLevelActive}
            className={`min-h-[44px] px-2.5 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
              isMyDeptLevelActive
                ? 'bg-brand border-brand text-on-brand'
                : 'bg-brand-subtle/80 dark:bg-brand-subtle/40 border-success-line text-brand hover:bg-brand-subtle dark:hover:bg-brand-subtle/50'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>
              My Dept
              {myTargetLevel !== 'All' ? ` · ${formatCompactLevelLabel(myTargetLevel)}` : ''}
            </span>
          </button>
        </div>

        <div id={filterPanelId} hidden={!filtersOpen}>
          <div className="space-y-3 rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
            <p className="text-[13px] text-ink-2">Narrow by faculty, department or level. Results update as you choose.</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <SheetPicker
                label="Filter by faculty"
                value={selectedFaculty}
                onChange={(next) => {
                  setSelectedFaculty(next);
                  setSelectedDepartment('All');
                }}
                options={[
                  { value: 'All', label: 'All faculties' },
                  ...facultyOptions.map((fac) => ({ value: fac, label: formatFacultyLabel(fac) })),
                ]}
              />

              <SheetPicker
                label="Filter by department"
                value={selectedDepartment}
                onChange={setSelectedDepartment}
                options={[
                  { value: 'All', label: 'All departments' },
                  ...filterDepartments.map((dept) => ({ value: dept.name, label: dept.name })),
                ]}
              />

              <SheetPicker
                label="Filter by level"
                value={selectedLevel}
                onChange={setSelectedLevel}
                options={[
                  { value: 'All', label: 'All levels' },
                  ...RESOURCE_LEVELS.map((lvl) => ({
                    value: lvl,
                    label: lvl === 'General' ? 'General / all levels' : `${lvl} level`,
                  })),
                ]}
              />

            </div>

            <div className="w-full">
              <SheetPicker
                label="Sort resources"
                value={sortBy}
                onChange={(next) => setSortBy(next as 'newest' | 'downloads' | 'courseCode')}
                buttonClassName="min-h-[44px] text-[15px]"
                options={[
                  { value: 'newest', label: 'Newest first' },
                  { value: 'downloads', label: 'Most downloaded' },
                  { value: 'courseCode', label: 'Course code (A–Z)' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted pt-0.5">
          {mergedResources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5" />
                <span role="status" className="tabular-nums">
                  {`Showing ${filteredResources.length} of ${mergedResources.length} ${
                    mergedResources.length === 1 ? 'file' : 'files'
                  }`}
                </span>
              </span>
            </div>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[44px] items-center rounded-full px-2 font-semibold text-brand hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {bannerError && (
        <div role="alert" className="rounded-2xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger px-4 py-3 text-xs text-danger flex items-center justify-between gap-2">
          <span>{bannerError}</span>
          <button
            type="button"
            onClick={() => setBannerError(null)}
            aria-label="Dismiss error"
            className="-my-2 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-danger hover:text-danger cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {uploadNotice && (
        <div
          role="status"
          className="rounded-2xl border border-brand-line bg-brand-subtle px-4 py-3 text-xs text-brand flex items-center justify-between gap-2"
        >
          <span>{uploadNotice}</span>
          <button
            type="button"
            onClick={() => setUploadNotice(null)}
            aria-label="Dismiss upload message"
            className="-my-2 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-brand hover:text-brand cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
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

      {/* Resources List */}
      {filteredResources.length === 0 ? (
        <div className="glass-card p-10 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-brand-subtle dark:bg-brand-subtle/60 text-brand flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-ink">
            {onlyOffline
              ? 'No offline files saved yet'
              : mergedResources.length === 0
                ? 'No files here yet'
                : 'No matching resources found'}
          </h3>
          <p className="text-xs text-ink-muted max-w-sm mx-auto">
            {onlyOffline
              ? 'Save a file offline to keep it on this phone and read it with no internet.'
              : mergedResources.length === 0
                ? 'Share past questions, a handout or a lab manual for your department.'
                : 'Try another course code, or clear a filter.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-sunken text-ink-soft text-xs font-semibold cursor-pointer"
            >
              Clear Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openUploadModal()}
              className="mt-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-brand text-on-brand text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Share a file</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredResources.map((item) => {
            const canDelete =
              item.authorId === currentUser.uid || isAdminUser(currentUser);
            const isSavedOffline = Boolean(offline.entries[item.id]);
            const isPreviewable =
              isSavedOffline ||
              getFilePreviewKind(item.mimeType, item.fileName, item.fileData) !== null;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-[28px] border border-line/70 bg-surface p-4 shadow-card"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-ink-muted break-words">
                        <span className="font-mono font-bold text-brand">
                          {item.courseCode}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-semibold text-ink-soft">
                          {item.category}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {item.level === 'General' ? 'General' : `${item.level}L`}
                        </span>
                      </p>
                      <h3 className="text-[16px] sm:text-[17px] font-semibold text-ink mt-1 leading-snug">
                        {item.title}
                      </h3>
                    </div>

                    {canDelete && (
                      confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            disabled={deletingId === item.id}
                            className="min-h-[44px] px-2.5 rounded-lg bg-danger hover:bg-danger disabled:opacity-60 text-danger-on text-[12px] font-semibold cursor-pointer"
                          >
                            {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[44px] px-2 rounded-lg border border-line text-[12px] font-semibold text-ink-body dark:text-ink-soft hover:bg-sunken cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          disabled={deletingId === item.id}
                          aria-label={`Delete ${item.title}`}
                          title="Delete material"
                          className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-ink-muted hover:text-danger hover:text-danger hover:bg-danger-bg hover:bg-danger-bg/40 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}
                  </div>

                  <p className="text-xs text-ink-muted break-words">
                    {item.department} · {formatFacultyLabel(item.faculty)}
                  </p>

                  {item.description && (
                    <p className="text-xs text-ink-body dark:text-ink-soft leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5 pt-1">
                  {/* File row: type badge, name, then the metadata as discrete chips. */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-line bg-sunken px-2.5 py-2">
                    {/* The action buttons are shrink-0 and there are up to four of
                        them, so on a phone the file's own name and size had been
                        squeezed to 'ENV…' and a stacked '1.0 / KB'. Give the
                        identity column a floor and let the buttons drop to the
                        next line when they cannot fit beside it. */}
                    <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:min-w-[208px]">
                      <span
                        className={`gx-filetype grid h-12 w-12 shrink-0 place-items-center rounded-[16px] px-1 text-center text-[12px] font-extrabold uppercase leading-none ${fileTypeTone(item.fileName, item.mimeType)}`}
                      >
                        {fileTypeLabel(item.fileName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-[12px] font-bold leading-snug text-ink-soft line-clamp-2">
                          {item.fileName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded bg-surface px-1.5 py-0.5 font-mono text-[12px] font-bold tabular-nums text-ink-muted">
                            {formatFileSize(item.fileSizeBytes)}
                          </span>
                          {!offline.entries[item.id] && (
                            <span className="inline-flex items-center gap-1 rounded bg-surface px-1.5 py-0.5 text-[12px] font-bold tabular-nums text-ink-muted">
                              <Download className="h-2.5 w-2.5" aria-hidden="true" />
                              {item.downloadCount}
                            </span>
                          )}
                          {isSavedOffline && (
                            <span
                              data-offline-badge={item.id}
                              className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-bold text-brand-ink"
                            >
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Offline
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex w-full max-w-full flex-wrap items-center justify-end gap-1.5 sm:ml-auto sm:w-auto sm:shrink-0">
                      {isPreviewable && (
                        <button
                          type="button"
                          onClick={() => void handleOpenPreview(item)}
                          aria-disabled={openingPreviewId === item.id}
                          aria-label={`Preview ${item.title}`}
                          title={isSavedOffline ? 'Preview (works offline)' : 'Preview material'}
                          className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl border border-line/80 bg-surface hover:bg-sunken text-ink-soft text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-60 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">
                            {openingPreviewId === item.id ? 'Opening...' : 'Preview'}
                          </span>
                        </button>
                      )}

                      {isSavedOffline ? (
                        confirmRemoveOfflineId === item.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleRemoveOffline(item)}
                              className="min-h-[44px] rounded-xl bg-danger px-2.5 text-[12px] font-semibold text-danger-on cursor-pointer"
                            >
                              Remove offline
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveOfflineId(null)}
                              aria-label={`Keep ${item.title} offline`}
                              className="min-h-[44px] rounded-xl border border-line bg-surface px-2.5 text-[12px] font-semibold text-ink-soft cursor-pointer"
                            >
                              Keep
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              haptic('warning');
                              setConfirmRemoveOfflineId(item.id);
                            }}
                            aria-label={`${item.title} saved offline. Tap to remove offline copy`}
                            title="Saved offline — tap to free space"
                            className="min-h-[44px] px-2.5 rounded-xl border border-brand-line bg-brand-subtle text-brand text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Saved</span>
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleSaveOffline(item)}
                          disabled={savingOfflineId === item.id || (!isOnline && !item.fileData.startsWith('data:'))}
                          aria-label={`Save ${item.title} for offline reading`}
                          title="Save on this phone to read without internet"
                          className="min-h-[44px] px-2.5 rounded-xl border border-line/80 bg-surface hover:bg-sunken text-ink-soft text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                        >
                          <HardDriveDownload className="w-3.5 h-3.5" />
                          <span>{savingOfflineId === item.id ? 'Saving...' : 'Offline'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleDownload(item)}
                        disabled={downloadingId === item.id}
                        className="min-h-[44px] px-3.5 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{downloadingId === item.id ? 'Saving...' : 'Download'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px] text-ink-muted px-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="font-medium text-ink-soft">
                        Uploaded by {item.authorName}
                      </span>
                      <span aria-hidden="true" className="text-ink-muted">·</span>
                      <span className="font-mono shrink-0">
                        {formatShortTime(item.createdAt)}
                      </span>
                      <RoleBadge role={item.authorRole} showStudent={true} />
                      {isPendingMaterial(item) && (
                        <span className="rounded border border-warn-line bg-warn-bg px-1.5 py-0.5 font-semibold text-warn">
                          Pending review
                        </span>
                      )}
                      {isRejectedMaterial(item) && (
                        <span className="rounded border border-danger-line bg-danger-bg px-1.5 py-0.5 font-semibold text-danger">
                          Rejected
                        </span>
                      )}
                      {item.approvalStatus === 'approved' && item.reviewedByName && (
                        <span className="rounded border border-line bg-sunken px-1.5 py-0.5">
                          Approved by {item.reviewedByName} ·{' '}
                          {item.reviewedByRole ? roleLabel(item.reviewedByRole) : 'Reviewer'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {hasMore && onLoadMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="min-h-[44px] px-5 rounded-2xl border border-line/80 glass-card hover:bg-sunken disabled:opacity-60 text-xs font-semibold text-ink-soft transition-colors cursor-pointer"
          >
            {loadingMore ? 'Loading more...' : 'Load more study materials'}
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
                    ? 'Approval queue — an approver must review this upload.'
                    : 'Instant publish — your role covers this tier.'}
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
