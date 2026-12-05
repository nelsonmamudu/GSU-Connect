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
  BadgeCheck,
  Bell,
  BookOpen,
  GraduationCap,
  HardDriveDownload,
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
  Languages,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Rotate3d,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trash2,
  WifiOff,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  changeOwnPassword,
  fetchMoments,
  fetchMyConfessions,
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
  formatFileSize,
  formatLevelLabel,
  isAdminUser,
  MAX_AVATAR_BYTES,
  PRESET_AVATARS,
  StarredMessage,
  CampusConfession,
  Moment,
} from '../types';
import { RoleBadge } from './RoleBadge';
import { useIsCurrentUserFounder } from '../hooks/useFounder';
import { StarredMessagesModal } from './StarredMessagesModal';
import { GlassSegmented, GlassSheet, usePrefersReducedMotion } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';
import { haptic } from '../lib/haptics';
import { liteModeReason, useLiteMode, type LiteModeSetting } from '../lib/liteMode';
import { clearOfflineLibrary, useOfflineLibrary } from '../lib/offlineLibrary';
import {
  fetchNotificationPreferences,
  saveNotificationPreferences,
  type NotificationPreferences,
} from '../services/notifications';
import { currentPushState, disablePush, enablePush, type PushState } from '../lib/push';
import { renderPresetAvatarIcon, UserAvatar } from './UserAvatar';

export type { AppTheme };

