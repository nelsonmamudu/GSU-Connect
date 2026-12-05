import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  Filter,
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
import {
  AcademicResource,
  AppUser,
  DepartmentItem,
  formatFileSize,
  fileTypeLabel,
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
import { OverlayPortal } from './ui/OverlayPortal';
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
  const uploadModalTitleId = React.useId();
  const [searchQuery, setSearchQuery] = useState('');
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

  const hasActiveFilters =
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
      {/* Header & primary actions */}
      <div className="flex flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink">Library</h2>
          <p className="text-[13px] text-ink-2">
            Past questions, handouts, lab manuals & study notes
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              haptic('selection');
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
              haptic('selection');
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
          <button
            type="button"
            onClick={() => {
              haptic('light');
              openUploadModal();
            }}
            className="gx-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-brand px-4 text-[14px] font-bold text-on-brand"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Share a file</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="space-y-3 rounded-[28px] border border-line/70 bg-surface p-4 shadow-card">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search course code or title"
            aria-label="Search academic resources"
            className="w-full min-h-[44px] pl-10 pr-10 rounded-2xl border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-surface focus:border-focus focus:ring-2 focus:ring-focus/15"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div>
            <label htmlFor="repoFacultyFilter" className="sr-only">
              Filter by faculty
            </label>
            <select
              id="repoFacultyFilter"
              value={selectedFaculty}
              onChange={(e) => {
                setSelectedFaculty(e.target.value);
                setSelectedDepartment('All');
              }}
              className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-xs font-medium text-ink dark:text-ink-soft focus:outline-none focus:border-focus"
            >
              <option value="All">All Faculties</option>
              {facultyOptions.map((fac) => (
                <option key={fac} value={fac}>
                  {formatFacultyLabel(fac)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="repoDeptFilter" className="sr-only">
              Filter by department
            </label>
            <select
              id="repoDeptFilter"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-xs font-medium text-ink dark:text-ink-soft focus:outline-none focus:border-focus"
            >
              <option value="All">All Departments</option>
              {filterDepartments.map((dept) => (
                <option key={dept.id} value={dept.name}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="repoLevelFilter" className="sr-only">
              Filter by level
            </label>
            <select
              id="repoLevelFilter"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-xs font-medium text-ink dark:text-ink-soft focus:outline-none focus:border-focus"
            >
              <option value="All">All Levels</option>
              {RESOURCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'General' ? 'General / All Levels' : `${lvl} Level`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="repoCategoryFilter" className="sr-only">
              Filter by material type
            </label>
            <select
              id="repoCategoryFilter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-xs font-medium text-ink dark:text-ink-soft focus:outline-none focus:border-focus"
            >
              <option value="All">All Material Types</option>
              {RESOURCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted pt-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Showing {filteredResources.length} of {mergedResources.length} study materials
              </span>
            </span>
            <button
              type="button"
              onClick={toggleMyDeptLevel}
              className={`min-h-[44px] px-2.5 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                isMyDeptLevelActive
                  ? 'bg-brand border-brand text-on-brand'
                  : 'bg-brand-subtle/80 dark:bg-brand-subtle/40 border-success-line text-brand hover:bg-brand-subtle dark:hover:bg-brand-subtle/50'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>
                My Dept{myTargetLevel !== 'All' ? ` · ${myTargetLevel}L` : ''}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Sort resources"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'downloads' | 'courseCode')}
              className="min-h-[44px] px-2.5 rounded-lg border border-line glass-field text-[12px] font-semibold text-ink-soft focus:outline-none focus:border-focus"
            >
              <option value="newest">Sort: Newest</option>
              <option value="downloads">Sort: Most Downloaded</option>
              <option value="courseCode">Sort: Course Code (A–Z)</option>
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-brand hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {bannerError && (
        <div className="rounded-2xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger px-4 py-3 text-xs text-danger flex items-center justify-between gap-2">
          <span>{bannerError}</span>
          <button
            type="button"
            onClick={() => setBannerError(null)}
            className="text-danger hover:text-danger cursor-pointer"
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
            className="text-brand hover:text-brand cursor-pointer"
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
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sunken/50 px-3 py-2"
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
                ? 'No academic materials uploaded yet'
                : 'No matching resources found'}
          </h3>
          <p className="text-xs text-ink-muted max-w-sm mx-auto">
            {onlyOffline
              ? 'Tap Save offline on any past question or handout to keep it on this phone and read it with no internet.'
              : mergedResources.length === 0
                ? 'Be the first to upload past questions, lecture handouts, or lab manuals for your department.'
                : 'Try adjusting your faculty, department, level, or course code search.'}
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
              <span>Upload First Material</span>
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
                      <p className="text-xs text-ink-muted truncate">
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
                      <h3 className="text-sm sm:text-base font-bold text-ink mt-1 leading-snug">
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

                  <p className="text-xs text-ink-muted truncate">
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
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-line bg-sunken/70 px-2.5 py-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className={`grid h-12 w-12 shrink-0 place-items-center rounded-[16px] px-1 text-center text-[12px] font-extrabold uppercase leading-none ${fileTypeTone(item.fileName, item.mimeType)}`}
                      >
                        {fileTypeLabel(item.fileName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-bold text-ink-soft">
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

                    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                      {isPreviewable && (
                        <button
                          type="button"
                          onClick={() => void handleOpenPreview(item)}
                          disabled={openingPreviewId === item.id}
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
                              haptic('selection');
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

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted px-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="truncate font-medium text-ink-soft">
                        Uploaded by {item.authorName}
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
                    <span className="font-mono shrink-0">
                      {formatShortTime(item.createdAt)}
                    </span>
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
      {uploadOpen && (
        <OverlayPortal>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Upload Academic Material"
          onClick={() => !uploading && setUploadOpen(false)}
          className="scrim z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto glass-sheet sheet-rise rounded-t-[40px] sm:rounded-[32px] p-6 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={uploadModalTitleId}
          >
            <div className="flex items-center justify-between">
              <h3 id={uploadModalTitleId} className="text-base font-bold text-ink">
                Upload Academic Material
              </h3>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="Close upload dialog"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 p-3 text-xs text-danger">
                {formError}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Attach File (PDF, Handout, Notes, Image — max {formatFileSize(MAX_RESOURCE_FILE_BYTES)})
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
                  <label
                    htmlFor="resCategory"
                    className="block text-xs font-semibold text-ink-soft mb-1"
                  >
                    Material Type
                  </label>
                  <select
                    id="resCategory"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-focus"
                  >
                    {RESOURCE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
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
                <label
                  htmlFor="resScopeTier"
                  className="block text-xs font-semibold text-ink-soft mb-1"
                >
                  Scope tier
                </label>
                <select
                  id="resScopeTier"
                  value={uploadScopeTier}
                  onChange={(e) => setUploadScopeTier(e.target.value as ScopeTier)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-sm text-ink focus:outline-none focus:border-focus"
                >
                  <option value="global">University-wide</option>
                  <option value="faculty">Faculty</option>
                  <option value="department">Department</option>
                  <option value="level">Level</option>
                </select>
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
                  <label
                    htmlFor="resFaculty"
                    className="block text-xs font-semibold text-ink-soft mb-1"
                  >
                    Faculty
                  </label>
                  <select
                    id="resFaculty"
                    value={uploadFaculty}
                    onChange={(e) => handleUploadFacultyChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-xs sm:text-sm text-ink focus:outline-none focus:border-focus"
                  >
                    {facultyOptions.map((fac) => (
                      <option key={fac} value={fac}>
                        {fac}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="resDepartment"
                    className="block text-xs font-semibold text-ink-soft mb-1"
                  >
                    Department
                  </label>
                  <select
                    id="resDepartment"
                    value={uploadDepartment}
                    onChange={(e) => setUploadDepartment(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-xs sm:text-sm text-ink focus:outline-none focus:border-focus"
                  >
                    {uploadDepartments.map((dept) => (
                      <option key={dept.id} value={dept.name}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="resLevel"
                    className="block text-xs font-semibold text-ink-soft mb-1"
                  >
                    Level
                  </label>
                  <select
                    id="resLevel"
                    value={uploadLevel}
                    onChange={(e) => setUploadLevel(e.target.value as ResourceLevel)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line glass-field text-xs sm:text-sm text-ink focus:outline-none focus:border-focus"
                  >
                    {RESOURCE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl === 'General' ? 'General' : `${lvl} Level`}
                      </option>
                    ))}
                  </select>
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

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 min-h-[44px] rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold cursor-pointer"
                >
                  {uploading ? 'Uploading...' : 'Publish Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </OverlayPortal>
      )}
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
