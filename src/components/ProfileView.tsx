import {useTurnstile} from './Turnstile';
import { maskEmail } from '../utils/maskEmail';
import { SUPPORT_EMAIL } from '../lib/constants';
import { saveFileToDevice } from '../lib/saveFile';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import {friendlyEntryError} from '../utils/entryErrors';
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calculator,
  Camera,
  Check,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileText,
  HelpCircle,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Moon,
  RotateCcw,
  Shield,
  Star,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  changeOwnPassword,
  fetchMyDataExport,
  fetchMyRecoveryStatus,
  fetchOwnRecoveryEmail,
  requestOwnAccountDeletion,
  signOutUser,
  unstarMessageForUser,
  updateOwnAvatar,
  updateOwnFullName,
  requestRecoveryEmailVerification,
  isReauthRequired,
  updateUserLastSeen,
} from '../services/supabaseService';
import {
  AppTheme,
  AppUser,
  formatCompactLevelLabel,
  formatLevelLabel,
  isAdminUser,
  MAX_AVATAR_BYTES,
  PRESET_AVATARS,
  StarredMessage,
} from '../types';
import { RoleBadge } from './RoleBadge';
import { useIsCurrentUserFounder } from '../hooks/useFounder';
import { StarredMessagesModal } from './StarredMessagesModal';
import { renderPresetAvatarIcon, UserAvatar } from './UserAvatar';

export type { AppTheme };

interface ProfileViewProps {
  currentUser: AppUser;
  theme: AppTheme;
  starredMessages?: StarredMessage[];
  onToggleTheme: () => void;
  onJumpToMessage?: (chatId: string, messageId: string) => void;
  onProfileUpdated?: () => void;
  /** Shown for approvers and class reps; opens the scoped verification panel. */
  onOpenAdminPanel?: () => void;
}


function toTitleCaseName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