/** One row of the notification sheet: label, hint and a real switch. */
const NotificationToggle: React.FC<{
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}> = ({ label, hint, checked, disabled = false, onChange }) => (
  <div className="flex items-center justify-between gap-4 py-1.5">
    <div className="min-w-0">
      <p className="text-[13.5px] font-semibold text-ink">{label}</p>
      {hint && <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">{hint}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className="relative inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-full disabled:opacity-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus:ring-focus/40"
    >
      <span
        className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors ${
          checked ? 'bg-brand border-brand' : 'glass-toggle border-line'
        }`}
      >
        <span
          className={`inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow-resting transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  </div>
);

function MemberCardFront({ user }: { user: AppUser }) {
  return (
    <div className="relative h-full min-h-[210px] overflow-hidden rounded-[28px] bg-[#064d38] p-5 text-left text-white shadow-card">
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#ffb400]/90" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-4 top-14 h-40 w-40 rounded-full border border-white/20" />
      <p className="relative text-[12px] font-bold uppercase tracking-[0.14em] text-white/80">
        GSU Connect · Member
      </p>
      <div className="relative mt-4 flex items-center gap-3.5">
        <UserAvatar
          name={user.fullName}
          photoURL={user.photoURL}
          avatarId={user.avatarId}
          size="xl"
          roundedClass="rounded-full"
          fallbackClassName="bg-white/15 text-white"
        />
        <div className="min-w-0">
          <p className="truncate font-display text-[22px] font-bold leading-tight tracking-[-0.02em]">
            {user.fullName}
          </p>
          <p className="truncate text-[14px] text-white/85">
            {user.department || user.faculty || 'Gombe State University'} ·{' '}
            {formatCompactLevelLabel(user.level, user.is_alumni) || 'Member'}
          </p>
        </div>
      </div>
      <p className="relative mt-5 truncate font-mono text-[15px] font-semibold tracking-[0.12em] text-white/90">
        {user.idNumber}
      </p>
      <Rotate3d className="absolute bottom-4 right-4 h-5 w-5 text-white/70" aria-hidden="true" />
    </div>
  );
}

function MemberCardBack({ user }: { user: AppUser }) {
  // Deterministic decorative member mark from the user's ID (not a live QR credential).
  const seed = [...`${user.uid}:${user.idNumber}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return (
    <div className="grid h-full min-h-[210px] place-items-center rounded-[28px] border border-line bg-surface p-4 text-center shadow-card">
      <div>
        <div className="mx-auto grid h-[88px] w-[88px] grid-cols-6 gap-[3px] rounded-2xl bg-white p-2 ring-1 ring-line" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <span
              key={i}
              className={`rounded-[2px] ${
                ((seed >>> (i % 24)) + i * 7 + (i % 5)) % 3 === 0 ? 'bg-[#14181b]' : 'bg-[#14181b]/10'
              }`}
            />
          ))}
        </div>
        <p className="mt-2.5 text-[14px] font-semibold text-ink">
          Verified {user.accountType === 'staff' ? 'staff member' : user.is_alumni ? 'graduate' : 'student'} · GSU Connect
        </p>
        <p className="mx-auto mt-0.5 max-w-[30ch] text-[12px] leading-snug text-ink-3">
          Not an official GSU ID. Independent student-built community.
        </p>
      </div>
    </div>
  );
}

interface ProfileViewProps {
  currentUser: AppUser;
  theme: AppTheme;
  starredMessages?: StarredMessage[];
  onToggleTheme: () => void;
  onJumpToMessage?: (chatId: string, messageId: string) => void;
  onProfileUpdated?: () => void;
  /** Shown for approvers and class reps; opens the scoped verification panel. */
  onOpenAdminPanel?: () => void;
  /** Counts supplied by the shell so the profile does not load chats twice. */
  stats?: { connections?: number };
  /** Derived engagement: streak, points and badges (see lib/engagement.ts). */
  engagement?: React.ReactNode;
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
  engagement,
  onToggleTheme,
  onJumpToMessage,
  onProfileUpdated,
  onOpenAdminPanel,
  stats,
}) => {
  const isFounder = useIsCurrentUserFounder(Boolean(currentUser.uid));
  // Lite Mode is a device preference, not an account one: it is about this
  // phone's data, and it defaults from what the browser reports about the link.
  const { setting: liteSetting, setSetting: setLiteSetting } = useLiteMode();
  const offlineLibrary = useOfflineLibrary(currentUser.uid);
  const [confirmClearOffline, setConfirmClearOffline] = useState(false);
  const [offlineClearNotice, setOfflineClearNotice] = useState<string | null>(null);
  const [profileSheet, setProfileSheet] = useState<
    'security' | 'privacy' | 'appearance' | 'language' | 'notifications' | 'data' | 'support' | null
  >(null);
  // Notification settings are real: the toggles write to the database and the
  // notice/message fan-out reads them, so switching one off stops the row existing.
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences | null>(null);
  const [notifBusy, setNotifBusy] = useState<string | null>(null);
  const [notifNotice, setNotifNotice] = useState<string | null>(null);
  const [pushState, setPushState] = useState<PushState>(currentPushState());
  const [quietStart, setQuietStart] = useState('');
  const [quietEnd, setQuietEnd] = useState('');

  useEffect(() => {
    if (profileSheet !== 'notifications') return;
    let alive = true;
    setPushState(currentPushState());
    setNotifNotice(null);
    fetchNotificationPreferences()
      .then((prefs) => {
        if (!alive) return;
        setNotifPrefs(prefs);
        setQuietStart(prefs.quietHoursStart ?? '');
        setQuietEnd(prefs.quietHoursEnd ?? '');
      })
      .catch(() => {
        if (alive) setNotifNotice('Notification settings could not be loaded.');
      });
    return () => {
      alive = false;
    };
  }, [profileSheet]);

  const applyNotificationPrefs = async (
    patch: Partial<NotificationPreferences> & { clearQuietHours?: boolean },
    label: string
  ) => {
    setNotifBusy(label);
    setNotifNotice(null);
    try {
      const next = await saveNotificationPreferences(patch);
      setNotifPrefs(next);
      setQuietStart(next.quietHoursStart ?? '');
      setQuietEnd(next.quietHoursEnd ?? '');
    } catch {
      setNotifNotice('That change did not save. Try again.');
    } finally {
      setNotifBusy(null);
    }
  };

  const togglePushNotifications = async () => {
    if (!notifPrefs) return;

    if (notifPrefs.pushEnabled) {
      setNotifBusy('push');
      await disablePush();
      await applyNotificationPrefs({ pushEnabled: false }, 'push');
      setPushState(currentPushState());
      return;
    }

    const state = currentPushState();
    setPushState(state);
    if (state === 'unsupported') {
      setNotifNotice('This browser cannot receive push. The in-app inbox still works.');
      return;
    }
    if (state === 'not_configured') {
      setNotifNotice('Push is not set up for this campus yet. The in-app inbox still works.');
      return;
    }
    if (state === 'denied') {
      setNotifNotice('Notifications are blocked in your browser settings.');
      return;
    }

    const result = await enablePush();
    setPushState(currentPushState());
    if (!result.ok) {
      setNotifNotice(
        result.reason === 'denied'
          ? 'Notifications are blocked in your browser settings.'
          : 'Push could not be enabled on this device.'
      );
      return;
    }
    await applyNotificationPrefs({ pushEnabled: true }, 'push');
  };
  const [postCount, setPostCount] = useState(0);
  const [momentCount, setMomentCount] = useState(0);
  // The same two fetches also keep the profile feed's grid populated.
  const [myPosts, setMyPosts] = useState<CampusConfession[]>([]);
  const [myMoments, setMyMoments] = useState<Moment[]>([]);
  const [meTab, setMeTab] = useState<'posts' | 'moments' | 'achievements'>('posts');
  const [cardFlipped, setCardFlipped] = useState(false);
  const reduceMotion = usePrefersReducedMotion();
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
    if (starredOpen) {
      setStarredOpen(false);
      return true;
    }
    return false;
  };
  const anyDialogOpen = Boolean(
    deleteModalOpen || passwordModalOpen || avatarModalOpen || starredOpen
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

  // Post and moment counts are fetched once, client-side, from the same sources
  // the Campus feed uses; nothing is invented for display.
  useEffect(() => {
    let alive = true;
    void Promise.all([
      fetchMyConfessions().catch(() => []),
      fetchMoments().catch(() => []),
    ]).then(([posts, moments]) => {
      if (!alive) return;
      const mine = moments.filter((m) => m.authorId === currentUser.uid);
      setMyPosts(posts);
      setMyMoments(mine);
      setPostCount(posts.length);
      setMomentCount(mine.length);
    });
    return () => {
      alive = false;
    };
  }, [currentUser.uid]);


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
      localStorage.removeItem('gsu_focus_sessions_v1');
    } catch {
      // Ignore storage access errors
    }
    void clearOfflineLibrary(currentUser.uid).catch(() => undefined);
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

  const connections = stats?.connections ?? 0;
  const openTo = [
    ...(currentUser.studyCourses?.length
      ? [{ label: 'Study partner', Icon: BookOpen }]
      : []),
    ...(currentUser.studySpot
      ? [{ label: `Campus meetups · ${currentUser.studySpot}`, Icon: MapPin }]
      : []),
  ];
  const achievements: { icon: React.ComponentType<{ className?: string }>; label: string }[] = [
    ...(currentUser.status === 'approved'
      ? [{ icon: Shield, label: 'Verified member' as const }]
      : []),
    ...(isAdminUser(currentUser) || isFounder
      ? [{ icon: Shield, label: 'Campus moderator' as const }]
      : []),
    ...(currentUser.studyCourses?.length
      ? [{ icon: BookOpen, label: 'Study partner' as const }]
      : []),
    ...(postCount >= 5 ? [{ icon: Sparkles, label: 'Top contributor' as const }] : []),
    ...(currentUser.is_alumni
      ? [{ icon: Star, label: formatCompactLevelLabel(currentUser.level, true) }]
      : [{ icon: Star, label: formatCompactLevelLabel(currentUser.level, false) }]),
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-4 bg-transparent">
      {/* The prototype's Me: a dotted green cover closed by a yellow rule, with
          the photo sitting on that line. No card around it. */}
      <div className="relative -mx-3 sm:mx-0 sm:rounded-[26px] sm:overflow-hidden">
        <div
          aria-hidden="true"
          className="dotgrid relative h-32 w-full bg-gradient-to-br from-[#06603a] via-[#087a48] to-[#06603a]"
        >
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-accent" />
        </div>
        <div className="relative -mt-11 px-4 pb-4 sm:px-5">
          <div className="flex items-end justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setAvatarError(null);
                setAvatarModalOpen(true);
              }}
              aria-label="Change profile picture or avatar"
              className="gx-press relative shrink-0 rounded-full border-4 border-canvas bg-canvas"
            >
              <UserAvatar
                name={currentUser.fullName}
                photoURL={currentUser.photoURL}
                avatarId={currentUser.avatarId}
                size="xl"
                roundedClass="rounded-full"
                fallbackClassName="bg-brand text-on-brand"
              />
              <span className="absolute -bottom-0.5 -right-0.5 grid h-7 w-7 place-items-center rounded-full border-2 border-[var(--gx-card-solid)] bg-brand text-on-brand">
                <Camera className="h-3.5 w-3.5" />
              </span>
            </button>
            <div className="mb-1 flex items-center gap-1.5">
              <RoleBadge role={currentUser.role} showStudent founder={isFounder} />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <h2 className="font-display text-[26px] font-extrabold leading-none tracking-tight text-ink">
              {currentUser.fullName}
            </h2>
            {currentUser.status === 'approved' && (
              <BadgeCheck className="h-[21px] w-[21px] shrink-0 text-brand" aria-label="Verified" />
            )}
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            <span className="font-mono">@{currentUser.idNumber.toLowerCase()}</span>
            <span aria-hidden="true"> · </span>
            {formatLevelLabel(currentUser.level, currentUser.is_alumni)}
            <span aria-hidden="true"> · </span>
            {currentUser.department}
          </p>

          {/* The prototype's three centred figures, straight under the name. */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: 'Posts', value: postCount, Icon: Edit3, tone: 'text-sky-ink' },
              { label: 'Moments', value: momentCount, Icon: Camera, tone: 'text-[#ff7a45]' },
              { label: 'Connections', value: connections, Icon: Users, tone: 'text-brand' },
            ].map(({ label, value, Icon, tone }) => (
              <div key={label} className="rounded-[24px] border border-line/70 bg-surface p-3.5 shadow-card">
                <Icon className={`h-5 w-5 ${tone}`} aria-hidden="true" />
                <p className="mt-2 font-display text-[28px] font-extrabold leading-none tracking-[-0.04em] tabular-nums text-ink">
                  {value}
                </p>
                <p className="mt-1 truncate text-[13px] font-medium text-ink-3">{label}</p>
              </div>
            ))}
          </div>

          {canEditOwnName && !editingName && (
            <button
              type="button"
              onClick={() => {
                setNameInput(currentUser.fullName);
                setNameError(null);
                setEditingName(true);
              }}
              className="gx-press mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-ink px-5 text-[14px] font-bold text-bg"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit name
            </button>
          )}

          {canEditOwnName && editingName && (
            <form onSubmit={handleSaveName} className="mt-2.5 space-y-2">
              <div className="flex gap-2">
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
                  className="min-h-[44px] flex-1 rounded-full border border-line bg-sunken/70 px-4 text-sm text-ink focus:border-focus focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] rounded-full bg-brand px-4 text-xs font-bold text-on-brand"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(false);
                    setNameError(null);
                  }}
                  className="gx-chip min-h-[44px] px-3 text-xs font-semibold text-ink-soft"
                >
                  Cancel
                </button>
              </div>
              {nameError && <p className="text-xs text-danger">{nameError}</p>}
              {!canEditOwnName && (
                <p className="text-[12px] text-ink-muted">
                  Contact an admin to change your name.
                </p>
              )}
            </form>
          )}

          {/* Member card (§11): flippable Harmattan credential. Decorative
              member mark on the back — explicitly not an official GSU ID. */}
          <div className="mt-6">
            <SectionTitle>Member card</SectionTitle>
            <button
              type="button"
              onClick={() => {
                haptic('selection');
                setCardFlipped((f) => !f);
              }}
              aria-pressed={cardFlipped}
              aria-label={cardFlipped ? 'Show front of member card' : 'Flip member card'}
              className="block w-full text-left [perspective:1000px]"
            >
              {reduceMotion ? (
                cardFlipped ? (
                  <MemberCardBack user={currentUser} />
                ) : (
                  <MemberCardFront user={currentUser} />
                )
              ) : (
                <div
                  className={`relative h-[210px] transition-transform duration-700 [transform-style:preserve-3d] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                    cardFlipped ? '[transform:rotateY(180deg)]' : ''
                  }`}
                >
                  <div className="absolute inset-0 [backface-visibility:hidden]">
                    <MemberCardFront user={currentUser} />
                  </div>
                  <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <MemberCardBack user={currentUser} />
                  </div>
                </div>
              )}
            </button>
          </div>

          {engagement && <div className="mt-3">{engagement}</div>}

          {(currentUser.studyCourses?.length || currentUser.studySpot) && (
            <div className="mt-2.5 rounded-2xl border border-line bg-sunken/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.06em] text-brand">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Study partner
                </p>
                <span className="inline-flex items-center gap-1 rounded-md bg-success-bg px-1.5 py-0.5 text-[12px] font-extrabold uppercase tracking-[0.05em] text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                  Open
                </span>
              </div>

              {currentUser.studyCourses && currentUser.studyCourses.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {currentUser.studyCourses.map((course) => (
                    <span
                      key={course}
                      className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[12px] font-bold uppercase tracking-[0.02em] text-ink-soft"
                    >
                      {course}
                    </span>
                  ))}
                </div>
              )}
              {currentUser.studySpot && (
                <p className="mt-1.5 flex items-center gap-1 text-[12px] font-semibold text-ink-soft">
                  <MapPin className="h-3 w-3 shrink-0 text-brand" aria-hidden="true" />
                  <span className="truncate">{currentUser.studySpot}</span>
                </p>
              )}
            </div>
          )}

          {savedBannerText && (
            <div
              role="status"
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-success-line bg-brand-subtle px-3 py-1.5 text-[12px] font-medium text-brand"
            >
              <Check className="h-3.5 w-3.5" />
              {savedBannerText}
            </div>
          )}


          {/* Open to — turns the profile into a signal */}
          {openTo.length > 0 && (
            <div className="mt-3">
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                Open to
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {openTo.map(({ label, Icon }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-subtle/60 px-2.5 py-1 text-[12px] font-semibold text-brand dark:bg-brand-subtle/40"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Profile as feed — Posts · Moments · Achievements */}
      <div className="space-y-2 pt-1">
        <GlassSegmented
          label="Profile sections"
          items={[
            { key: 'posts', label: 'Posts', count: postCount },
            { key: 'achievements', label: 'Badges' },
            { key: 'moments', label: 'Moments', count: momentCount },
          ]}
          value={meTab}
          onChange={(next) => {
            haptic('selection');
            setMeTab(next);
          }}
        />

        {meTab === 'posts' &&
          (myPosts.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5">
              {myPosts.map((post) => (
                <div
                  key={post.id}
                  className="relative aspect-square overflow-hidden rounded-xl border border-line/70 bg-surface/70 p-2"
                >
                  {post.mediaUrl ? (
                    <img
                      src={post.mediaUrl}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <p className="line-clamp-5 text-[12px] leading-snug text-ink-soft">
                      {post.text}
                    </p>
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-black/55 px-1.5 py-0.5 text-[12px] font-bold uppercase tracking-wide text-white">
                    {post.category}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="gx-card p-4 text-center text-[12px] text-ink-muted">
              Posts you write in Campus stay here, even after they leave the feed.
            </p>
          ))}

        {meTab === 'moments' &&
          (myMoments.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5">
              {myMoments.map((moment) => (
                <div
                  key={moment.id}
                  className="relative aspect-square overflow-hidden rounded-xl border border-line/70 bg-sunken"
                >
                  {moment.posterUrl ? (
                    <img
                      src={moment.posterUrl}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-ink-muted">
                      <Camera className="h-5 w-5" />
                    </div>
                  )}
                  <span className="absolute bottom-1 right-1 rounded-full bg-black/55 px-1.5 py-0.5 font-mono text-[12px] font-bold text-white">
                    {moment.durationSeconds}s
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="gx-card p-4 text-center text-[12px] text-ink-muted">
              Moments you share show up here while they last.
            </p>
          ))}

        {meTab === 'achievements' && (
          <div className="grid grid-cols-2 gap-1.5">
            {achievements.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-[22px] border border-line/70 bg-surface p-3 shadow-card"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-ink">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 text-[13px] font-semibold leading-snug text-ink">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grouped settings list — each row opens a glass sheet */}
      <div className="space-y-2 pt-1">
        <h2 className="gx-label">Your account</h2>
        <div className="gx-group">
          <button type="button" onClick={() => setProfileSheet('security')} className="gx-row">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand-ink">
              <KeyRound className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Account security</span>
              <span className="block truncate text-[13px] text-ink-3">
                Recovery email, password, permissions
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>

          <button type="button" onClick={() => setProfileSheet('privacy')} className="gx-row">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-sky-soft text-sky-ink">
              <Eye className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Privacy &amp; access</span>
              <span className="block truncate text-[13px] text-ink-3">
                Who can see what, what your role allows
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>

          <button type="button" onClick={() => setProfileSheet('notifications')} className="gx-row">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-coral-soft text-coral-ink">
              <Bell className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Notifications</span>
              <span className="block truncate text-[13px] text-ink-3">
                Push, quiet hours, what reaches you
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>

          <button type="button" onClick={() => setProfileSheet('appearance')} className="gx-row">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-ink text-bg">
              {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Appearance</span>
              <span className="block truncate text-[13px] text-ink-3">
                {isDark ? 'Dark' : 'Light'} theme · follows your device
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>

          <button type="button" onClick={() => setProfileSheet('language')} className="gx-row">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand-ink">
              <Languages className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Language</span>
              <span className="block truncate text-[13px] text-ink-3">
                English · Hausa coming soon
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-gold-soft px-2.5 py-0.5 text-[12px] font-bold text-gold-ink">
              Coming soon
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>

          <button type="button" onClick={() => setStarredOpen(true)} className="gx-row">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-gold-soft text-gold-ink">
              <Star className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Saved messages</span>
              <span className="block truncate text-[13px] text-ink-3">
                {starredMessages.length === 0
                  ? 'Bookmark notices and timetables'
                  : `${starredMessages.length} saved`}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="gx-label">Data &amp; help</h2>
        <div className="gx-group">
          <button type="button" onClick={() => setProfileSheet('data')} className="gx-row">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-sky-soft text-sky-ink">
              <Download className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Data &amp; storage</span>
              <span className="block truncate text-[13px] text-ink-3">
                {offlineLibrary.count > 0
                  ? `Lite mode · ${offlineLibrary.count} offline ${offlineLibrary.count === 1 ? 'file' : 'files'}`
                  : 'Lite mode, offline files, your data'}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>

          <button type="button" onClick={() => setProfileSheet('support')} className="gx-row">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-sunken text-ink">
              <HelpCircle className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Help &amp; support</span>
              <span className="block truncate text-[13px] text-ink-3">
                Contact us, terms, privacy policy
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
          </button>

          {onOpenAdminPanel && (
            <button type="button" onClick={onOpenAdminPanel} className="gx-row">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand-ink">
                <Shield className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ink">
                  Verification &amp; admin
                </span>
                <span className="block truncate text-[13px] text-ink-3">
                  Review sign-ups and reports
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
            </button>
          )}
        </div>
      </div>

      <p className="mx-auto max-w-[36ch] px-6 pt-3 text-center text-[12px] leading-relaxed text-ink-3">
        GSU Connect is independent and student-built. Not affiliated with, endorsed by, or operated
        by Gombe State University.
      </p>

      <GlassSheet
        open={profileSheet === 'notifications'}
        onClose={() => setProfileSheet(null)}
        title="Notifications"
        subtitle="What reaches you, and when."
        size="tall"
      >
        {notifNotice && (
          <div
            role="status"
            className="mb-3 rounded-xl bg-warn-bg px-3 py-2 text-[12px] font-medium text-warn dark:bg-warn-bg/60"
          >
            {notifNotice}
          </div>
        )}

        {!notifPrefs ? (
          <p className="py-8 text-center text-sm text-ink-muted">Loading…</p>
        ) : (
          <div className="space-y-3">
            <div className="glass-card p-4">
              <NotificationToggle
                label="Push notifications"
                hint={
                  pushState === 'granted'
                    ? 'On for this device'
                    : pushState === 'denied'
                      ? 'Blocked in your browser settings'
                      : pushState === 'not_configured'
                        ? 'Not set up for this campus yet'
                        : pushState === 'unsupported'
                          ? 'This browser cannot receive push'
                          : 'Get notified when the app is closed'
                }
                checked={notifPrefs.pushEnabled}
                disabled={notifBusy === 'push'}
                onChange={() => void togglePushNotifications()}
              />
            </div>

            <div className="glass-card space-y-1 p-4">
              <p className="gx-label mb-1">In the app</p>
              <NotificationToggle
                label="Notices"
                hint="New notices addressed to your level, department or faculty"
                checked={notifPrefs.notices}
                disabled={notifBusy === 'notices'}
                onChange={() =>
                  void applyNotificationPrefs({ notices: !notifPrefs.notices }, 'notices')
                }
              />
              <NotificationToggle
                label="Chat messages"
                hint="Messages in groups you have not muted"
                checked={notifPrefs.chats}
                disabled={notifBusy === 'chats'}
                onChange={() => void applyNotificationPrefs({ chats: !notifPrefs.chats }, 'chats')}
              />
              <NotificationToggle
                label="Moderation"
                hint="Decisions about your reports and submissions"
                checked={notifPrefs.moderation}
                disabled={notifBusy === 'moderation'}
                onChange={() =>
                  void applyNotificationPrefs(
                    { moderation: !notifPrefs.moderation },
                    'moderation'
                  )
                }
              />
            </div>

            <div className="glass-card space-y-3 p-4">
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Quiet hours</p>
                <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
                  No push between these times. Your inbox still fills, and nothing is lost.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  aria-label="Quiet hours start"
                  value={quietStart}
                  onChange={(event) => setQuietStart(event.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                />
                <span className="text-xs text-ink-muted">to</span>
                <input
                  type="time"
                  aria-label="Quiet hours end"
                  value={quietEnd}
                  onChange={(event) => setQuietEnd(event.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!quietStart || !quietEnd || notifBusy === 'quiet'}
                  onClick={() =>
                    void applyNotificationPrefs(
                      { quietHoursStart: quietStart, quietHoursEnd: quietEnd },
                      'quiet'
                    )
                  }
                  className="min-h-[44px] rounded-xl bg-brand px-4 text-[13px] font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-50"
                >
                  Save quiet hours
                </button>
                {notifPrefs.quietHoursStart || notifPrefs.quietHoursEnd ? (
                  <button
                    type="button"
                    disabled={notifBusy === 'quiet'}
                    onClick={() =>
                      void applyNotificationPrefs({ clearQuietHours: true }, 'quiet')
                    }
                    className="min-h-[44px] rounded-xl border border-line px-4 text-[13px] font-semibold text-ink-soft hover:bg-sunken disabled:opacity-50"
                  >
                    Turn off
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </GlassSheet>

      <GlassSheet
        open={profileSheet === 'appearance'}
        onClose={() => setProfileSheet(null)}
        title="Appearance"
        subtitle="Pick a theme, or follow your device."
      >

      {/* Appearance / Theme Toggle */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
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
            className="relative inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus:ring-focus/40"
          >
            <span
              className={`relative inline-flex h-8 w-14 items-center rounded-full border transition-colors ${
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
            </span>
          </button>
        </div>
      </div>

      </GlassSheet>

      <GlassSheet
        open={profileSheet === 'language'}
        onClose={() => setProfileSheet(null)}
        title="Language"
        subtitle="Choose the language GSU Connect uses on your phone."
      >
        <div className="space-y-3" role="radiogroup" aria-label="App language">
          <button
            type="button"
            role="radio"
            aria-checked="true"
            onClick={() => haptic('selection')}
            className="flex min-h-[64px] w-full items-center gap-3.5 rounded-[22px] border border-brand/40 bg-brand-soft p-4 text-left"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-brand text-[14px] font-extrabold text-on-brand">
              EN
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-ink">English</span>
              <span className="block text-[13px] text-brand-ink">Currently in use</span>
            </span>
            <Check className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
          </button>

          <div
            role="radio"
            aria-checked="false"
            aria-disabled="true"
            className="flex min-h-[64px] w-full items-center gap-3.5 rounded-[22px] border border-line bg-surface p-4 text-left opacity-90"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-sunken text-[14px] font-extrabold text-ink-2">
              HA
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-ink">
                Hausa
                <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[12px] font-bold text-gold-ink">
                  Coming soon
                </span>
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">
                Not available yet. The app stays in English for now.
              </span>
            </span>
          </div>
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-ink-3">
          Hausa translation is on the roadmap for a later update. Dates and ₦ amounts stay
          formatted for your device&apos;s locale in the meantime.
        </p>
      </GlassSheet>

      <GlassSheet
        open={profileSheet === 'security'}
        onClose={() => setProfileSheet(null)}
        title="Account security"
        subtitle="Recovery email, password and what your role can do."
      >
      <h2 className="gx-label">Security</h2>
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
                <span className="inline-flex items-center rounded-full bg-brand-subtle dark:bg-brand-subtle/40 text-brand px-2 py-0.5 text-[12px] font-semibold">
                  Verified
                </span>
              </p>
            ) : recoveryEmail ? (
              <>
                <p className="text-xs font-semibold text-ink flex flex-wrap items-center gap-2">
                  <span className="break-all">{maskEmail(recoveryEmail)}</span>
                  <span className="inline-flex items-center rounded-full bg-warn-line dark:bg-warn/40 text-warn px-2 py-0.5 text-[12px] font-semibold">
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
                  className="flex-1 min-h-[44px] px-3 rounded-xl border border-line/80 glass-card text-xs text-ink focus:outline-none focus:border-focus"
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
                className="w-full min-h-[44px] px-3 rounded-xl border border-line/80 glass-card text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-focus"
              />
                {recoveryCheck.widget}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingRecovery}
                    className="min-h-[44px] px-3.5 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold cursor-pointer"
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
                    className="min-h-[44px] px-3 rounded-xl border border-line text-xs font-semibold text-ink-body dark:text-ink-soft cursor-pointer"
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
                    className="min-h-[44px] px-3 rounded-lg bg-warn text-warn-on text-[12px] font-semibold"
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

      </GlassSheet>

      <GlassSheet
        open={profileSheet === 'privacy'}
        onClose={() => setProfileSheet(null)}
        title="Privacy & access"
        subtitle="What other members can see, and what your role allows."
      >
      <h2 className="gx-label">Visibility</h2>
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

      </GlassSheet>

      <GlassSheet
        open={profileSheet === 'support'}
        onClose={() => setProfileSheet(null)}
        title="Help & support"
        subtitle="Support, terms of use and privacy policy."
      >
      <h2 className="gx-label">Support</h2>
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

        <a
          href="#sheet-terms"
          data-sheet="terms"
          className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-sunken flex items-center justify-between gap-3 text-xs font-semibold text-ink-soft transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-ink-muted" />
            <span>Terms of Use</span>
          </span>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
        </a>

        <a
          href="#sheet-privacy"
          data-sheet="privacy"
          className="w-full min-h-[44px] px-3.5 rounded-2xl hover:bg-sunken flex items-center justify-between gap-3 text-xs font-semibold text-ink-soft transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-ink-muted" />
            <span>Privacy Policy</span>
          </span>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
        </a>
      </div>

      </GlassSheet>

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

      <GlassSheet
        open={profileSheet === 'data'}
        onClose={() => setProfileSheet(null)}
        title="Data & storage"
        subtitle="How much data the app uses, a copy of yours, and erasing it."
      >
      {/* Lite Mode */}
      <div className="glass-card space-y-3 p-4">
        <div>
          <p className="text-[13.5px] font-semibold text-ink">Lite Mode (Data saver)</p>
          <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
            {liteModeReason(liteSetting)}. Large photos wait for a tap, story videos
            only play on tap, and Liquid Glass uses solid paint. Auto turns on
            automatically on 2G/3G.
          </p>
        </div>
        <GlassSegmented<LiteModeSetting>
          label="Lite Mode"
          value={liteSetting}
          onChange={(value) => setLiteSetting(value)}
          items={[
            { key: 'auto', label: 'Auto' },
            { key: 'on', label: 'On' },
            { key: 'off', label: 'Off' },
          ]}
        />
      </div>

      {/* Offline Library */}
      <div className="glass-card space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand-ink">
              <HardDriveDownload className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-ink">Offline library</p>
              <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
                {offlineLibrary.count === 0
                  ? 'Save past questions from Academics → Materials to read them with no internet.'
                  : `${offlineLibrary.count} ${offlineLibrary.count === 1 ? 'file' : 'files'} · ${formatFileSize(offlineLibrary.totalBytes)} stored on this phone.`}
              </p>
            </div>
          </div>
          {offlineLibrary.count > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-bold text-brand-ink">
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              Ready offline
            </span>
          )}
        </div>
        {offlineLibrary.count > 0 &&
          (confirmClearOffline ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sunken px-3 py-2">
              <p className="text-[12px] font-semibold text-ink">
                Remove all {offlineLibrary.count} saved offline {offlineLibrary.count === 1 ? 'file' : 'files'}?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearOffline(false)}
                  className="min-h-[44px] rounded-lg px-3 text-[12px] font-semibold text-ink-soft"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setConfirmClearOffline(false);
                    await offlineLibrary.clear();
                    setOfflineClearNotice('Offline files removed from this phone.');
                  }}
                  className="min-h-[44px] rounded-lg bg-danger px-3 text-[12px] font-semibold text-danger-on"
                >
                  Remove all
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setOfflineClearNotice(null);
                setConfirmClearOffline(true);
              }}
              className="min-h-[44px] rounded-xl border border-line px-3.5 text-[12px] font-semibold text-ink-soft hover:bg-sunken"
            >
              Clear offline files
            </button>
          ))}
        {offlineClearNotice && (
          <p role="status" className="text-[12px] font-medium text-brand">
            {offlineClearNotice}
          </p>
        )}
      </div>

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
            className="min-h-[44px] px-3.5 rounded-xl border border-line text-ink-soft hover:bg-sunken disabled:opacity-60 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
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
            className="min-h-[44px] px-3.5 rounded-xl bg-danger hover:bg-danger text-danger-on text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Account</span>
          </button>
        </div>
      </div>

      </GlassSheet>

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
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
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
                  className="min-h-[44px] px-4 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{avatarSaving ? 'Saving...' : 'Upload Photo'}</span>
                </button>

                <button
                  type="button"
                  disabled={avatarSaving}
                  onClick={() => cameraInputRef.current?.click()}
                  className="camera-only min-h-[44px] px-4 rounded-xl border border-line hover:bg-sunken disabled:opacity-60 text-ink-soft text-xs font-semibold items-center gap-2 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-brand" />
                  <span>Take photo</span>
                </button>

                {(currentUser.photoURL || currentUser.avatarId) && (
                  <button
                    type="button"
                    disabled={avatarSaving}
                    onClick={handleResetAvatar}
                    className="min-h-[44px] px-3.5 rounded-xl border border-line hover:bg-sunken disabled:opacity-60 text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
                      <span className="text-[12px] font-semibold text-ink-soft text-center leading-tight line-clamp-2 break-words w-full">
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
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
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
                  className="w-full min-h-[44px] px-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-focus"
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
                  className="w-full min-h-[44px] px-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-focus"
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
                  className="w-full min-h-[44px] px-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-focus"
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
                  className="min-h-[44px] px-4 rounded-xl border border-line text-xs font-semibold text-ink-body dark:text-ink-soft cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="min-h-[44px] px-4 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold cursor-pointer"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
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
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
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
                  className="w-full min-h-[44px] px-4 rounded-xl border border-line hover:bg-sunken text-xs font-semibold text-ink-soft cursor-pointer"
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
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line bg-sunken text-sm font-mono text-ink focus:outline-none focus:border-danger"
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
                    className="w-full min-h-[44px] px-3 rounded-xl border border-line bg-sunken text-sm text-ink focus:outline-none focus:border-danger"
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
                    className="min-h-[44px] px-4 rounded-xl border border-line text-xs font-semibold text-ink-body dark:text-ink-soft cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={deletingAccount || deleteConfirmText.trim().toUpperCase() !== 'DELETE' || !deletePasswordInput}
                    className="min-h-[44px] px-4 rounded-xl bg-danger hover:bg-danger disabled:opacity-50 text-danger-on text-xs font-semibold cursor-pointer"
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