async function compressProfilePhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      image.src = objectUrl;
    });

    const targetSize = 512;
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is unavailable in this browser.');
    }

    const minSide = Math.min(img.width, img.height);
    const sx = Math.max(0, Math.floor((img.width - minSide) / 2));
    const sy = Math.max(0, Math.floor((img.height - minSide) / 2));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

    const qualities = [0.85, 0.72, 0.56];
    for (const quality of qualities) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
      );
      if (blob && blob.size <= MAX_AVATAR_BYTES) {
        return blob;
      }
    }
    throw new Error('Compressed image still exceeded the 2 MB avatar limit. Please choose another photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  theme,
  starredMessages = [],
  onToggleTheme,
  onJumpToMessage,
  onProfileUpdated,
  onOpenAdminPanel,
}) => {
  const isFounder = useIsCurrentUserFounder(Boolean(currentUser.uid));
  const [starredOpen, setStarredOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(currentUser.fullName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedBannerText, setSavedBannerText] = useState<string | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  // Recovery email
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryStatus, setRecoveryStatus] = useState<{ verified: boolean; maskedEmail: string | null } | null>(null);
  const [loadingRecovery, setLoadingRecovery] = useState(true);
  const [editingRecovery, setEditingRecovery] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const recoveryCheck = useTurnstile('recovery');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [savingRecovery, setSavingRecovery] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  // Address awaiting inbox confirmation — shown as "pending" until reload; the
  // verified binding (and this list) moves only when the new inbox confirms.
  const [pendingRecovery, setPendingRecovery] = useState('');
  const [reauthRequiredRecovery, setReauthRequiredRecovery] = useState(false);

  // Change password modal
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const passwordCheck = useTurnstile('password');
  const deleteCheck = useTurnstile('delete');
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);


  // Terms & Privacy Policy modals
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  // Delete account modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePasswordInput, setDeletePasswordInput] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [logoutError,setLogoutError] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteManualRequired, setDeleteManualRequired] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const closeDeleteModal = () => {
    if (deletingAccount) return;
    setDeleteModalOpen(false);
    setDeleteConfirmText('');
    setDeletePasswordInput('');
    setDeleteError(null);
  };

  // Android back closes the dialog on top instead of leaving the app.
  const closeTopDialog = (): boolean => {
    if (deleteModalOpen) {
      closeDeleteModal();
      return true;
    }
    if (passwordModalOpen) {
      setPasswordModalOpen(false);
      setPasswordError(null);
      return true;
    }
    if (avatarModalOpen) {
      setAvatarModalOpen(false);
      return true;
    }
    if (legalModal) {
      setLegalModal(null);
      return true;
    }
    if (starredOpen) {
      setStarredOpen(false);
      return true;
    }
    return false;
  };
  const anyDialogOpen = Boolean(
    deleteModalOpen || passwordModalOpen || avatarModalOpen || legalModal || starredOpen
  );
  useAndroidBack(anyDialogOpen, closeTopDialog);
  useBodyScrollLock(anyDialogOpen);

  const hasAdminRole = isAdminUser(currentUser);
  const canEditOwnName = hasAdminRole || currentUser.status !== 'approved';
  const availablePresetAvatars = PRESET_AVATARS.filter(
    (preset) => !preset.adminOnly || hasAdminRole
  );

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const load = () => {
      setLoadingRecovery(true);
      // Server truth for verified state (my_recovery_status RPC); the legacy
      // table only supplies the owner's own unverified address for display.
      // A status failure renders as "unknown", never as a wrong claim.
      Promise.all([
        fetchMyRecoveryStatus().catch(() => null),
        fetchOwnRecoveryEmail().catch(() => ''),
      ]).then(([status, legacy]) => {
        if (!active) return;
        setRecoveryStatus(status);
        setRecoveryEmail(legacy);
        setLoadingRecovery(false);
      });
    };
    load();
    window.addEventListener('gsu-recovery-verified', load);
    return () => {
      active = false;
      window.removeEventListener('gsu-recovery-verified', load);
    };
  }, [currentUser.uid]);

  const isDark = theme === 'dark';

  const showSavedToast = (message = 'Profile updated.') => {
    setSavedBannerText(message);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedBannerText(null), 4000);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditOwnName || saving) return;
    const formatted = toTitleCaseName(nameInput);
    if (formatted.length < 2) {
      setNameError('Full name must be at least 2 characters.');
      return;
    }
    if (formatted.length > 100) {
      setNameError('Full name must be 100 characters or fewer.');
      return;
    }
    setNameError(null);
    setSaving(true);
    try {
      await updateOwnFullName(currentUser.uid, formatted);
      setEditingName(false);
      onProfileUpdated?.();
      showSavedToast('Display name updated.');
    } catch (err) {
      setNameError(friendlyEntryError(err, 'Could not update display name.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRecoveryEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRecovery) return;
    const cleaned = recoveryInput.trim().toLowerCase();
    if (cleaned.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setRecoveryError('Please enter a valid email address.');
      return;
    }
    if (!recoveryPassword) {
      setRecoveryError('Please enter your current password.');
      return;
    }
    setRecoveryError(null);
    setSavingRecovery(true);
    try {
      await requestRecoveryEmailVerification(cleaned, recoveryPassword, await recoveryCheck.consume());
      setPendingRecovery(cleaned);
      setEditingRecovery(false);
      setRecoveryPassword('');
      showSavedToast('Verification link sent. Your current recovery email stays active until the new one is confirmed.');
    } catch (err) {
      if (isReauthRequired(err)) {
        setReauthRequiredRecovery(true);
        setRecoveryError(null);
      } else {
        setRecoveryError(friendlyEntryError(err, 'Could not update recovery email.'));
      }
    } finally {
      setSavingRecovery(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPassword) return;
    setPasswordError(null);
    if (!currentPasswordInput) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPasswordInput.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await changeOwnPassword(currentPasswordInput, newPasswordInput,await passwordCheck.consume());
      setPasswordModalOpen(false);
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      showSavedToast('Password changed successfully.');
    } catch (err) {
      setPasswordError(friendlyEntryError(err, 'Could not change password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  const clearUserDeviceData = () => {
    try {
      localStorage.removeItem(`gsu_gpa_calc_${currentUser.uid}`);
    } catch {
      // Ignore storage access errors
    }
  };

  const handleDownloadMyData = async () => {
    if (exportingData) return;
    setExportingData(true);
    setExportNotice(null);
    try {
      const data = await fetchMyDataExport(currentUser);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const safeId = (currentUser.idNumber || 'account').replace(/[^A-Za-z0-9]+/g, '-');
      const outcome = await saveFileToDevice({
        blob,
        fileName: `gsu-connect-data-${safeId}-${new Date().toISOString().slice(0, 10)}.json`,
      });
      const summary = `${data.counts.messages} messages, ${data.counts.notices} notices and ${data.counts.materials} materials`;
      setExportNotice(
        outcome === 'shared'
          ? `Ready: ${summary}. Choose where to save the file.`
          : `Downloaded: ${summary}.`
      );
    } catch (err) {
      setExportNotice(
        err instanceof Error ? `Could not prepare your data: ${err.message}` : 'Could not prepare your data.'
      );
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deletingAccount) return;
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Type DELETE in all caps to confirm.');
      return;
    }
    if (!deletePasswordInput) {
      setDeleteError('Please enter your password.');
      return;
    }
    setDeleteError(null);
    setDeletingAccount(true);
    try {
      const outcome = await requestOwnAccountDeletion(deletePasswordInput,await deleteCheck.consume());
      if (outcome === 'deleted') {
        clearUserDeviceData();
        setDeleteModalOpen(false);
        setDeleteConfirmText('');
        setDeletePasswordInput('');
        return;
      }
      setDeleteManualRequired(true);
      setDeletePasswordInput('');
    } catch (err) {
      setDeleteError(
        friendlyEntryError(err, 'Could not process account deletion.')
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || avatarSaving) return;
    setAvatarSaving(true);
    setAvatarError(null);
    try {
      const compressedBlob = await compressProfilePhoto(file);
      await updateOwnAvatar(
        currentUser.uid,
        { file: compressedBlob, avatarId: null },
        { isAdmin: hasAdminRole }
      );
      setAvatarModalOpen(false);
      showSavedToast('Profile photo updated.');
    } catch (err) {
      setAvatarError(friendlyEntryError(err, 'Failed to upload profile picture.'));
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleSelectPresetAvatar = async (avatarId: string) => {
    if (avatarSaving) return;
    setAvatarSaving(true);
    setAvatarError(null);
    try {
      await updateOwnAvatar(
        currentUser.uid,
        { photoURL: null, avatarId },
        { isAdmin: hasAdminRole }
      );
      setAvatarModalOpen(false);
      showSavedToast('Avatar updated.');
    } catch (err) {
      setAvatarError(friendlyEntryError(err, 'Failed to update avatar.'));
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleResetAvatar = async () => {
    if (avatarSaving) return;
    setAvatarSaving(true);
    setAvatarError(null);
    try {
      await updateOwnAvatar(
        currentUser.uid,
        { photoURL: null, avatarId: null },
        { isAdmin: hasAdminRole }
      );
      setAvatarModalOpen(false);
      showSavedToast('Avatar reset to initials.');
    } catch (err) {
      setAvatarError(friendlyEntryError(err, 'Failed to reset avatar.'));
    } finally {
      setAvatarSaving(false);
    }
  };

  const permissionsList = (() => {
    switch (currentUser.role) {
      case 'founder':
        return [
          'Full school-wide governance and verification access',
          'Assign administrative and academic roles',
          'Review reports and moderate campus content',
          'Publish notices to every audience tier',
        ];
      case 'faculty_admin':
        return [
          'Approve students and staff within your faculty',
          'Assign permitted roles and manage scoped accounts',
          'Review reports and moderate faculty content',
          'Publish faculty, department, and level notices',
        ];
      case 'dept_admin':
        return [
          `Approve or reject eligible sign-ups in ${currentUser.department}`,
          'Assign class reps and manage department accounts',
          'Publish department and level notices',
          'Participate in GSU General, department groups, and DMs',
        ];
      case 'class_rep':
        return [
          `Review eligible student sign-ups for ${currentUser.department} at your level`,
          'Publish notices to your level',
          'Participate in GSU General, cohort group, and DMs',
        ];
      case 'lecturer':
        return [
          'Publish notices to your department or its levels',
          'Manage timetable and live-class updates within your scope',
          'Participate in GSU General, Staff group, and DMs',
        ];
      case 'alumni':
        return [
          'Alumni member of the GSU Connect community',
          'Start private chats with approved students, staff, and alumni',
          'Report inappropriate messages for admin review',
        ];
      default:
        return [
          `Member of GSU General and ${currentUser.department} · ${formatCompactLevelLabel(currentUser.level, currentUser.is_alumni)}`,
          'Start private 1-to-1 chats with approved students & staff',
          'Report inappropriate messages for admin review',
        ];
    }
  })();

  const ndpaMailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `NDPA Account & Data Deletion Request — ${currentUser.idNumber}`
  )}&body=${encodeURIComponent(
    `Hello GSU Connect Support,\n\nUnder the Nigeria Data Protection Act (NDPA), please permanently delete my GSU Connect account and associated personal data.\n\nFull Name: ${currentUser.fullName}\nMatric / Staff ID: ${currentUser.idNumber}\nDepartment: ${currentUser.department}\n\nThank you.`
  )}`;

  return (
    <div className="max-w-2xl mx-auto space-y-4 bg-transparent">
      {onOpenAdminPanel && (
        <button
          type="button"
          onClick={onOpenAdminPanel}
          className="flex w-full min-h-[48px] items-center justify-between gap-3 rounded-xl border border-line/80 glass-card px-4 text-left transition-colors hover:bg-sunken cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Shield className="h-4 w-4 text-brand" />
            <span className="text-[13px] font-semibold text-ink">
              Verification &amp; Admin Panel
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-ink-muted" />
        </button>
      )}
      {/* Identity Card */}
      <div className="glass-hero relative overflow-hidden p-6 space-y-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-brand/20 blur-3xl"
        />
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex flex-col items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setAvatarError(null);
                setAvatarModalOpen(true);
              }}
              aria-label="Change profile picture or avatar"
              className="relative shrink-0 group cursor-pointer rounded-full focus:outline-none focus:ring-2 focus:ring-focus/40"
            >
              <UserAvatar
                name={currentUser.fullName}
                photoURL={currentUser.photoURL}
                avatarId={currentUser.avatarId}
                size="xl"
                roundedClass="rounded-full"
                fallbackClassName="bg-brand text-on-brand"
              />
              <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-slate-900 dark:bg-brand text-on-brand border-2 border-white dark:border-line flex items-center justify-center shadow-resting group-hover:scale-105 transition-transform">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-ink leading-snug line-clamp-2 break-words">
                  {currentUser.fullName}
                </h2>
                <RoleBadge role={currentUser.role} showStudent founder={isFounder} />
              </div>
              <p className="text-sm font-mono text-ink-muted mt-0.5 break-words">
                {currentUser.idNumber}
              </p>
              {!canEditOwnName && (
                <p className="text-[12px] text-ink-muted mt-1">
                  Contact an admin to change your name.
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setAvatarError(null);
                  setAvatarModalOpen(true);
                }}
                className="mt-1.5 text-xs font-semibold text-brand hover:underline cursor-pointer"
              >
                Change photo
              </button>
            </div>
          </div>

          {canEditOwnName && !editingName && (
            <button
              type="button"
              onClick={() => {
                setNameInput(currentUser.fullName);
                setNameError(null);
                setEditingName(true);
              }}
              className="glass-field min-h-[40px] px-3 rounded-xl border border-line/80 hover:border-line-strong text-xs font-semibold text-ink-soft inline-flex items-center justify-center gap-1.5 shrink-0 self-center cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Name</span>
            </button>
          )}
        </div>

        {canEditOwnName && editingName && (
          <form onSubmit={handleSaveName} className="space-y-2 pt-1">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  setNameError(null);
                }}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl glass-field border border-line/80 text-sm text-ink focus:outline-none focus:border-brand"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-4 rounded-xl bg-brand hover:bg-brand-strong text-on-brand text-xs font-semibold cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(false);
                    setNameError(null);
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-line text-xs font-semibold text-ink-body dark:text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
            {nameError && (
              <p className="text-xs text-danger">{nameError}</p>
            )}
          </form>
        )}

        {savedBannerText && (
          <div
            role="status"
            className="rounded-xl bg-brand-subtle dark:bg-brand-subtle/60 border border-success-line dark:border-success-line/70 px-3 py-2 text-xs text-brand inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4 text-brand" />
            <span>{savedBannerText}</span>
          </div>
        )}

        {/* Department & Level Grid (Role omitted as shown by header badge) */}
        <div className="divide-y divide-line border-t border-line pt-1">
          <div className="py-3">
            <p className="text-[12px] font-medium text-ink-muted">Department</p>
            <p className="text-sm font-semibold text-ink mt-0.5">
              {currentUser.department}
            </p>
            <p className="text-[12px] text-ink-muted mt-1">
              Contact an admin to change your department.
            </p>
          </div>
          <div className="py-3">
            <p className="text-[12px] font-medium text-ink-muted">Level</p>
            <p className="text-sm font-semibold text-ink mt-0.5 tabular-nums">
              {formatLevelLabel(currentUser.level, currentUser.is_alumni)}
            </p>
            <p className="text-[12px] text-ink-muted mt-1">
              To change your level, contact an admin. Level changes require document verification.
            </p>
          </div>
        </div>

        {(currentUser.studyCourses?.length || currentUser.studySpot) && (
          <div className="rounded-2xl bg-brand-subtle/70 dark:bg-brand-subtle/35 border border-success-line/70 dark:border-success-line/60 p-3.5 space-y-1.5">
            <p className="text-[12px] font-semibold text-brand flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Study Partner Profile</span>
            </p>
            {currentUser.studyCourses && currentUser.studyCourses.length > 0 && (
              <p className="text-xs text-ink-soft">
                <span className="font-semibold">Courses:</span>{' '}
                {currentUser.studyCourses.join(', ')}
              </p>
            )}
            {currentUser.studySpot && (
              <p className="text-xs text-ink-body dark:text-ink-soft flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
                <span>Preferred spot: {currentUser.studySpot}</span>
              </p>
            )}
          </div>
        )}
      </div>

      <h2 className="px-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Settings</h2>
      {/* Appearance / Theme Toggle */}
      <div className="glass-card p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-sunken text-ink-soft dark:text-warn flex items-center justify-center shrink-0">
            {isDark ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">
              Appearance
            </p>
            <p className="text-xs text-ink-muted">
              {isDark ? 'Dark mode enabled' : 'Light mode enabled'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Toggle dark mode"
          onClick={onToggleTheme}
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-focus/30 ${
            isDark
              ? 'bg-brand border-brand'
              : 'glass-toggle border-line'
          }`}
        >
          <span
            className={`inline-flex h-6 w-6 transform items-center justify-center rounded-full bg-white text-ink-soft shadow-resting transition-transform ${
              isDark ? 'translate-x-7' : 'translate-x-1'
            }`}
          >
            {isDark ? (
              <Moon className="w-3.5 h-3.5 text-brand" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-warn" />
            )}
          </span>
        </button>
      </div>

      {/* Saved / Starred Messages */}
      <button
        type="button"
        onClick={() => setStarredOpen(true)}
        className="w-full glass-card hover:border-warn hover:border-warn/80 p-5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-warn-bg dark:bg-warn-bg/60 text-warn flex items-center justify-center shrink-0">
            <Star className="w-5 h-5 fill-current" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">
              Starred Messages
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {starredMessages.length === 0
                ? 'Bookmark important notes & timetables'
                : `${starredMessages.length} saved ${starredMessages.length === 1 ? 'message' : 'messages'}`}
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-ink-muted shrink-0" />
      </button>

      <h2 className="px-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Account</h2>
      {/* Security & Recovery */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 text-ink">
          <KeyRound className="w-4 h-4 text-brand" />
          <h3 className="text-sm font-bold">Account Security</h3>
        </div>

        {/* Recovery Email */}
        <div className="rounded-2xl bg-sunken dark:bg-sunken/70 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-ink-muted">
              Recovery Email
            </span>
            {!editingRecovery && (
              <button
                type="button"
                onClick={() => {
                  setRecoveryInput(recoveryEmail);
                  setRecoveryPassword('');
                  setRecoveryError(null);
                  setEditingRecovery(true);
                }}
                className="text-xs font-semibold text-brand hover:underline cursor-pointer"
              >
                {recoveryEmail ? 'Edit' : 'Add'}
              </button>
            )}
          </div>

          {!editingRecovery ? (
            <>
            {loadingRecovery ? (
              <p className="text-xs font-medium text-ink-body dark:text-ink-soft">
                Loading...
              </p>
            ) : recoveryStatus?.verified ? (
              <p className="text-xs font-semibold text-ink flex flex-wrap items-center gap-2">
                <span className="break-all">{recoveryStatus.maskedEmail}</span>
                <span className="inline-flex items-center rounded-full bg-brand-subtle dark:bg-brand-subtle/40 text-brand px-2 py-0.5 text-[10px] font-semibold">
                  Verified
                </span>
              </p>
            ) : recoveryEmail ? (
              <>
                <p className="text-xs font-semibold text-ink flex flex-wrap items-center gap-2">
                  <span className="break-all">{maskEmail(recoveryEmail)}</span>
                  <span className="inline-flex items-center rounded-full bg-warn-line dark:bg-warn/40 text-warn px-2 py-0.5 text-[10px] font-semibold">
                    Not verified
                  </span>
                </p>
                {recoveryStatus !== null && (
                  <p className="text-[12px] text-ink-muted pt-0.5">
                    Confirm the link we sent to this address — it stays unverified until you do.
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs font-medium text-ink-body dark:text-ink-soft">
                No verified recovery email yet — add one and confirm the link we send.
              </p>
            )}
            {pendingRecovery && (
              <p className="text-[12px] font-medium text-warn pt-1">
                Pending confirmation: {maskEmail(pendingRecovery)} — open the link we sent there. Your current recovery email stays active until then.
              </p>
            )}
            </>
          ) : (
            <form onSubmit={handleSaveRecoveryEmail} className="space-y-2 pt-1">
              <div className="flex flex-col gap-2">
                <input
                  type="email"
                  required
                  value={recoveryInput}
                  onChange={(e) => {
                    setRecoveryInput(e.target.value);
                    setRecoveryError(null);
                  }}
                  placeholder="yourname@example.com"
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-line/80 glass-card text-xs text-ink focus:outline-none focus:border-brand"
                />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={recoveryPassword}
                onChange={(e) => {
                  setRecoveryPassword(e.target.value);
                  setRecoveryError(null);
                }}
                placeholder="Enter your current password to confirm"
                aria-label="Current password"
                className="w-full min-h-[40px] px-3 rounded-xl border border-line/80 glass-card text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-brand"
              />
                {recoveryCheck.widget}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingRecovery}
                    className="min-h-[40px] px-3.5 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold cursor-pointer"
                  >
                    {savingRecovery ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    disabled={savingRecovery}
                    onClick={() => {
                      setEditingRecovery(false);
                      setRecoveryPassword('');
                      setRecoveryError(null);
                    }}
                    className="min-h-[40px] px-3 rounded-xl border border-line text-xs font-semibold text-ink-body dark:text-ink-soft cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
              {reauthRequiredRecovery && (
                <div role="alert" className="rounded-xl border border-warn bg-warn-bg dark:bg-warn-bg/30 p-2 space-y-2">
                  <p className="text-[12px] font-medium text-warn dark:text-warn-line">
                    For your security, sign in again before changing your verified recovery address — the current session is too old to make this change.
                  </p>
                  <button
                    type="button"
                    onClick={() => { void signOutUser('local'); }}
                    className="min-h-[36px] px-3 rounded-lg bg-warn text-warn-on text-[12px] font-semibold"
                  >
                    Sign in again
                  </button>
                </div>
              )}
              {recoveryError && (
                <p className="text-xs text-danger">{recoveryError}</p>
              )}
            </form>
          )}
        </div>

        {/* Change Password */}
        <button
          type="button"
          onClick={() => {
            setCurrentPasswordInput('');
            setNewPasswordInput('');
            setConfirmPasswordInput('');
            setPasswordError(null);
            setPasswordModalOpen(true);
          }}
          className="w-full min-h-[46px] px-4 rounded-2xl border border-line hover:bg-sunken flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-ink">
              Change Password
            </p>
            <p className="text-[12px] text-ink-muted">
              Update your GSU Connect sign-in password
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
        </button>
      </div>

      <h2 className="px-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Privacy</h2>
      {/* Who Can See My Info */}
      <div className="glass-card p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-ink">
          <Eye className="w-4 h-4 text-brand" />
          <h3 className="text-sm font-bold">Who Can See My Info</h3>
        </div>
        <div className="space-y-2 text-xs text-ink-body dark:text-ink-soft leading-relaxed">
          <p>
            <span className="font-semibold text-ink">
              Visible to approved GSU members:
            </span>{' '}
            Your full name, department, level, profile photo/avatar, role badge, and study partner courses appear in campus directories and chats.
          </p>
          <p>
            <span className="font-semibold text-ink">
              Restricted &amp; private info:
            </span>{' '}
            Only you and authorized reviewers can see your registration ID. Class reps and department helpers review student submissions only; staff submissions go to admins. Your phone number and recovery email are never shown to other members and are used only for login and account recovery. Uploaded verification documents are deleted within 24 hours after approval.
          </p>
        </div>
      </div>

      {/* Account Access */}
      <div className="glass-card p-6 space-y-3">
        <div className="flex items-center gap-2 text-ink">
          <Shield className="w-4 h-4 text-brand" />
          <h3 className="text-sm font-bold">Account Access</h3>
        </div>
        <ul className="space-y-2 text-sm text-ink-body dark:text-ink-soft">
          {permissionsList.map((line) => (
            <li key={line} className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-brand shrink-0 mt-0.5" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      <h2 className="px-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Support</h2>
      {/* Support & Legal */}
      <div className="glass-card p-5 sm:p-6 space-y-2">
        <h3 className="text-sm font-bold text-ink mb-3 flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-brand" />
          <span>Support &amp; Legal</span>
        </h3>

        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
            `GSU Connect Support — ${currentUser.idNumber}`
          )}`}
          className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-sunken flex items-center justify-between gap-3 text-xs font-semibold text-ink-soft transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-ink-muted" />
            <span>Help &amp; Support ({SUPPORT_EMAIL})</span>
          </span>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
        </a>

        <button
          type="button"
          onClick={() => setLegalModal('terms')}
          className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-sunken flex items-center justify-between gap-3 text-xs font-semibold text-ink-soft transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-ink-muted" />
            <span>Terms of Use</span>
          </span>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setLegalModal('privacy')}
          className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-sunken flex items-center justify-between gap-3 text-xs font-semibold text-ink-soft transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-ink-muted" />
            <span>Privacy Policy</span>
          </span>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
        </button>
      </div>

      {/* Sign Out */}
      <button
        type="button"
        onClick={() => signOutUser('local').catch(e=>setLogoutError('Could not sign out. Please try again.'))}
        className="w-full min-h-[48px] rounded-2xl glass-card hover:bg-sunken hover:text-ink text-ink-soft font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Sign out on this device</span>
      </button>
      {logoutError && <p role="alert">{logoutError}</p>}
      <button
        type="button"
        onClick={async () => {
          await updateUserLastSeen(currentUser.uid).catch(() => undefined);
          await signOutUser('global').catch(e=>setLogoutError('Could not sign out. Please try again.'));
        }}
        className="w-full min-h-[48px] rounded-2xl glass-card hover:bg-danger-bg/40 hover:border-danger/70 hover:text-danger text-ink-soft font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Sign out of all devices</span>
      </button>

      {/* Download My Data */}
      <div className="glass-card p-5 space-y-2.5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="text-xs font-bold text-ink">Download My Data</p>
            <p className="text-[12px] text-ink-muted mt-0.5">
              Get a copy of your account details, the notices you posted, the materials you uploaded
              and the messages you sent. Photos, voice notes and files are not included.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadMyData}
            disabled={exportingData}
            className="min-h-[38px] px-3.5 rounded-xl border border-line text-ink-soft hover:bg-sunken disabled:opacity-60 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingData ? 'Preparing…' : 'Download'}</span>
          </button>
        </div>
        {exportNotice && (
          <p role="status" className="text-[12px] text-ink-soft">
            {exportNotice}
          </p>
        )}
      </div>

      {/* Delete My Account & Data (NDPA) */}
      <div className="rounded-xl border border-danger-line/80 dark:border-danger/60 bg-danger-bg/40 dark:bg-danger-bg/20 p-5 space-y-2.5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="text-xs font-bold text-danger">
              Delete My Account &amp; Data
            </p>
            <p className="text-[12px] text-danger/80 dark:text-danger/80 mt-0.5">
              Permanently erase your GSU Connect account and personal data under the Nigeria Data Protection Act (NDPA).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('');
              setDeletePasswordInput('');
              setDeleteError(null);
              setDeleteManualRequired(false);
              setDeleteModalOpen(true);
            }}
            className="min-h-[38px] px-3.5 rounded-xl bg-danger hover:bg-danger text-danger-on text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Account</span>
          </button>
        </div>
      </div>

      {starredOpen && (
        <StarredMessagesModal
          starredMessages={starredMessages}
          onClose={() => setStarredOpen(false)}
          onUnstar={(messageId) => unstarMessageForUser(currentUser.uid, messageId)}
          onJumpToMessage={(chatId, messageId) => {
            setStarredOpen(false);
            onJumpToMessage?.(chatId, messageId);
          }}
        />
      )}

      {/* Avatar Picker Modal */}
      {avatarModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile picture and avatar"
          onClick={() => !avatarSaving && setAvatarModalOpen(false)}
          className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto glass-sheet sheet-rise rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 space-y-5 shadow-overlay"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">
                  Profile Photo &amp; Avatar
                </h3>
                <p className="text-xs text-ink-muted">
                  Upload a photo or pick a campus avatar badge
                </p>
              </div>
              <button
                type="button"
                disabled={avatarSaving}
                onClick={() => setAvatarModalOpen(false)}
                aria-label="Close avatar picker"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-3 py-1">
              <UserAvatar
                name={currentUser.fullName}
                photoURL={currentUser.photoURL}
                avatarId={currentUser.avatarId}
                size="2xl"
                roundedClass="rounded-2xl"
                fallbackClassName="bg-brand text-on-brand"
              />
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={avatarSaving}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[42px] px-4 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{avatarSaving ? 'Saving...' : 'Upload Photo'}</span>
                </button>

                <button
                  type="button"
                  disabled={avatarSaving}
                  onClick={() => cameraInputRef.current?.click()}
                  className="camera-only min-h-[42px] px-4 rounded-xl border border-line hover:bg-sunken disabled:opacity-60 text-ink-soft text-xs font-semibold items-center gap-2 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-brand" />
                  <span>Take photo</span>
                </button>

                {(currentUser.photoURL || currentUser.avatarId) && (
                  <button
                    type="button"
                    disabled={avatarSaving}
                    onClick={handleResetAvatar}
                    className="min-h-[42px] px-3.5 rounded-xl border border-line hover:bg-sunken disabled:opacity-60 text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Use Initials</span>
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUploadPhoto}
                className="hidden"
              />
              {/* Camera-first picker, same validation as the upload button. */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleUploadPhoto}
                className="hidden"
                tabIndex={-1}
                aria-hidden="true"
              />
            </div>

            {avatarError && (
              <div className="rounded-xl bg-danger-bg dark:bg-danger-bg/60 border border-danger-line dark:border-danger/70 px-3 py-2 text-xs text-danger">
                {avatarError}
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Campus Preset Avatars
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {availablePresetAvatars.map((preset) => {
                  const selected =
                    !currentUser.photoURL && currentUser.avatarId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={avatarSaving}
                      onClick={() => handleSelectPresetAvatar(preset.id)}
                      title={preset.label}
                      className={`relative rounded-2xl p-2 flex flex-col items-center gap-1.5 border transition-all cursor-pointer disabled:opacity-60 ${
                        selected
                          ? 'border-brand bg-brand-subtle/70 dark:bg-brand-subtle/50 ring-2 ring-success/30'
                          : 'border-line hover:border-line bg-sunken/60 dark:bg-sunken/40'
                      }`}
                    >
                      <div
                        className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${preset.gradientClass} text-white flex items-center justify-center shadow-resting shrink-0`}
                      >
                        {renderPresetAvatarIcon(preset.iconKey, 'w-5 h-5')}
                      </div>
                      <span className="text-[10px] font-semibold text-ink-soft text-center leading-tight line-clamp-2 break-words w-full">
                        {preset.label}
                      </span>
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-brand text-on-brand flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {passwordModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Change Password"
          onClick={() => !savingPassword && setPasswordModalOpen(false)}
          className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md glass-sheet sheet-rise rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 space-y-4 shadow-overlay"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">
                Change Password
              </h3>
              <button
                type="button"
                disabled={savingPassword}
                onClick={() => setPasswordModalOpen(false)}
                aria-label="Close change password dialog"
                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPasswordInput}
                  onChange={(e) => {
                    setCurrentPasswordInput(e.target.value);
                    setPasswordError(null);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1">
                  New Password (minimum 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPasswordInput}
                  onChange={(e) => {
                    setNewPasswordInput(e.target.value);
                    setPasswordError(null);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPasswordInput}
                  onChange={(e) => {
                    setConfirmPasswordInput(e.target.value);
                    setPasswordError(null);
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              {passwordCheck.widget}
              {passwordError && (
                <div className="rounded-xl bg-danger-bg dark:bg-danger-bg/60 border border-danger-line dark:border-danger/70 px-3 py-2 text-xs text-danger">
                  {passwordError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={savingPassword}
                  onClick={() => setPasswordModalOpen(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-line text-xs font-semibold text-ink-body dark:text-ink-soft cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="min-h-[40px] px-4 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold cursor-pointer"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Legal Modals (Terms / Privacy Policy) */}
      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={legalModal === 'terms' ? 'Terms of Use' : 'Privacy Policy'}
          onClick={() => setLegalModal(null)}
          className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[85vh] overflow-y-auto glass-sheet sheet-rise rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 space-y-4 shadow-overlay"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">
                  {legalModal === 'terms' ? 'GSU Connect Terms of Use' : 'GSU Connect Privacy Policy'}
                </h3>
                <p className="text-[12px] text-ink-muted mt-0.5">
                  Last updated: November 17, 2026
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close legal information"
                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {legalModal === 'terms' ? (
              <div className="space-y-3 text-xs text-ink-body dark:text-ink-soft leading-relaxed">
                <p>
                  <strong className="text-ink">Who Operates GSU Connect:</strong>{' '}
                  GSU Connect is an independent, student-built community for Gombe State University students, created without an official relationship with the university. It is not operated, endorsed or supervised by GSU, and notices posted in the app are not official university communications unless a verified source is shown. For support or inquiries, contact{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-semibold text-brand underline"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
                <p>
                  <strong className="text-ink">Eligibility &amp; Minimum Age:</strong>{' '}
                  To register and use GSU Connect, you must be at least 18 years old and a current or former student, graduate/alumnus, or staff member of Gombe State University.
                </p>
                <p>
                  <strong className="text-ink">Accurate Identity:</strong>{' '}
                  You agree to register with your real name, Matric/Staff ID, department, and academic level. Impersonation, falsified verification documents, or misrepresenting your role or cohort is prohibited and may result in suspension or removal.
                </p>
                <p>
                  <strong className="text-ink">Campus Conduct &amp; Moderation:</strong>{' '}
                  Harassment, spam, scams, hate speech, and unauthorized sharing of private student or staff data are forbidden across chats, study spaces and other enabled features. App admins and authorized moderators may review reported content and suspend accounts that violate these rules.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-ink-body dark:text-ink-soft leading-relaxed">
                <p>
                  <strong className="text-ink">Operator &amp; Scope:</strong>{' '}
                  GSU Connect is an independent, student-built app for verified GSU students, alumni and staff (minimum age 18+). It has no official relationship with Gombe State University, which does not operate or endorse it. We process personal data in line with the{' '}
                  <strong className="text-ink">
                    Nigeria Data Protection Act (NDPA)
                  </strong>{' '}
                  to verify campus eligibility and run community features.
                </p>
                <p>
                  <strong className="text-ink">Information Collected:</strong>{' '}
                  Full name, Matric/Staff ID, department, academic level, recovery email, optional phone number, profile avatar/photo, and verification ID documents uploaded during onboarding.
                </p>
                <p>
                  <strong className="text-ink">Cloud Storage &amp; Visibility:</strong>{' '}
                  Account data, messages, and shared files are stored in Supabase. Chats are access-controlled, not end-to-end encrypted; authorized administrative moderation is possible. Phone numbers and recovery emails are kept private, and student IDs are visible only to the applicant and authorized reviewers. Staff applications and their proof are restricted to the applicant and admins. A colleague asked to vouch sees the applicant’s name and department, not the application or its files. GPA calculator entries are saved to your account and can be read only by you.
                </p>
                <p>
                  <strong className="text-ink">Data Retention:</strong>{' '}
                  Verification ID documents are scheduled for deletion within 24 hours after your account is approved. Contact support if you need confirmation that a document was removed. Active account profile and community data are retained while your account remains active and removed upon verified account deletion.
                </p>
                <p>
                  <strong className="text-ink">Your NDPA Rights:</strong>{' '}
                  Under the Nigeria Data Protection Act (NDPA), you may request access, correction, or erasure of your personal data at any time from your Profile or by emailing{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-semibold text-brand underline"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="min-h-[40px] px-4 rounded-xl bg-brand hover:bg-brand-strong text-on-brand text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account & Data Confirmation Modal (NDPA) */}
      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Account and Data"
          onClick={closeDeleteModal}
          className="scrim flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md glass-sheet sheet-rise rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 space-y-4 shadow-overlay"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-bold">Delete Account &amp; Data</h3>
              </div>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={closeDeleteModal}
                aria-label="Close delete account dialog"
                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {deleteManualRequired ? (
              <div className="space-y-3 text-xs text-ink-body dark:text-ink-soft leading-relaxed">
                <div className="rounded-2xl bg-warn-bg dark:bg-warn-bg/50 border border-warn-line dark:border-warn p-3.5 text-warn dark:text-warn-line">
                  Instant automated server erasure is not yet active on the backend, so we have not removed your account yet. Under the{' '}
                  <strong>Nigeria Data Protection Act (NDPA)</strong>, send a verified deletion request below and our team will erase your account and data promptly.
                </div>

                <a
                  href={ndpaMailtoHref}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-danger hover:bg-danger text-danger-on text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>Send NDPA Deletion Email ({SUPPORT_EMAIL})</span>
                </a>

                <button
                  type="button"
                  onClick={async () => {
                    clearUserDeviceData();
                    await updateUserLastSeen(currentUser.uid).catch(() => undefined);
                    await signOutUser();
                  }}
                  className="w-full min-h-[42px] px-4 rounded-xl border border-line hover:bg-sunken text-xs font-semibold text-ink-soft cursor-pointer"
                >
                  Clear Local Device Data &amp; Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleDeleteAccount} className="space-y-3">
                <p className="text-xs text-ink-body dark:text-ink-soft leading-relaxed">
                  In accordance with the{' '}
                  <strong className="text-ink">
                    Nigeria Data Protection Act (NDPA)
                  </strong>
                  , this permanently requests removal of your profile, credentials, and personal account data from GSU Connect. This cannot be undone.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-ink-soft mb-1">
                    Type <span className="font-mono font-bold text-danger">DELETE</span> to confirm
                  </label>
                  <input
                    type="text"
                    required
                    value={deleteConfirmText}
                    onChange={(e) => {
                      setDeleteConfirmText(e.target.value);
                      setDeleteError(null);
                    }}
                    placeholder="DELETE"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-line bg-sunken text-sm font-mono text-ink focus:outline-none focus:border-danger"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-soft mb-1">
                    Enter your password to confirm
                  </label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={deletePasswordInput}
                    onChange={(e) => {
                      setDeletePasswordInput(e.target.value);
                      setDeleteError(null);
                    }}
                    placeholder="Your current password"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-danger"
                  />
                </div>

                {deleteCheck.widget}
                {deleteError && (
                  <div className="rounded-xl bg-danger-bg dark:bg-danger-bg/60 border border-danger-line dark:border-danger/70 px-3 py-2 text-xs text-danger">
                    {deleteError}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={closeDeleteModal}
                    className="min-h-[40px] px-4 rounded-xl border border-line text-xs font-semibold text-ink-body dark:text-ink-soft cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={deletingAccount || deleteConfirmText.trim().toUpperCase() !== 'DELETE' || !deletePasswordInput}
                    className="min-h-[40px] px-4 rounded-xl bg-danger hover:bg-danger disabled:opacity-50 text-danger-on text-xs font-semibold cursor-pointer"
                  >
                    {deletingAccount ? 'Processing...' : 'Confirm Deletion'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
