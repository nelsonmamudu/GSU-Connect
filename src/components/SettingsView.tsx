import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Contrast,
  Copy,
  Download,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  Info,
  HardDriveDownload,
  Briefcase,
  KeyRound,
  LifeBuoy,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  MessageCircle,
  Moon,
  Play,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Vibrate,
  VolumeX,
  X,
} from 'lucide-react';
import { APP_VERSION } from '../lib/appVersion';
import { supabase } from '../lib/supabase';
import {
  changeOwnPassword,
  fetchMyConfessions,
  fetchMyDataExport,
  fetchMyRecoveryStatus,
  fetchOwnRecoveryEmail,
  isReauthRequired,
  recentlyDeletedDaysLeft,
  requestOwnAccountDeletion,
  restoreConfession,
  requestRecoveryEmailVerification,
  signOutUser,
  toggleBlockUser,
  unstarMessageForUser,
  updateUserLastSeen,
} from '../services/supabaseService';
import {
  fetchNotificationPreferences,
  saveNotificationPreferences,
  type NotificationPreferences,
} from '../services/notifications';
import {
  currentPushState,
  pushDisable,
  pushEnable,
  nativeSettingsOpener,
  refreshPushState,
  type PushState,
} from '../lib/push';
import { isNativeShell } from '../lib/platform';
import {
  formatCompactLevelLabel,
  formatFileSize,
  formatShortTime,
  type AppTheme,
  type AppUser,
  type CampusConfession,
  type StarredMessage,
} from '../types';
import type { AppTab, SettingsSubpage } from '../lib/tabNavigation';
import { SUPPORT_EMAIL } from '../lib/constants';
import { saveFileToDevice } from '../lib/saveFile';
import { friendlyEntryError } from '../utils/entryErrors';
import { maskEmail } from '../utils/maskEmail';
/* Door Book p.536 — the code-confirmed recovery email page. Behind `VITE_RECOVERY_CODE`, which is
   unset in production: with the flag off this import pulls in the screen but no row offers it, and
   `settings/security` keeps the link-based flow that ships today. */
import { RecoveryLaterScreen } from './auth/RecoveryLaterScreen';
import { recoveryCodeMode, sendRecoveryCode, verifyRecoveryCode } from '../lib/recoveryCode';
import { haptic, isHapticsEnabled, setHapticsEnabled } from '../lib/haptics';
import { useAndroidBack } from '../lib/backButton';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
import { useBodyScrollLock } from '../lib/scrollLock';
import { liteModeReason, useLiteMode, type LiteModeSetting } from '../lib/liteMode';
import { useVideoAutoplay, videoAutoplayReason, type VideoAutoplaySetting } from '../lib/postVideoPrefs';
import { clearOfflineLibrary, useOfflineLibrary } from '../lib/offlineLibrary';
import { readSavedPostIds } from '../lib/postEngagement';
import { fetchMutedUserIds, setMuted } from '../services/postEngagementService';
import { pluralise } from '../utils/pluralise';
import {
  ACCENT_SWATCHES,
  applyAccentPrefs,
  DEFAULT_GLASS_LEVEL,
  glassLevelValueText,
  readAccent,
  readAccentTint,
  setAccent,
  setAccentTint,
  setGlassLevel,
  setGlassQuality,
  type AccentChoice,
  type GlassQuality,
  setIncreaseContrast,
  setReduceMotion,
  setReduceTransparency,
  setTextScale,
  useDisplayPrefs,
  type TextScale,
} from '../lib/displayPrefs';
import { useTurnstile } from './Turnstile';
import { GlassSegmented } from './ui/Glass';
import { useToast } from './system/Toast';
import { IconTile } from './ui/IconTile';
import { ListGroup, ListRow, Toggle } from './ui/ListGroup';
import { Button } from './ui/Button';
import { StateBlock } from './ui/StateBlock';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';
import { EditProfileSheet } from './EditProfileSheet';
import { AvatarPickerDialog } from './AvatarPickerDialog';
import { SavedScreen } from './SavedScreen';
import { requestErrorText } from '../lib/requestError';
import { useFeature } from '../lib/featureFlags';

export type ThemePreference = 'light' | 'dark' | 'auto';
type InviteCodeRow = {
  id: string;
  code: string;
  department: string;
  level: string;
  max_uses: number;
  uses: number;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_CODE_COLUMNS = 'id, code, department, level, max_uses, uses, expires_at, revoked_at, created_at';

/** Crypto-random 8-character code without confusing 0/O/1/I. */
function generateInviteCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => INVITE_CODE_ALPHABET[b % INVITE_CODE_ALPHABET.length]).join('');
}

type SettingsIcon = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;

export interface SettingsViewProps {
  page: 'root' | SettingsSubpage;
  currentUser: AppUser;
  theme: AppTheme;
  themePreference: ThemePreference;
  onSelectTheme: (pref: ThemePreference) => void;
  onToggleTheme: () => void;
  onNavigate: (tab: AppTab) => void;
  onOpenNotices?: () => void;
  onOpenReview?: () => void;
  onOpenAdminPanel?: () => void;
  onOpenRoleTools?: () => void;
  onOpenPlus?: () => void;
  onComposeNotice?: () => void;
  reviewCount?: number;
  canReview?: boolean;
  canAccessAdmin?: boolean;
  canPublishNotice?: boolean;
  starredMessages?: StarredMessage[];
  onJumpToMessage?: (chatId: string, messageId: string) => void;
  confessions?: CampusConfession[];
  onOpenPost?: (postId: string) => void;
  approvedUsers?: AppUser[];
  onProfileUpdated?: () => void;
  /** Re-read the feed after a mute change so hidden posts leave at once. */
  onMutesChanged?: () => void;
  onOpenStudyPartners?: () => void;
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 mt-1 px-1 text-[13px] font-semibold text-ink-2">
      {children}
    </h2>
  );
}

/**
 * Final §7.15 Settings: every drill-down is a push (never a modal sheet).
 * Only quick pickers (Edit profile, Change photo, Change password, Delete
 * account, Sign-out confirmation) use dialogs above the page.
 */
const SettingsViewBody: React.FC<SettingsViewProps> = ({
  page,
  currentUser,
  theme,
  themePreference,
  onSelectTheme,
  onToggleTheme,
  onNavigate,
  onOpenNotices,
  onOpenReview,
  onOpenAdminPanel,
  onOpenRoleTools,
  onOpenPlus,
  onComposeNotice,
  reviewCount = 0,
  canReview = false,
  canAccessAdmin = false,
  canPublishNotice = false,
  starredMessages = [],
  onJumpToMessage,
  confessions = [],
  onOpenPost,
  approvedUsers = [],
  onProfileUpdated,
  onMutesChanged,
  onOpenStudyPartners,
}) => {
  const plusEnabled = useFeature('gsu_plus');
  const live = useRef(true);
  const notifLock = useRef(false);
  const mutationLocks = useRef(new Set<string>());
  const unblockLock = useRef(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [blockedOverride, setBlockedOverride] = useState<string[] | null>(null);
  useEffect(() => { setBlockedOverride(null); }, [currentUser.blockedUsers]);
  const [mutedIds, setMutedIds] = useState<string[] | null>(null);
  const [mutedLoadError, setMutedLoadError] = useState(false);
  const [unmuteBusyId, setUnmuteBusyId] = useState<string | null>(null);
  const unmuteLock = useRef(false);
  useEffect(() => {
    if (page !== 'muted' && page !== 'privacy' && page !== 'root') return;
    let alive = true;
    fetchMutedUserIds(currentUser.uid)
      .then((ids) => { if (alive) { setMutedIds(ids); setMutedLoadError(false); } })
      .catch(() => { if (alive) setMutedLoadError(true); });
    return () => { alive = false; };
  }, [page, currentUser.uid]);
  /* Recently deleted (design p.99). `fetchMyConfessions` is the one read that
     still returns a deleted post — 20261343 keeps deleted_at rows in
     my_confessions() for exactly this screen, while can_read_confession() hides
     them from every other reader — so the list filters them back out of the
     author's own posts and shows only what is waiting. */
  const [deletedPosts, setDeletedPosts] = useState<CampusConfession[] | null>(null);
  const [deletedLoadError, setDeletedLoadError] = useState(false);
  const [restoreBusyId, setRestoreBusyId] = useState<string | null>(null);
  const restoreLock = useRef(false);
  const [deletedRetry, setDeletedRetry] = useState(0);
  useEffect(() => {
    if (page !== 'deleted') return;
    let alive = true;
    fetchMyConfessions()
      .then((rows) => {
        if (!alive) return;
        setDeletedPosts(rows.filter((row) => row.deletedAt).sort((a, b) => (b.deletedAt?.toMillis?.() ?? 0) - (a.deletedAt?.toMillis?.() ?? 0)));
        setDeletedLoadError(false);
      })
      .catch(() => { if (alive) setDeletedLoadError(true); });
    return () => { alive = false; };
  }, [page, currentUser.uid, deletedRetry]);
  const [notifRetry, setNotifRetry] = useState(0);
  const [notifLoadError, setNotifLoadError] = useState(false);
  const toast = useToast();
  const [inviteCodes, setInviteCodes] = useState<InviteCodeRow[]>([]);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteLoadError, setInviteLoadError] = useState(false);
  const [inviteRetry, setInviteRetry] = useState(0);
  const [inviteDepartment, setInviteDepartment] = useState(currentUser.department || '');
  const [inviteLevel, setInviteLevel] = useState<string>(currentUser.level || '');
  const [inviteMaxUses, setInviteMaxUses] = useState('1');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState<string | null>(null);

  useEffect(() => {
    if (page !== 'invite-codes') return;
    let alive = true;
    setInviteLoading(true);
    setInviteLoadError(false);
    void supabase
      .from('invite_codes')
      .select(INVITE_CODE_COLUMNS)
      .eq('created_by', currentUser.uid)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!alive) return;
        setInviteLoading(false);
        if (error) {
          setInviteLoadError(true);
          return;
        }
        setInviteCodes((data as InviteCodeRow[] | null) || []);
      });
    return () => { alive = false; };
  }, [page, currentUser.uid, inviteRetry]);

  const handleCreateInviteCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inviteBusy) return;
    const department = inviteDepartment.trim();
    const level = inviteLevel.trim();
    const maxUses = Number(inviteMaxUses);
    if (!department || !level) {
      setInviteError('Department and level are required.');
      return;
    }
    if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 100) {
      setInviteError('Uses must be a whole number from 1 to 100.');
      return;
    }
    setInviteError(null);
    setInviteBusy('create');
    try {
      const { data, error } = await supabase
        .from('invite_codes')
        .insert({ code: generateInviteCode(), created_by: currentUser.uid, department, level, max_uses: maxUses })
        .select(INVITE_CODE_COLUMNS)
        .single();
      if (error) throw new Error(error.message);
      if (live.current) setInviteCodes((prev) => [data as InviteCodeRow, ...prev]);
      showSavedToast('Invite code created.');
    } catch (err) {
      if (live.current) setInviteError(err instanceof Error ? err.message : 'Could not create the invite code.');
    } finally {
      if (live.current) setInviteBusy(null);
    }
  };

  const handleRevokeInviteCode = async (row: InviteCodeRow) => {
    if (inviteBusy) return;
    setInviteError(null);
    setInviteBusy(row.id);
    try {
      const revokedAt = new Date().toISOString();
      const { error } = await supabase
        .from('invite_codes')
        .update({ revoked_at: revokedAt })
        .eq('id', row.id)
        .eq('created_by', currentUser.uid);
      if (error) throw new Error(error.message);
      if (live.current) {
        setInviteCodes((prev) => prev.map((item) => (item.id === row.id ? { ...item, revoked_at: revokedAt } : item)));
      }
      showSavedToast('Invite code revoked.');
    } catch (err) {
      if (live.current) setInviteError(err instanceof Error ? err.message : 'Could not revoke the invite code.');
    } finally {
      if (live.current) setInviteBusy(null);
    }
  };

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showSavedToast('Invite code copied.');
    } catch {
      setInviteError('Could not copy the code. Select it and copy it instead.');
    }
  };
  const [signingOut, setSigningOut] = useState(false);
  const [signOutScope, setSignOutScope] = useState<'local' | 'global'>('local');
  const signOutRef = useRef<HTMLDivElement>(null);
  const passwordRef = useRef<HTMLDivElement>(null);
  const deleteRef = useRef<HTMLDivElement>(null);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const passwordModalTitleId = React.useId();
  const { setting: liteSetting, setSetting: setLiteSetting } = useLiteMode();
  const { setting: videoAutoplay, setSetting: setVideoAutoplay } = useVideoAutoplay();
  const offlineLibrary = useOfflineLibrary(currentUser.uid);
  const display = useDisplayPrefs();
  // Appearance → Accent: four swatches plus the Clear→Tinted slider. Both
  // write through displayPrefs and re-apply inline root vars immediately.
  const [accent, setAccentState] = useState<AccentChoice>(readAccent);
  const [accentTint, setAccentTintState] = useState<number>(readAccentTint);
  const [confirmClearOffline, setConfirmClearOffline] = useState(false);
  const [offlineClearNotice, setOfflineClearNotice] = useState<string | null>(null);

  const showSavedToast = (message: string) => {
    toast.show(message, 'success');
  };

  // Edit profile / photo pickers (opened from the Settings account row)
  const [editOpen, setEditOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  // Notification preferences (real DB table read by fan-out triggers & push batch)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences | null>(null);
  const [notifBusy, setNotifBusy] = useState<string | null>(null);
  const [notifNotice, setNotifNotice] = useState<string | null>(null);
  const [pushState, setPushState] = useState<PushState>(currentPushState());
  const [hapticsOn, setHapticsState] = useState(isHapticsEnabled());

  useEffect(() => {
    if (page !== 'notifications') return;
    let alive = true;
    setPushState(currentPushState());
    setNotifNotice(null);
    setNotifLoadError(false);
    setNotifPrefs(null);
    fetchNotificationPreferences()
      .then((prefs) => {
        if (!alive) return;
        setNotifPrefs(prefs);
      })
      .catch(() => {
        if (alive) { setNotifLoadError(true); setNotifNotice('Notification settings could not be loaded.'); }
      });
    return () => {
      alive = false;
    };
  }, [page, notifRetry]);

  // The student came back from the system notification screen. The page is
  // already mounted, so the effect above will not re-run: re-read permission
  // and the inbox-backed prefs here, or the toggle keeps showing the value it
  // had before they left. `refreshPushState()` is the async read; the sync
  // itself is handled once per foreground in main.tsx.
  useEffect(() => {
    if (page !== 'notifications') return;
    const onResume = () => {
      void refreshPushState()
        .then((state) => setPushState(state))
        .catch(() => undefined);
    };
    window.addEventListener('gsu:app-resumed', onResume);
    return () => window.removeEventListener('gsu:app-resumed', onResume);
  }, [page]);

  const applyNotificationPrefs = async (
    patch: Partial<NotificationPreferences> & { clearQuietHours?: boolean },
    label: string
  ) => {
    if (notifLock.current) return;
    notifLock.current = true;
    setNotifBusy(label);
    setNotifNotice(null);
    try {
      const next = await saveNotificationPreferences(patch);
      setNotifPrefs(next);
    } catch {
      setNotifNotice('That change did not save. Try again.');
    } finally {
      notifLock.current = false;
      if (live.current) setNotifBusy(null);
    }
  };

  const togglePushNotifications = async () => {
    if (!notifPrefs || notifLock.current) return;
    notifLock.current = true;
    try {
    if (notifPrefs.pushEnabled) {
      setNotifBusy('push');
      // `pushDisable` clears the row *and* writes pushEnabled = false in one
      // place. The old code did the row here and the preference separately,
      // which is the pair that could drift.
      await pushDisable();
      setNotifPrefs((prev) => (prev ? { ...prev, pushEnabled: false } : prev));
      setPushState(currentPushState());
      setNotifBusy(null);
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
      // Permanently denied: no dialog can appear, so go to the only place that
      // can change the answer. On the shell that is this app's notification
      // screen; `pushEnable()` would resolve `denied` again and say nothing.
      if (isNativeShell()) {
        setNotifBusy('push');
        try {
          await nativeSettingsOpener();
          setNotifNotice('Turn notifications on in the screen that just opened, then come back.');
        } catch {
          setNotifNotice('Android did not open the notification settings.');
        } finally {
          setNotifBusy(null);
        }
        return;
      }
      // A browser has no per-origin settings page to link to.
      setNotifNotice('Notifications are blocked in your browser settings.');
      return;
    }
    // 'default' (and anything unexpected) takes the normal enable path, which
    // requests permission and only then registers. This is the case that
    // matters after an update: permission reads `default`, not `denied`, and
    // used to fall through to a notice instead of a dialog.
    setNotifBusy('push');
    // `pushEnable` writes pushEnabled = true on success, in the same call that
    // writes the row. Doing it here separately is what let the toggle read OFF
    // while the device was registered.
    const result = await pushEnable();
    setPushState(currentPushState());
    setNotifBusy(null);
    if (!result.ok) {
      setNotifNotice(
        result.reason === 'denied'
          ? 'Notifications are blocked in your browser settings.'
          : 'Push could not be enabled on this device.'
      );
      return;
    }
    // Re-read rather than assuming: the write is server-side and the row is
    // the authority for what the switch shows.
    try {
      const next = await fetchNotificationPreferences();
      setNotifPrefs(next);
    } catch {
      setNotifPrefs((prev) => (prev ? { ...prev, pushEnabled: true } : prev));
    }
    } catch {
      if (live.current) setNotifNotice('Push settings could not be updated. Please try again.');
    } finally {
      notifLock.current = false;
      if (live.current) setNotifBusy(null);
    }
  };

  // Recovery email
  /* Staging switch (never flipped from this repo): 'off' keeps the link flow below, 'staging' runs
     the deterministic local code path, 'edge' posts to recovery-email's sendCode/verifyCode. */
  const recoveryCodesOn = recoveryCodeMode() !== 'off';
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryStatus, setRecoveryStatus] = useState<{
    verified: boolean;
    maskedEmail: string | null;
  } | null>(null);
  const [loadingRecovery, setLoadingRecovery] = useState(true);
  const [recoveryLoadError, setRecoveryLoadError] = useState(false);
  const [recoveryRetry, setRecoveryRetry] = useState(0);
  const [editingRecovery, setEditingRecovery] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const recoveryCheck = useTurnstile('recovery');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [savingRecovery, setSavingRecovery] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [pendingRecovery, setPendingRecovery] = useState('');
  const [reauthRequiredRecovery, setReauthRequiredRecovery] = useState(false);

  useEffect(() => {
    if (page !== 'security' && page !== 'recovery') return;
    let active = true;
    const load = () => {
      setLoadingRecovery(true); setRecoveryLoadError(false);
      Promise.all([
        fetchMyRecoveryStatus(),
        fetchOwnRecoveryEmail(),
      ]).then(([status, legacy]) => {
        if (!active) return;
        setRecoveryStatus(status);
        setRecoveryEmail(legacy);
        setLoadingRecovery(false);
      }).catch(() => { if (active) { setLoadingRecovery(false); setRecoveryLoadError(true); } });
    };
    load();
    window.addEventListener('gsu-recovery-verified', load);
    return () => {
      active = false;
      window.removeEventListener('gsu-recovery-verified', load);
    };
  }, [page, currentUser.uid, recoveryRetry]);

  const handleSaveRecoveryEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mutationLocks.current.has('recovery')) return;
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
    mutationLocks.current.add('recovery');
    setSavingRecovery(true);
    try {
      await requestRecoveryEmailVerification(cleaned, recoveryPassword, await recoveryCheck.consume());
      setPendingRecovery(cleaned);
      setEditingRecovery(false);
      setRecoveryPassword('');
      showSavedToast(
        'Verification link sent. Your current recovery email stays active until the new one is confirmed.'
      );
    } catch (err) {
      if (isReauthRequired(err)) {
        setReauthRequiredRecovery(true);
        setRecoveryError(null);
      } else {
        setRecoveryError(friendlyEntryError(err, 'Could not update recovery email.'));
      }
    } finally {
      mutationLocks.current.delete('recovery');
      if (live.current) setSavingRecovery(false);
    }
  };

  useEffect(() => {
    if (page !== 'security' && page !== 'recovery') { setRecoveryPassword(''); setEditingRecovery(false); setRecoveryError(null); }
  }, [page]);

  // Change password
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const passwordCheck = useTurnstile('password');
  const deleteCheck = useTurnstile('delete');
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mutationLocks.current.has('password')) return;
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
    mutationLocks.current.add('password');
    setSavingPassword(true);
    try {
      await changeOwnPassword(currentPasswordInput, newPasswordInput, await passwordCheck.consume());
      setPasswordModalOpen(false);
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      showSavedToast('Password changed successfully.');
    } catch (err) {
      setPasswordError(friendlyEntryError(err, 'Could not change password.'));
    } finally {
      mutationLocks.current.delete('password');
      if (live.current) setSavingPassword(false);
    }
  };

  // Delete account (NDPA)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePasswordInput, setDeletePasswordInput] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteManualRequired, setDeleteManualRequired] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [cacheClearing, setCacheClearing] = useState(false);
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);
  const [unblockBusyId, setUnblockBusyId] = useState<string | null>(null);

  const closeDeleteModal = () => {
    if (mutationLocks.current.has('delete')) return;
    setDeleteModalOpen(false);
    setDeleteConfirmText('');
    setDeletePasswordInput('');
    setDeleteError(null);
  };

  const anyDialogOpen =
    deleteModalOpen || passwordModalOpen || signOutConfirmOpen || editOpen || avatarOpen;
  const closeTopDialog = (): boolean => {
    if (deleteModalOpen) {
      closeDeleteModal();
      return true;
    }
    if (passwordModalOpen) {
      if (savingPassword) return true;
      setPasswordModalOpen(false);
      setPasswordError(null);
      setCurrentPasswordInput(''); setNewPasswordInput(''); setConfirmPasswordInput('');
      return true;
    }
    if (signOutConfirmOpen) {
      if (signingOut) return true;
      setSignOutConfirmOpen(false);
      return true;
    }
    return false;
  };
  useAndroidBack(
    deleteModalOpen || passwordModalOpen || signOutConfirmOpen,
    closeTopDialog
  );
  useBodyScrollLock(deleteModalOpen || passwordModalOpen || signOutConfirmOpen);

  useDialogFocus(signOutConfirmOpen, signOutRef);
  useDialogFocus(passwordModalOpen, passwordRef);
  useDialogFocus(deleteModalOpen, deleteRef);
  useEffect(() => {
    if (!anyDialogOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const modal = topModal();
      if (e.key !== 'Escape' || e.defaultPrevented || !modal || ![signOutRef.current, passwordRef.current, deleteRef.current].includes(modal as HTMLDivElement)) return;
      e.preventDefault(); e.stopImmediatePropagation(); closeTopDialog();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  useEffect(() => {
    if (!passwordModalOpen) { setCurrentPasswordInput(''); setNewPasswordInput(''); setConfirmPasswordInput(''); setPasswordError(null); }
    if (!deleteModalOpen) { setDeletePasswordInput(''); setDeleteConfirmText(''); }
  }, [passwordModalOpen, deleteModalOpen]);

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
    if (mutationLocks.current.has('export')) return;
    mutationLocks.current.add('export');
    setExportingData(true);
    setExportNotice(null);
    try {
      const data = await fetchMyDataExport(currentUser);
      if (!live.current) return;
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const safeId = (currentUser.idNumber || 'account').replace(/[^A-Za-z0-9]+/g, '-');
      const outcome = await saveFileToDevice({
        blob,
        fileName: `gsu-connect-data-${safeId}-${new Date().toISOString().slice(0, 10)}.json`,
      });
      const summary = `${pluralise(data.counts.messages, 'message')}, ${pluralise(
        data.counts.notices,
        'notice',
      )} and ${pluralise(data.counts.materials, 'material')}`;
      setExportNotice(
        outcome === 'shared'
          ? `Ready: ${summary}. Choose where to save the file.`
          : `Downloaded: ${summary}.`
      );
    } catch (err) {
      setExportNotice(
        requestErrorText(err, 'Could not prepare your data.')
      );
    } finally {
      mutationLocks.current.delete('export');
      if (live.current) setExportingData(false);
    }
  };

  const handleClearCache = async () => {
    if (cacheClearing || typeof caches === 'undefined') {
      setCacheNotice('No browser cache to clear on this device.');
      return;
    }
    setCacheClearing(true);
    setCacheNotice(null);
    try {
      const keys = await caches.keys();
      // Keep the app-shell precache; drop offline library & runtime media caches.
      const runtimeKeys = keys.filter((k) => !k.includes('precache'));
      await Promise.all(runtimeKeys.map((k) => caches.delete(k)));
      setCacheNotice(
        runtimeKeys.length > 0
          ? `Cleared ${runtimeKeys.length} runtime ${runtimeKeys.length === 1 ? 'cache' : 'caches'}.`
          : 'Cache is already clear.'
      );
    } catch {
      setCacheNotice('Could not clear cache in this browser.');
    } finally {
      setCacheClearing(false);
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
    mutationLocks.current.add('delete');
    setDeletingAccount(true);
    try {
      const outcome = await requestOwnAccountDeletion(deletePasswordInput, await deleteCheck.consume());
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
      setDeleteError(friendlyEntryError(err, 'Could not process account deletion.'));
    } finally {
      mutationLocks.current.delete('delete');
      if (live.current) setDeletingAccount(false);
    }
  };

  const ndpaMailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `NDPA Account & Data Deletion Request · ${currentUser.idNumber}`
  )}&body=${encodeURIComponent(
    `Hello GSU Connect Support,\n\nUnder the Nigeria Data Protection Act (NDPA), please permanently delete my GSU Connect account and associated personal data.\n\nFull Name: ${currentUser.fullName}\nMatric / Staff ID: ${currentUser.idNumber}\nDepartment: ${currentUser.department}\n\nThank you.`
  )}`;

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

  const blockedIds = blockedOverride ?? currentUser.blockedUsers ?? [];
  const savedIds = readSavedPostIds(currentUser.uid);
  const bookmarkedPosts = confessions.filter((p) => savedIds.has(p.id) && p.status === 'approved');
  const roleLabel = currentUser.role === 'founder'
    ? 'Founder'
    : currentUser.role === 'faculty_admin'
      ? 'Faculty admin'
      : currentUser.role === 'dept_admin'
        ? 'Department admin'
        : currentUser.role === 'class_rep'
          ? 'Class rep'
          : currentUser.role === 'lecturer'
            ? 'Lecturer'
            : currentUser.role === 'alumni'
              ? 'Alumni'
              : currentUser.accountType === 'staff' ? 'Staff' : 'Student';

  const inputCls =
    'min-h-[44px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus/50';

  let body: React.ReactNode = null;

  // Class reps, dept admins, faculty admins and the founder can issue student invite codes (#306).
  const canManageInviteCodes = ['class_rep', 'dept_admin', 'faculty_admin', 'founder'].includes(currentUser.role);
  const canSetInviteScope = currentUser.role === 'founder';

  const renderSettingsRow = (row: {
    title: string;
    subtitle?: string;
    icon: SettingsIcon;
    color: string;
    destination: AppTab;
  }) => {
    const Icon = row.icon;
    return (
      <button
        key={row.title}
        type="button"
        className="gx-list-row irow cursor-pointer gap-3.5 text-left"
        style={{ '--row-sep-left': '62px' } as React.CSSProperties}
        onClick={() => { haptic('light'); onNavigate(row.destination); }}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] text-white" style={{ backgroundColor: row.color }} aria-hidden="true">
          <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="t-body block font-medium text-ink">{row.title}</span>
          {row.subtitle && <span className="l2 t-foot mt-0.5 block text-ink-2">{row.subtitle}</span>}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
      </button>
    );
  };

  if (page === 'root') {
    const accountRows: { title: string; subtitle?: string; icon: SettingsIcon; color: string; destination: AppTab }[] = [
      { title: 'Account security', subtitle: 'Recovery email, password, sessions', icon: Lock, color: '#0A84FF', destination: 'settings/security' },
      /* The Book gives the recovery email its own row on the account page (p.500 pushes it from
         both settings-account and settings-devices). Only offered when the code path is switched on,
         so the shipped production list is untouched. */
      ...(recoveryCodesOn
        ? [{
            title: 'Recovery email',
            subtitle: recoveryStatus?.verified
              ? recoveryStatus.maskedEmail || 'Confirmed'
              : recoveryEmail ? 'Not confirmed yet' : 'Add one so we can reach you',
            icon: Mail,
            color: '#30B0C7',
            destination: 'settings/recovery' as AppTab,
          }]
        : []),
      { title: 'Privacy & access', subtitle: 'Who can see what', icon: Eye, color: '#30B0C7', destination: 'settings/privacy' },
      { title: 'Notifications', subtitle: 'Push and quiet hours', icon: Bell, color: '#FF3B30', destination: 'settings/notifications' },
    ] as const;
    const appRows = [
      { title: 'Appearance', subtitle: 'Theme, glass and text size', icon: Sparkles, color: '#0A7A4F', destination: 'settings/appearance' },
      { title: 'Language', subtitle: 'English', icon: Globe, color: '#AF52DE', destination: 'settings/language' },
      { title: 'Saved messages', icon: Bookmark, color: '#FF9500', destination: 'settings/saved' },
      { title: 'Recently deleted', subtitle: '30 days to restore', icon: Trash2, color: '#FF3B30', destination: 'settings/deleted' },
      { title: 'Data & storage', subtitle: 'Export or delete your data', icon: Download, color: '#8E8E93', destination: 'settings/data' },
    ] as const;
    const aboutRows = [
      { title: 'Help & FAQ', icon: Info, color: '#8E8E93', destination: 'settings/help' },
      { title: 'About GSU Connect', subtitle: `Version ${APP_VERSION}`, icon: Shield, color: '#8E8E93', destination: 'settings/about' },
    ] as const;

    body = (
      <div className="space-y-4">
        <div className="relative left-1/2 w-[calc(100%+32px)] -translate-x-1/2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="glass mx-auto flex w-[calc(100%-32px)] items-center gap-3.5 rounded-[22px] px-4 py-3.5 text-left"
            aria-label={`Edit profile for ${currentUser.fullName}`}
          >
            <UserAvatar
              name={currentUser.fullName}
              photoURL={currentUser.photoURL}
              avatarId={currentUser.avatarId}
              size="chat"
              className="!h-14 !w-14"
              fallbackClassName={avatarGradientClass(currentUser.uid || currentUser.fullName)}
            />
            <span className="min-w-0 flex-1">
              <span className="t-t3 block break-words text-ink">{currentUser.fullName}</span>
              <span className="l2 t-foot mt-0.5 block break-words text-ink-2">
                Verified {roleLabel.toLowerCase()} · <span className="whitespace-nowrap">{currentUser.idNumber}</span>
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
          </button>
        </div>

        <section>
          <div className="sect mb-2 mt-1 px-1"><h2>Account</h2></div>
          <ListGroup className="grp">{accountRows.map(renderSettingsRow)}</ListGroup>
        </section>

        {plusEnabled && onOpenPlus && (
          <section>
            <div className="sect mb-2 mt-1 px-1"><h2>GSU Connect Plus</h2></div>
            <ListGroup className="grp">
              <ListRow icon={Sparkles} tone="gold" title="GSU Connect Plus" subtitle="Themes, frames, receipts and 2 streak shields a month" wrap chevron onClick={onOpenPlus} />
            </ListGroup>
          </section>
        )}

        <section>
          <div className="sect mb-2 mt-1 px-1"><h2>App</h2></div>
          <ListGroup className="grp">{appRows.map(renderSettingsRow)}</ListGroup>
        </section>

        <section>
          <div className="sect mb-2 mt-1 px-1"><h2>About</h2></div>
          <ListGroup className="grp">{aboutRows.map(renderSettingsRow)}</ListGroup>
        </section>

        {(canReview || canPublishNotice || canAccessAdmin || canManageInviteCodes || onOpenRoleTools) && (
          <section>
            <div className="sect mb-2 mt-1 px-1"><h2>Staff tools</h2></div>
            <ListGroup className="grp">
              {onOpenRoleTools && <ListRow icon={Briefcase} tone="blue" title="Role tools" subtitle="Class rep, lecturer, office and staff tools" wrap chevron onClick={onOpenRoleTools} />}
              {canReview && onOpenReview && <ListRow icon={BadgeCheck} tone="gold" title="Verification queue" subtitle="Approve or reject sign-ups with proof" value={reviewCount > 0 ? String(reviewCount) : undefined} wrap chevron onClick={onOpenReview} />}
              {canPublishNotice && onComposeNotice && <ListRow icon={Megaphone} tone="orange" title="Post a notice" subtitle="Send an announcement to your students" wrap chevron onClick={onComposeNotice} />}
              {canPublishNotice && onOpenNotices && <ListRow icon={Megaphone} tone="blue" title="Posted notices" chevron onClick={onOpenNotices} />}
              {canManageInviteCodes && <ListRow icon={KeyRound} tone="green" title="Invite codes" subtitle="Create codes for new students in your class" wrap chevron onClick={() => onNavigate('settings/invite-codes')} />}
              {canAccessAdmin && onOpenAdminPanel && <ListRow icon={ShieldCheck} tone="purple" title="Admin workspace" subtitle="Reports, roles, groups & departments" wrap chevron onClick={onOpenAdminPanel} />}
            </ListGroup>
          </section>
        )}

        <div className="pt-1">
          <ListGroup className="grp mt-5">
            <button
              type="button"
              className="gx-list-row irow cursor-pointer gap-3.5 text-left"
              onClick={() => { haptic('warning'); setSignOutScope('local'); setLogoutError(''); setSignOutConfirmOpen(true); }}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-[#FF3B30] text-white" aria-hidden="true"><LogOut className="h-[17px] w-[17px]" aria-hidden="true" /></span>
              <span className="t-body flex-1 font-semibold text-[var(--red)]">Sign out</span>
            </button>
          </ListGroup>
          {logoutError && <p role="alert" className="mt-1 text-center text-[13px] text-danger">{logoutError}</p>}
          <p className="pt-3 text-center text-[13px] text-ink-2">GSU Connect is independent and not affiliated with Gombe State University.</p>
        </div>
      </div>
    );
  } else if (page === 'appearance') {
    const cards: Array<{ key: ThemePreference; label: string; bg: string; fg: string }> = [
      { key: 'light', label: 'Light', bg: '#F2F4F1', fg: '#0B0F0D' },
      { key: 'dark', label: 'Dark', bg: '#0A0D0B', fg: '#FFFFFF' },
      { key: 'auto', label: 'Auto', bg: 'linear-gradient(90deg,#F2F4F1 50%,#0A0D0B 50%)', fg: '#8E8E93' },
    ];
    const scales: Array<{ key: string; label: string; value: TextScale }> = [
      { key: '0.9', label: 'S', value: 0.9 },
      { key: '1', label: 'M', value: 1 },
      { key: '1.12', label: 'L', value: 1.12 },
      { key: '1.25', label: 'XL', value: 1.25 },
    ];
    body = (
      <div className="space-y-5">
        <section className="space-y-3">
          <GroupLabel>Theme</GroupLabel>
          <div className="flex flex-wrap gap-3 rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
            {cards.map((c) => {
              const on = themePreference === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    haptic('selection');
                    onSelectTheme(c.key);
                  }}
                  className="flex min-h-[44px] min-w-0 flex-1 basis-[88px] flex-col items-center gap-2"
                >
                  <span
                    className="flex w-full flex-col gap-1.5 rounded-[18px] p-2.5"
                    style={{
                      aspectRatio: '0.8',
                      background: c.bg,
                      boxShadow: `0 0 0 ${on ? 3 : 0.5}px ${on ? 'var(--tint-2)' : 'var(--line)'}`,
                    }}
                  >
                    <span className="h-2 w-1/2 rounded-[4px] opacity-80" style={{ background: c.fg }} />
                    <span className="h-[30px] rounded-[8px] opacity-15" style={{ background: c.fg }} />
                    <span className="h-[30px] rounded-[8px] opacity-15" style={{ background: c.fg }} />
                  </span>
                  <span className={`text-[15px] ${on ? 'font-bold text-brand' : 'font-medium text-ink'}`}>
                    {c.label}
                  </span>
                </button>
              );
            })}
          </div>

          <ListGroup>
            <ListRow
              icon={theme === 'dark' ? Moon : Sun}
              tone="dark"
              title="Dark mode"
              trailing={
                <Toggle
                  checked={theme === 'dark'}
                  onChange={() => onToggleTheme()}
                  label="Toggle dark mode"
                />
              }
            />
          </ListGroup>
        </section>

        <section>
          <GroupLabel>Liquid Glass</GroupLabel>
          <div className="gx-card space-y-3.5 rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
            <div
              aria-hidden="true"
              className="relative overflow-hidden rounded-[18px] border border-line bg-canvas px-3.5 py-3"
              style={{ backgroundImage: 'var(--wash)' }}
            >
              <div className="pointer-events-none absolute -left-4 -top-4 h-20 w-24 rounded-full bg-brand-fill/35" />
              <div className="pointer-events-none absolute -bottom-5 right-3 h-20 w-24 rounded-full bg-gold/45" />
              <div className="relative flex flex-wrap items-center justify-between gap-2">
                <span className="glass-pill inline-flex min-h-[34px] items-center gap-1.5 px-3 text-[12px] font-semibold text-ink">
                  <span className="h-2 w-2 rounded-full bg-brand-fill" />
                  Pulse · Live
                </span>
                <div className="glass gx-tabbar flex items-center gap-1 rounded-full p-1">
                  <span className="rounded-full bg-tint-bg px-2.5 py-1 text-[12px] font-semibold text-brand">
                    Pulse
                  </span>
                  <span className="px-2.5 py-1 text-[12px] font-medium text-ink-2">
                    Chats
                  </span>
                  <span className="px-2.5 py-1 text-[12px] font-medium text-ink-2">
                    Campus
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex min-h-[44px] items-center">
                <span className="text-[13px] font-semibold text-ink">Glass quality</span>
              </div>
              <GlassSegmented<GlassQuality>
                label="Liquid Glass quality"
                value={display.glassQuality}
                onChange={(quality) => setGlassQuality(quality)}
                items={[
                  { key: 'auto', label: 'Auto' },
                  { key: 'refract', label: 'Refract' },
                  { key: 'frosted', label: 'Frosted' },
                  { key: 'solid', label: 'Solid' },
                ]}
                className="w-full"
              />
              <p className="text-[12px] leading-snug text-ink-3">
                Auto selects the best supported material. Reduce transparency and increased contrast always use solid surfaces.
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex min-h-[44px] items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-ink-2">Clearer</span>
                {display.glassLevel !== DEFAULT_GLASS_LEVEL &&
                  !display.reduceTransparency &&
                  !display.increaseContrast && (
                    <button
                      type="button"
                      onClick={() => {
                        haptic('light');
                        setGlassLevel(DEFAULT_GLASS_LEVEL);
                      }}
                      className="gx-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3 text-[13px] font-semibold text-brand"
                    >
                      Reset
                    </button>
                  )}
                <span className="text-[13px] font-medium text-ink-2">Frosted</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={display.glassLevel}
                disabled={display.reduceTransparency || display.increaseContrast}
                aria-label="Glass level"
                aria-valuetext={glassLevelValueText(display.glassLevel)}
                onChange={(e) => setGlassLevel(Number(e.target.value))}
                className="h-11 w-full cursor-pointer accent-[var(--brand-fill)] disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            {(display.reduceTransparency || display.increaseContrast) && (
              <p className="text-[13px] leading-snug text-ink-2">
                Not used while Reduce transparency or Increase contrast is on.
              </p>
            )}
          </div>
        </section>

        <section>
          <GroupLabel>Accent</GroupLabel>
          <div className="gx-card space-y-3 rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
            <div role="group" aria-label="Accent colour" className="flex items-center justify-between gap-3">
              {ACCENT_SWATCHES.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  aria-label={`Accent ${swatch.label}`}
                  aria-pressed={accent === swatch.id}
                  onClick={() => {
                    haptic('light');
                    setAccentState(swatch.id);
                    setAccent(swatch.id);
                    applyAccentPrefs();
                  }}
                  className={`gx-press h-11 w-11 rounded-full ring-offset-2 ring-offset-bg transition ${
                    accent === swatch.id ? 'ring-2 ring-brand' : 'ring-1 ring-line'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[13px] font-medium text-ink-2">Clear</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={accentTint}
                aria-label="Accent tint"
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setAccentTintState(value);
                  setAccentTint(value);
                  applyAccentPrefs();
                }}
                className="h-11 w-full cursor-pointer accent-[var(--brand-fill)]"
              />
              <span className="text-[13px] font-medium text-ink-2">Tinted</span>
            </div>
          </div>
        </section>

        <section>
          <GroupLabel>Text size</GroupLabel>
          <div className="gx-card rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
            <div className="flex items-center gap-3">
              <span className="text-[15px] font-semibold text-ink">A</span>
              <div className="min-w-0 flex-1">
                <GlassSegmented
                  label="Text size"
                  value={String(display.textScale)}
                  onChange={(k) => setTextScale(Number(k) as TextScale)}
                  items={scales.map((s) => ({ key: s.key, label: s.label }))}
                />
              </div>
              <span className="text-[22px] font-bold text-ink">A</span>
            </div>
            <p className="mt-3 text-[15px] font-semibold text-ink">
              Follows your text size across the app.
            </p>
          </div>
        </section>

        <section>
          <GroupLabel>Display</GroupLabel>
          <ListGroup>
            <ListRow
              icon={Eye}
              tone="blue"
              title="Reduce transparency"
              subtitle="Swaps Liquid Glass for solid surfaces."
              wrap
              trailing={
                <Toggle
                  checked={display.reduceTransparency}
                  onChange={(v) => setReduceTransparency(v)}
                  label="Reduce transparency"
                />
              }
            />
            <ListRow
              icon={Contrast}
              tone="green"
              title="Increase contrast"
              subtitle="Darker text, stronger borders and solid surfaces."
              wrap
              trailing={
                <Toggle
                  checked={display.increaseContrast}
                  onChange={(v) => setIncreaseContrast(v)}
                  label="Increase contrast"
                />
              }
            />
            <ListRow
              icon={Vibrate}
              tone="orange"
              title="Reduce motion"
              subtitle="Stops slides, springs and zooms. Content simply appears."
              wrap
              trailing={
                <Toggle
                  checked={display.reduceMotion}
                  onChange={(v) => setReduceMotion(v)}
                  label="Reduce motion"
                />
              }
            />
          </ListGroup>
        </section>
      </div>
    );
  } else if (page === 'notifications') {
    const quietActive = Boolean(notifPrefs?.quietHoursStart && notifPrefs?.quietHoursEnd);
    const toggleRow = (title: string, checked: boolean, onChange: () => void, icon?: SettingsIcon) => {
      const Icon = icon;
      return <div className="flex min-h-[56px] items-center gap-3 px-4 py-2.5">
        {Icon && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[#FF3B30] text-white"><Icon className="h-[18px] w-[18px]" aria-hidden="true" /></span>}
        <span className="min-w-0 flex-1 text-[15px] font-medium text-ink">{title}</span>
        <Toggle checked={checked} disabled={!notifPrefs || notifBusy !== null} onChange={onChange} label={title} />
      </div>;
    };
    const settingsGroup = (children: React.ReactNode) => <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line divide-y divide-line">{children}</div>;
    body = (
      <div className="space-y-5">
        {notifNotice && <p role="status" className="rounded-[16px] bg-warn-bg px-3.5 py-2.5 text-[13px] font-medium text-warn">{notifNotice}</p>}
        {!notifPrefs ? (
          notifLoadError ? <Button variant="gray" onClick={() => setNotifRetry(n => n + 1)}>Retry notification settings</Button> : <p role="status" className="py-8 text-center text-[15px] text-ink-2">Loading notification settings…</p>
        ) : <>
          {settingsGroup(toggleRow('Allow push notifications', notifPrefs.pushEnabled, () => void togglePushNotifications(), Bell))}
          <p className="px-1 text-[13px] leading-snug text-ink-2">Alerts for this device when the app is closed.</p>
          <section>
            <GroupLabel>Send me</GroupLabel>
            {settingsGroup(<>
              {toggleRow('Notices from my dept', notifPrefs.notices, () => void applyNotificationPrefs({ notices: !notifPrefs.notices }, 'notices'))}
              {toggleRow('Messages', notifPrefs.chats, () => void applyNotificationPrefs({ chats: !notifPrefs.chats }, 'chats'))}
              {toggleRow('Mentions and replies', notifPrefs.mentionsReplies, () => void applyNotificationPrefs({ mentionsReplies: !notifPrefs.mentionsReplies }, 'mentions'))}
              {toggleRow('Class reminders', notifPrefs.classReminders, () => void applyNotificationPrefs({ classReminders: !notifPrefs.classReminders }, 'classes'))}
              {toggleRow('Study streak nudges', notifPrefs.studyStreaks, () => void applyNotificationPrefs({ studyStreaks: !notifPrefs.studyStreaks }, 'streaks'))}
            </>)}
          </section>
          <section>
            <GroupLabel>Quiet hours</GroupLabel>
            {settingsGroup(<>
              {toggleRow('Do not disturb', quietActive, () => void applyNotificationPrefs(
                !quietActive
                  ? { quietHoursStart: '22:00', quietHoursEnd: '06:30' }
                  : { clearQuietHours: true },
                'quiet'
              ))}
              <label className="flex min-h-[52px] items-center gap-3 px-4 py-2.5"><span className="flex-1 text-[14px] text-ink-2">From</span><input type="time" aria-label="Quiet hours start" value={notifPrefs.quietHoursStart || '22:00'} disabled={notifBusy !== null} onChange={(event) => void applyNotificationPrefs({ quietHoursStart: event.target.value }, 'quiet')} className="rounded-lg bg-transparent text-[14px] font-semibold text-ink outline-none" /></label>
              <label className="flex min-h-[52px] items-center gap-3 px-4 py-2.5"><span className="flex-1 text-[14px] text-ink-2">To</span><input type="time" aria-label="Quiet hours end" value={notifPrefs.quietHoursEnd || '06:30'} disabled={notifBusy !== null} onChange={(event) => void applyNotificationPrefs({ quietHoursEnd: event.target.value }, 'quiet')} className="rounded-lg bg-transparent text-[14px] font-semibold text-ink outline-none" /></label>
            </>)}
            <p className="mt-2 px-1 text-[13px] leading-snug text-ink-2">Your in-app inbox still fills during quiet hours, so nothing is lost.</p>
          </section>
        </>}
      </div>
    );
  } else if (page === 'language') {
    body = (
      <div className="pt-1">
        <div role="radiogroup" aria-label="App language" className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
          <div role="radio" aria-checked="true" className="flex min-h-[56px] items-center gap-3 px-4">
            <span className="flex-1 text-[15px] font-medium text-ink">English</span>
            <Check className="h-5 w-5 text-brand" aria-label="Selected" />
          </div>
          <div role="radio" aria-checked="false" aria-disabled="true" className="flex min-h-[56px] items-center gap-3 border-t border-line px-4">
            <span className="flex-1 text-[15px] font-medium text-ink-3">Hausa</span>
            <span className="rounded-full bg-gold-soft px-2.5 py-1 text-[12px] font-semibold text-gold-ink">Coming soon</span>
          </div>
        </div>
      </div>
    );
  } else if (page === 'privacy') {
    body = (
      <div className="space-y-5">
        <section>
          <GroupLabel>Who can see my info</GroupLabel>
          <ListGroup plain>
            <div className="space-y-3 px-4 py-3.5 text-[14px] leading-relaxed text-ink-2">
              <p>
                <span className="font-semibold text-ink">Visible to approved GSU members:</span>{' '}
                your full name, department, level, profile photo/avatar, role badge, and study
                partner courses, bio and study spot in campus directories and chats.
              </p>
              <p>
                <span className="font-semibold text-ink">Always private:</span> your phone number
                and recovery email are never shown to other members. Only you and authorised
                reviewers can see your registration proof, and uploaded verification documents are
                scheduled for deletion within 48 hours of a decision.
              </p>
            </div>
          </ListGroup>
        </section>

        <section>
          <GroupLabel>Encryption &amp; privacy</GroupLabel>
          <ListGroup plain>
            <p className="px-4 py-3.5 text-[14px] leading-relaxed text-ink-2">This chat does not use end-to-end encryption. Access follows the room’s membership and GSU moderation permissions. Campus and class rooms may be available automatically to eligible approved members. Reports are private and reviewed by authorised moderators.</p>
          </ListGroup>
        </section>
        <section>
          <GroupLabel>Account access</GroupLabel>
          <ListGroup plain>
            {permissionsList.map((line) => (
              <div
                key={line}
                className="gx-list-row items-start py-3"
                style={{ '--row-sep-left': '16px' } as React.CSSProperties}
              >
                <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-[15px] leading-snug text-ink">{line}</span>
              </div>
            ))}
          </ListGroup>
        </section>
        <section>
          <GroupLabel>Blocked people</GroupLabel>
          <ListGroup>
            <ListRow icon={Shield} tone="gray" title="Manage blocked people" subtitle={`${blockedIds.length} blocked`} chevron onClick={() => onNavigate('settings/blocked')} />
            <ListRow icon={VolumeX} tone="gray" title="Manage muted people" subtitle={mutedIds === null ? 'Loading muted people' : `${mutedIds.length} muted`} chevron onClick={() => onNavigate('settings/muted')} />
          </ListGroup>
        </section>
      </div>
    );
  } else if (page === 'security') {
    body = (
      <div className="space-y-5">
        <ListGroup>
          <div className="px-4 py-3.5">
            <div className="flex items-start gap-3">
              <IconTile icon={Mail} tone="orange" size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[16px] font-medium text-ink">Recovery email</p>
                  {!editingRecovery && (
                    <button
                      type="button"
                      disabled={loadingRecovery || recoveryLoadError}
                      onClick={() => {
                        if (recoveryCodesOn) { haptic('light'); onNavigate('settings/recovery'); return; }
                        setRecoveryInput(recoveryEmail);
                        setRecoveryPassword('');
                        setRecoveryError(null);
                        setEditingRecovery(true);
                      }}
                      className="inline-flex min-h-[44px] items-center px-2 text-[14px] font-semibold text-brand"
                    >
                      {recoveryEmail || recoveryStatus?.verified ? 'Edit' : 'Add'}
                    </button>
                  )}
                </div>
                {!editingRecovery ? (
                  <div className="mt-0.5 space-y-1.5 text-[13px] leading-snug text-ink-2">
                    {loadingRecovery ? (
                      <p>Loading…</p>
                    ) : recoveryLoadError ? (
                      <div role="alert">Recovery status is unavailable. <Button variant="gray" size="sm" onClick={() => setRecoveryRetry(n => n + 1)}>Retry recovery status</Button></div>
                    ) : recoveryStatus?.verified ? (
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="break-all text-ink">{recoveryStatus.maskedEmail}</span>
                        <span className="rounded-full bg-tint-bg px-2 py-0.5 text-[12px] font-semibold text-brand">
                          Verified
                        </span>
                      </p>
                    ) : recoveryEmail ? (
                      <>
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="break-all text-ink">{maskEmail(recoveryEmail)}</span>
                          <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[12px] font-semibold text-warn">
                            Not verified
                          </span>
                        </p>
                        {recoveryStatus !== null && (
                          <p>Confirm the link we sent to this address. It stays unverified until you do.</p>
                        )}
                      </>
                    ) : (
                      <p>No recovery email yet. Add one so we can reach you if you lose access.</p>
                    )}
                    {pendingRecovery && (
                      <p className="font-medium text-warn">
                        Pending: {maskEmail(pendingRecovery)}. Open the link we sent there.
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSaveRecoveryEmail} className="mt-2 space-y-2.5">
              <fieldset disabled={savingRecovery} className="min-w-0 space-y-3 border-0 p-0">
              <legend className="sr-only">Account verification</legend>
                    <input
                      type="email"
                      required
                      aria-label="Recovery email address"
                      value={recoveryInput}
                      onChange={(e) => {
                        setRecoveryInput(e.target.value);
                        setRecoveryError(null);
                      }}
                      placeholder="yourname@example.com"
                      className={inputCls}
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
                      className={inputCls}
                    />
                    {recoveryCheck.widget}
                    <div className="flex gap-2">
                      <Button type="submit" size="sm" disabled={savingRecovery}>
                        {savingRecovery ? 'Saving…' : 'Send link'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="gray"
                        disabled={savingRecovery}
                        onClick={() => {
                          setEditingRecovery(false);
                          setRecoveryPassword('');
                          setRecoveryError(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                    {reauthRequiredRecovery && (
                      <div role="alert" className="space-y-2 rounded-[14px] bg-warn-bg p-3 text-[13px] text-warn">
                        <p>
                          For your security, sign in again before changing your verified recovery
                          address. This session is too old.
                        </p>
                        <Button size="sm" variant="gray" onClick={() => void signOutUser('local')}>
                          Sign in again
                        </Button>
                      </div>
                    )}
                    {recoveryError && <p role="alert" className="text-[13px] text-danger">{recoveryError}</p>}

              </fieldset>
</form>
                )}
              </div>
            </div>
          </div>
          <ListRow
            icon={KeyRound}
            tone="teal"
            title="Change password"
            subtitle="Choose a new password for signing in."
            wrap
            chevron
            onClick={() => {
              setCurrentPasswordInput('');
              setNewPasswordInput('');
              setConfirmPasswordInput('');
              setPasswordError(null);
              setPasswordModalOpen(true);
            }}
          />
          <ListRow
            icon={Shield}
            tone="gray"
            title="Two-step verification"
            trailing={
              <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[12px] font-semibold text-gold-ink">
                Soon
              </span>
            }
          />
        </ListGroup>

        <section>
          <GroupLabel>Signed-in devices</GroupLabel>
          <ListGroup>
            <ListRow
              icon={GraduationCap}
              tone="green"
              title="This device"
              subtitle="Signed in here now."
              wrap
            />
          </ListGroup>
          <div className="mt-2.5">
            <Button
              variant="gray"
              size="sm"
              onClick={() => { setSignOutScope('global'); setLogoutError(''); setSignOutConfirmOpen(true); }}
            >
              Sign out of all devices
            </Button>
          </div>
        </section>
      </div>
    );
  } else if (page === 'data') {
    body = (
      <div className="space-y-5">
        <section>
          <GroupLabel>Lite mode</GroupLabel>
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
          <p className="mt-2 px-1 text-[13px] leading-snug text-ink-2">
            {liteModeReason(liteSetting)}. Large photos wait for a tap and story videos only play
            on tap. Auto turns on at 2G/3G.
          </p>
        </section>

        {/* Row 087, design p.87: "Autoplay is an opt-in choice in Settings > Data and storage
            and is never used when Reduce Motion is on." The feed asks one function that
            question (src/lib/postVideoPrefs.ts); this switch only writes the answer, and the
            line under it states which rule currently outranks it. */}
        <section>
          <GroupLabel>Video autoplay</GroupLabel>
          <ListGroup>
            <ListRow
              icon={Play}
              tone="green"
              title="Autoplay video in the feed"
              subtitle="Plays a clip quietly when most of it is on screen, on Wi-Fi only."
              wrap
              trailing={
                <Toggle
                  checked={videoAutoplay === 'on'}
                  onChange={(value: boolean) => setVideoAutoplay((value ? 'on' : 'off') as VideoAutoplaySetting)}
                  label="Autoplay video in the feed"
                />
              }
            />
          </ListGroup>
          <p className="mt-2 px-1 text-[13px] leading-snug text-ink-2">{videoAutoplayReason(videoAutoplay)}</p>
        </section>

        <section>
          <GroupLabel>Offline library</GroupLabel>
          <ListGroup>
            <ListRow
              icon={HardDriveDownload}
              tone="green"
              title="Saved for offline"
              subtitle={
                offlineLibrary.count === 0
                  ? 'Download past questions in Library to read them without internet.'
                  : `${offlineLibrary.count} ${offlineLibrary.count === 1 ? 'file' : 'files'} · ${formatFileSize(offlineLibrary.totalBytes)} on this phone`
              }
              wrap
            />
          </ListGroup>
          {offlineLibrary.count > 0 && (
            <div className="mt-2.5">
              {confirmClearOffline ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="gray" size="sm" onClick={() => setConfirmClearOffline(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="dangerSolid"
                    size="sm"
                    onClick={() => {
                      setConfirmClearOffline(false);
                      void offlineLibrary.clear().then(() =>
                        setOfflineClearNotice('Offline files removed from this phone.')
                      ).catch(() => setOfflineClearNotice('Could not remove offline files. Please try again.'));
                    }}
                  >
                    Remove all {offlineLibrary.count}
                  </Button>
                </div>
              ) : (
                <Button
                  variant="gray"
                  size="sm"
                  onClick={() => {
                    setOfflineClearNotice(null);
                    setConfirmClearOffline(true);
                  }}
                >
                  Clear offline files
                </Button>
              )}
            </div>
          )}
          {offlineClearNotice && (
            <p role="status" className="mt-2 text-[13px] font-medium text-brand">
              {offlineClearNotice}
            </p>
          )}
        </section>

        <section>
          <GroupLabel>Storage</GroupLabel>
          <div className="rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
            <div className="flex items-baseline gap-1.5 text-[15px]">
              <b data-storage-size className="shrink-0 whitespace-nowrap text-ink tabular-nums">{formatFileSize(offlineLibrary.totalBytes)}</b>
              <span className="min-w-0 text-ink-2">offline library on this device</span>
            </div>
            <div className="my-3 flex h-2.5 overflow-hidden rounded-full bg-fill">
              {offlineLibrary.totalBytes > 0 && (
                <span
                  className="h-full bg-tint-2"
                  style={{
                    width: `${Math.min(100, Math.max(4, (offlineLibrary.totalBytes / (50 * 1024 * 1024)) * 100))}%`,
                  }}
                />
              )}
            </div>
            <p className="text-[13px] text-ink-2">Library files · runtime media cache</p>
            <div className="mt-3">
              <Button variant="gray" size="sm" disabled={cacheClearing} onClick={() => void handleClearCache()}>
                {cacheClearing ? 'Clearing…' : 'Clear cache'}
              </Button>
            </div>
            {cacheNotice && (
              <p role="status" className="mt-2 text-[13px] text-ink-2">
                {cacheNotice}
              </p>
            )}
          </div>
        </section>

        <section>
          <GroupLabel>Your data</GroupLabel>
          <ListGroup>
            <ListRow
              icon={Download}
              tone="blue"
              title="Download my data"
              subtitle="Account, notices you posted, files and messages sent."
              wrap
              value={exportingData ? 'Preparing…' : undefined}
              onClick={() => void handleDownloadMyData()}
            />
          </ListGroup>
          {exportNotice && (
            <p role="status" className="mt-2 px-1 text-[13px] text-ink-2">
              {exportNotice}
            </p>
          )}
        </section>

        <div className="rounded-[22px] bg-danger-bg p-4 ring-[0.5px] ring-danger-line">
          <p className="text-[15px] font-bold text-danger">Delete my account &amp; data</p>
          <p className="mb-3 mt-1 text-[13px] leading-snug text-ink-2">
            Permanently erases your account and personal data under the Nigeria Data Protection Act
            (NDPA).
          </p>
          <Button
            variant="dangerSolid"
            size="md"
            onClick={() => {
              setDeleteConfirmText('');
              setDeletePasswordInput('');
              setDeleteError(null);
              setDeleteManualRequired(false);
              haptic('warning');
              setDeleteModalOpen(true);
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete account
          </Button>
        </div>
      </div>
    );
  } else if (page === 'blocked') {
    body =
      blockedIds.length === 0 ? (
        <StateBlock
          kind="empty"
          icon={Shield}
          title="No blocked people"
          body="People you block can't message you or see your posts. They aren't told."
        />
      ) : (
        <ListGroup plain>
          {blockedIds.map((id) => {
            const person = approvedUsers.find((u) => u.uid === id);
            return (
              <ListRow
                key={id}
                wrap
                leading={
                  <UserAvatar
                    name={person?.fullName || 'GSU member'}
                    photoURL={person?.photoURL}
                    avatarId={person?.avatarId}
                    size="md"
                    fallbackClassName={avatarGradientClass(id)}
                  />
                }
                title={person?.fullName || 'Blocked member'}
                subtitle={person ? `${person.department} · ${formatCompactLevelLabel(person.level, person.is_alumni)}` : undefined}
                trailing={
                  <Button
                    variant="gray"
                    size="sm"
                    disabled={unblockBusyId !== null}
                    onClick={() => {
                      if (unblockLock.current) return;
                      unblockLock.current = true;
                      setActionError(null);
                      setUnblockBusyId(id);
                      void toggleBlockUser(currentUser.uid, blockedIds, id, false)
                        .then((next) => { if (live.current) { setBlockedOverride(next); onProfileUpdated?.(); showSavedToast('Person unblocked.'); } })
                        .catch(() => { if (live.current) setActionError('Could not unblock this person. Please try again.'); })
                        .finally(() => { unblockLock.current = false; if (live.current) setUnblockBusyId(null); });
                    }}
                  >
                    Unblock
                  </Button>
                }
              />
            );
          })}
        </ListGroup>
      );
  } else if (page === 'muted') {
    body =
      mutedLoadError ? (
        <StateBlock
          kind="error"
          icon={VolumeX}
          title="Could not load muted people"
          body="Check your connection and try again. Your other settings are not affected."
          actionLabel="Try again"
          onAction={() => {
            setMutedLoadError(false);
            setMutedIds(null);
            fetchMutedUserIds(currentUser.uid)
              .then((ids) => { if (live.current) setMutedIds(ids); })
              .catch(() => { if (live.current) setMutedLoadError(true); });
          }}
        />
      ) : mutedIds === null ? (
        <StateBlock kind="empty" icon={VolumeX} title="Loading muted people" body="Please wait a moment." />
      ) : mutedIds.length === 0 ? (
        <StateBlock
          kind="empty"
          icon={VolumeX}
          title="No muted people"
          body="Muted people's Pulse posts and comments stay hidden from you. Their chat messages still arrive normally. They aren't told."
        />
      ) : (
        <ListGroup plain>
          {mutedIds.map((id) => {
            const person = approvedUsers.find((u) => u.uid === id);
            return (
              <ListRow
                key={id}
                wrap
                leading={
                  <UserAvatar
                    name={person?.fullName || 'GSU member'}
                    photoURL={person?.photoURL}
                    avatarId={person?.avatarId}
                    size="md"
                    fallbackClassName={avatarGradientClass(id)}
                  />
                }
                title={person?.fullName || 'Muted member'}
                subtitle={person ? `${person.department} · ${formatCompactLevelLabel(person.level, person.is_alumni)}` : undefined}
                trailing={
                  <Button
                    variant="gray"
                    size="sm"
                    disabled={unmuteBusyId !== null}
                    onClick={() => {
                      if (unmuteLock.current) return;
                      unmuteLock.current = true;
                      setActionError(null);
                      setUnmuteBusyId(id);
                      void setMuted(currentUser.uid, id, false)
                        .then((next) => { if (live.current) { setMutedIds(next); onMutesChanged?.(); showSavedToast('Person unmuted.'); } })
                        .catch(() => { if (live.current) setActionError('Could not unmute this person. Please try again.'); })
                        .finally(() => { unmuteLock.current = false; if (live.current) setUnmuteBusyId(null); });
                    }}
                  >
                    Unmute
                  </Button>
                }
              />
            );
          })}
        </ListGroup>
      );
  } else if (page === 'recovery') {
    /* Door Book p.536, in the app's own drill-down: the screen draws the same page the frame
       prints, and the code steps that the plate does not show. `layout='flow'` so the Settings
       scroll container and the tab bar stay where the app puts them. */
    body = (
      <RecoveryLaterScreen
        layout="flow"
        status={recoveryStatus?.verified ? 'confirmed' : recoveryEmail ? 'pending' : 'unconfirmed'}
        maskedEmail={recoveryStatus?.maskedEmail || (recoveryEmail ? maskEmail(recoveryEmail) : '')}
        initialEmail={recoveryEmail || ''}
        onBack={() => onNavigate('settings/security')}
        onSend={async (email) => {
          const captchaToken = await recoveryCheck.consume().catch(() => undefined);
          const res = await sendRecoveryCode(email, captchaToken);
          if (res.ok) setPendingRecovery(email.trim().toLowerCase());
          return res;
        }}
        onVerify={async (code) => verifyRecoveryCode(pendingRecovery || recoveryEmail, code)}
        onConfirmed={(email) => {
          showSavedToast('Recovery email set');
          setRecoveryEmail(email);
          setPendingRecovery('');
          setRecoveryRetry((n) => n + 1);
          window.dispatchEvent(new Event('gsu-recovery-verified'));
        }}
      />
    );
  } else if (page === 'deleted') {
    body =
      deletedLoadError ? (
        <StateBlock
          kind="error"
          icon={Trash2}
          title="Could not load deleted posts"
          body="Check your connection and try again. Nothing was deleted or restored."
          actionLabel="Try again"
          onAction={() => {
            setDeletedLoadError(false);
            setDeletedPosts(null);
            setDeletedRetry((n) => n + 1);
          }}
        />
      ) : deletedPosts === null ? (
        <StateBlock kind="empty" icon={Trash2} title="Loading deleted posts" body="Please wait a moment." />
      ) : deletedPosts.length === 0 ? (
        <StateBlock
          kind="empty"
          icon={Trash2}
          title="Nothing deleted recently"
          body="Posts you delete wait here for 30 days before they are gone for good. Only you can see them."
        />
      ) : (
        <div className="pt-1">
          <p className="mb-3 text-[13px] leading-snug text-ink-2">
            Posts are kept here for 30 days, then deleted for good. Only you can see this.
          </p>
          {actionError && (
            <p role="alert" className="mb-3 rounded-[14px] bg-danger-bg p-3 text-[13px] text-danger">
              {actionError}
            </p>
          )}
          <ListGroup plain>
            {deletedPosts.map((post) => {
              const days = recentlyDeletedDaysLeft(post.deletedAt);
              return (
                <ListRow
                  key={post.id}
                  wrap
                  title={post.text}
                  subtitle={`${days} ${days === 1 ? 'day' : 'days'} left · ${post.category}`}
                  trailing={
                    <Button
                      variant="gray"
                      size="sm"
                      disabled={restoreBusyId !== null}
                      onClick={() => {
                        if (restoreLock.current) return;
                        restoreLock.current = true;
                        setActionError(null);
                        setRestoreBusyId(post.id);
                        void restoreConfession(post.id)
                          .then(() => {
                            if (!live.current) return;
                            setDeletedPosts((prev) => (prev ?? []).filter((row) => row.id !== post.id));
                            showSavedToast('Post restored.');
                          })
                          .catch(() => { if (live.current) setActionError('Could not restore this post. It may have been deleted for good.'); })
                          .finally(() => { restoreLock.current = false; if (live.current) setRestoreBusyId(null); });
                      }}
                    >
                      {restoreBusyId === post.id ? 'Restoring…' : 'Restore'}
                    </Button>
                  }
                />
              );
            })}
          </ListGroup>
        </div>
      );
  } else if (page === 'saved') {
    body = (
      <SavedScreen
        currentUser={currentUser}
        posts={confessions}
        starredMessages={starredMessages}
        onOpenPost={(postId) => onOpenPost?.(postId)}
        onJumpToMessage={(chatId, messageId) => onJumpToMessage?.(chatId, messageId)}
        onBrowseFeed={() => onNavigate('pulse')}
      />
    );
  } else if (page === 'help') {
    body = (
      <div className="pt-1">
        <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line divide-y divide-line">
          <details className="group px-4 py-3.5">
            <summary className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">Is this the official GSU app?</span>
              <ChevronDown className="h-[18px] w-[18px] shrink-0 text-ink-3 transition-transform duration-200 " aria-hidden="true" />
            </summary>
            <p className="pb-1 pt-1 text-[14px] leading-relaxed text-ink-2">No. GSU Connect is independent and built by students. A notice is only official when it shows a verified source badge.</p>
          </details>
          <details className="group px-4 py-3.5">
            <summary className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">How do I get verified?</span>
              <ChevronDown className="h-[18px] w-[18px] shrink-0 text-ink-3 transition-transform duration-200 " aria-hidden="true" />
            </summary>
            <p className="pb-1 pt-1 text-[14px] leading-relaxed text-ink-2">A class rep or admin reviews every new account. Adding an ID card or a classmate&apos;s vouch speeds it up.</p>
          </details>
          <details className="group px-4 py-3.5">
            <summary className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">Why can&apos;t I leave a class room?</span>
              <ChevronDown className="h-[18px] w-[18px] shrink-0 text-ink-3 transition-transform duration-200 " aria-hidden="true" />
            </summary>
            <p className="pb-1 pt-1 text-[14px] leading-relaxed text-ink-2">Class rooms carry official notices for your department and level, so they stay. You can mute them.</p>
          </details>
        </div>
        <div className="mt-4">
          <a href={`mailto:${SUPPORT_EMAIL}`} className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-brand-fill px-5 text-[15px] font-semibold text-on-brand shadow-[inset_0_1px_0_rgba(255,255,255,.3)]">
            <Mail className="h-[18px] w-[18px]" aria-hidden="true" />Contact support
          </a>
        </div>
      </div>
    );
  } else if (page === 'invite-codes') {
    const now = Date.now();
    const activeCodes = inviteCodes.filter(
      (code) => !code.revoked_at && code.uses < code.max_uses && (!code.expires_at || new Date(code.expires_at).getTime() > now),
    );
    body = canManageInviteCodes ? (
      <div className="space-y-4 pt-1">
        <form onSubmit={handleCreateInviteCode} className="gx-card space-y-3 rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
          <p className="text-[13px] leading-snug text-ink-2">
            New students who enter this code join your class at sign-up. A reviewer still approves every new account.
          </p>
          <div className="space-y-1.5">
            <label htmlFor="invite-department" className="text-[13px] font-medium text-ink-2">Department</label>
            <input
              id="invite-department"
              value={inviteDepartment}
              readOnly={!canSetInviteScope}
              onChange={(e) => setInviteDepartment(e.target.value)}
              className={inputCls}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="invite-level" className="text-[13px] font-medium text-ink-2">Level</label>
            <input
              id="invite-level"
              value={inviteLevel}
              readOnly={!canSetInviteScope}
              onChange={(e) => setInviteLevel(e.target.value)}
              className={inputCls}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="invite-max-uses" className="text-[13px] font-medium text-ink-2">Uses</label>
            <input
              id="invite-max-uses"
              type="number"
              min={1}
              max={100}
              inputMode="numeric"
              value={inviteMaxUses}
              onChange={(e) => setInviteMaxUses(e.target.value)}
              className={inputCls}
            />
          </div>
          {inviteError && <p role="alert" className="text-[13px] text-danger">{inviteError}</p>}
          <Button type="submit" full loading={inviteBusy === 'create'} loadingLabel="Creating…">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create invite code
          </Button>
        </form>

        <section>
          <GroupLabel>Your unused codes</GroupLabel>
          {inviteLoading ? (
            <p className="px-1 text-[13px] text-ink-2">Loading invite codes…</p>
          ) : inviteLoadError ? (
            <div role="alert" className="px-1 text-[13px] text-ink-2">
              Invite codes could not be loaded.{' '}
              <Button variant="gray" size="sm" onClick={() => setInviteRetry((n) => n + 1)}>Retry</Button>
            </div>
          ) : activeCodes.length === 0 ? (
            <p className="px-1 text-[13px] text-ink-2">No unused invite codes yet.</p>
          ) : (
            <ListGroup>
              {activeCodes.map((row) => (
                <div key={row.id} className="gx-list-row items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[17px] font-bold tracking-[0.12em] text-ink">{row.code}</p>
                    <p className="mt-0.5 text-[13px] text-ink-2">
                      {row.department} · {formatCompactLevelLabel(row.level)} · {row.uses}/{row.max_uses} used
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Copy invite code ${row.code}`}
                      onClick={() => void handleCopyInviteCode(row.code)}
                      className="grid h-11 w-11 place-items-center rounded-full text-brand"
                    >
                      <Copy className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Revoke invite code ${row.code}`}
                      disabled={inviteBusy === row.id}
                      onClick={() => void handleRevokeInviteCode(row)}
                      className="grid h-11 w-11 place-items-center rounded-full text-danger disabled:opacity-50"
                    >
                      <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </ListGroup>
          )}
        </section>
      </div>
    ) : (
      <p className="pt-1 text-[14px] text-ink-2">Only class reps and admins can create invite codes.</p>
    );
  } else if (page === 'about') {
    body = (
      <div className="space-y-4 pt-1">
        <div className="px-4 py-2 text-center">
          <img src="/icon.png" width="84" height="84" className="mx-auto h-[84px] w-[84px] rounded-[22px] " alt="GSU Connect app icon" />
          <h2 className="mt-3 text-[22px] font-bold leading-tight text-ink">GSU Connect</h2>
          <p className="mt-1 text-[13px] text-ink-2">Version {APP_VERSION} · Android &amp; iPhone</p>
        </div>
        <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line divide-y divide-line">
          <a href="#sheet-terms" data-sheet="terms" className="flex min-h-[56px] w-full items-center gap-3 px-4 text-left">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink-3 text-white"><FileText className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            <span className="flex-1 text-[15px] font-medium text-ink">Terms of use</span><ChevronRight className="h-4 w-4 text-ink-3" aria-hidden="true" />
          </a>
          <a href="#sheet-privacy" data-sheet="privacy" className="flex min-h-[56px] w-full items-center gap-3 px-4 text-left">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink-3 text-white"><Shield className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            <span className="flex-1 text-[15px] font-medium text-ink">Privacy policy</span><ChevronRight className="h-4 w-4 text-ink-3" aria-hidden="true" />
          </a>
          <a href="#sheet-community-guidelines" data-sheet="community-guidelines" className="flex min-h-[56px] w-full items-center gap-3 px-4 text-left">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink-3 text-white"><Info className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            <span className="flex-1 text-[15px] font-medium text-ink">Community guidelines</span><ChevronRight className="h-4 w-4 text-ink-3" aria-hidden="true" />
          </a>
        </div>
        <p className="px-3 pt-1 text-center text-[13px] leading-relaxed text-ink-2">Independent and student-built. Not affiliated with, endorsed by or operated by Gombe State University.</p>
        <p className="px-3 text-center text-[12px] leading-relaxed text-ink-3">Typography uses Noto Sans, Noto Serif, and Noto Sans Mono (SIL Open Font License 1.1).</p>
      </div>
    );
  }

  return (
    <div data-shell-screen="settings" className="mx-auto w-full max-w-[720px]">
      {actionError && <p role="alert" className="mb-3 rounded-[16px] bg-danger-bg p-3 text-[14px] text-danger">{actionError}</p>}
      {body}

      <EditProfileSheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        currentUser={currentUser}
        onProfileUpdated={onProfileUpdated}
        onSaved={showSavedToast}
        onChangePhoto={() => setAvatarOpen(true)}
        onOpenStudyPartners={onOpenStudyPartners}
      />
      <AvatarPickerDialog
        open={avatarOpen}
        onClose={() => setAvatarOpen(false)}
        currentUser={currentUser}
        isAdmin={currentUser.role === 'founder' || currentUser.role.endsWith('_admin')}
        onProfileUpdated={onProfileUpdated}
        onSaved={showSavedToast}
      />

      {/* Sign-out confirmation (Final §7.15 alert) */}
      {signOutConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={signOutScope === 'global' ? 'Sign out of all devices?' : 'Sign out of GSU Connect?'}
          ref={signOutRef}
          tabIndex={-1}
          onClick={() => !signingOut && setSignOutConfirmOpen(false)}
          className="scrim flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-sheet w-full max-w-[320px] rounded-[24px] p-5 text-center shadow-float"
          >
            <h3 className="text-[17px] font-bold text-ink">{signOutScope === 'global' ? 'Sign out of all devices?' : 'Sign out of GSU Connect?'}</h3>
            <p className="mt-1.5 text-[14px] leading-snug text-ink-2">
              {signOutScope === 'global' ? 'This signs you out here and ends your other sign-in sessions. ' : ''}Your saved library files stay on this device. You can sign back in with your matric
              number, staff ID or email.
            </p>
            {logoutError && <p role="alert" className="mt-2 text-[14px] text-danger">{logoutError}</p>}
            <div className="mt-4 space-y-2">
              <Button
                variant="dangerSolid"
                className="w-full"
                disabled={signingOut}
                onClick={() => {
                  if (mutationLocks.current.has('signout')) return;
                  mutationLocks.current.add('signout');
                  setSigningOut(true); setLogoutError('');
                  void (async () => {
                    if (signOutScope === 'global') await updateUserLastSeen(currentUser.uid).catch(() => undefined);
                    await signOutUser(signOutScope);
                  })().catch(() => setLogoutError('Could not sign out. Please try again.')).finally(() => { mutationLocks.current.delete('signout'); if (live.current) setSigningOut(false); });
                }}
              >
                Sign out
              </Button>
              <Button variant="gray" className="w-full" onClick={() => !signingOut && setSignOutConfirmOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password dialog */}
      {passwordModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Change Password"
          ref={passwordRef}
          tabIndex={-1}
          onClick={() => !savingPassword && setPasswordModalOpen(false)}
          className="scrim flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-sheet max-h-[92dvh] overflow-y-auto w-full space-y-4 rounded-t-[28px] p-5 shadow-overlay sm:max-w-md sm:rounded-[28px] sm:p-6"
            aria-labelledby={passwordModalTitleId}
          >
            <div className="flex items-center justify-between">
              <h3 id={passwordModalTitleId} className="text-[18px] font-bold text-ink">
                Change password
              </h3>
              <button
                type="button"
                disabled={savingPassword}
                onClick={() => setPasswordModalOpen(false)}
                aria-label="Close change password dialog"
                className="grid h-11 w-11 place-items-center rounded-full bg-fill text-ink-2"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <fieldset disabled={savingPassword} className="min-w-0 space-y-3 border-0 p-0">
              <legend className="sr-only">Account verification</legend>
              <div>
                <label htmlFor="settings-current-password" className="mb-1 block text-[13px] font-semibold text-ink-2">Current password</label>
                <input id="settings-current-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPasswordInput}
                  onChange={(e) => {
                    setCurrentPasswordInput(e.target.value);
                    setPasswordError(null);
                  }}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="settings-new-password" className="mb-1 block text-[13px] font-semibold text-ink-2">New password (minimum 8 characters)</label>
                <input id="settings-new-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPasswordInput}
                  onChange={(e) => {
                    setNewPasswordInput(e.target.value);
                    setPasswordError(null);
                  }}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="settings-confirm-password" className="mb-1 block text-[13px] font-semibold text-ink-2">Confirm new password</label>
                <input id="settings-confirm-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPasswordInput}
                  onChange={(e) => {
                    setConfirmPasswordInput(e.target.value);
                    setPasswordError(null);
                  }}
                  className={inputCls}
                />
              </div>
              {passwordCheck.widget}
              {passwordError && (
                <p role="alert" className="rounded-[14px] bg-danger-bg px-3 py-2 text-[13px] text-danger">
                  {passwordError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="gray"
                  size="md"
                  disabled={savingPassword}
                  onClick={() => setPasswordModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="md" disabled={savingPassword}>
                  {savingPassword ? 'Updating…' : 'Update Password'}
                </Button>
              </div>

              </fieldset>
</form>
          </div>
        </div>
      )}

      {/* Delete Account & Data dialog (NDPA) */}
      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Account and Data"
          ref={deleteRef}
          tabIndex={-1}
          onClick={closeDeleteModal}
          className="scrim flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="gx-alert-sheet max-h-[92dvh] w-full space-y-4 overflow-y-auto rounded-t-[28px] p-5 shadow-overlay sm:max-w-md sm:rounded-[28px] sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-danger">
                <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h3 className="text-[18px] font-bold">Delete your account?</h3>
              </div>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={closeDeleteModal}
                aria-label="Close delete account dialog"
                className="grid h-11 w-11 place-items-center rounded-full bg-fill text-ink-2"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {deleteManualRequired ? (
              <div className="space-y-3 text-[14px] leading-relaxed text-ink-2">
                <div className="rounded-[16px] bg-warn-bg p-3.5 text-warn">
                  Instant automated server erasure is not yet active on the backend, so we have not
                  removed your account yet. Under the <strong>Nigeria Data Protection Act (NDPA)</strong>,
                  send a deletion request below and our team will erase your account and data promptly.
                </div>
                <a
                  href={ndpaMailtoHref}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#D92D20] px-4 text-[14px] font-semibold text-white"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Send NDPA deletion email ({SUPPORT_EMAIL})
                </a>
                <Button
                  variant="gray"
                  className="w-full"
                  onClick={() => {
                    clearUserDeviceData();
                    void updateUserLastSeen(currentUser.uid)
                      .catch(() => undefined)
                      .then(() => signOutUser());
                  }}
                >
                  Clear local device data &amp; sign out
                </Button>
              </div>
            ) : (
              <form onSubmit={handleDeleteAccount} className="space-y-3">
              <fieldset disabled={deletingAccount} className="min-w-0 space-y-3 border-0 p-0">
              <legend className="sr-only">Account verification</legend>
                <p className="text-[14px] leading-relaxed text-ink-2">
                  Under the <strong className="text-ink">Nigeria Data Protection Act (NDPA)</strong>,
                  this permanently deletes your profile, your sign-in credentials and your personal account data.
                  Messages you already sent stay in their chats, shown as a deleted account. Your profile
                  photo and the pictures you already sent stay on the media server, because we cannot
                  delete those files automatically yet; remove them before you continue if you do not
                  want them kept. This cannot be undone.
                </p>
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-ink-2">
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
                    aria-label="Type DELETE to confirm"
                    placeholder="DELETE"
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor="settings-delete-password" className="mb-1 block text-[13px] font-semibold text-ink-2">Enter your password to confirm</label>
                  <input id="settings-delete-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={deletePasswordInput}
                    onChange={(e) => {
                      setDeletePasswordInput(e.target.value);
                      setDeleteError(null);
                    }}
                    placeholder="Your current password"
                    className={inputCls}
                  />
                </div>
                {deleteCheck.widget}
                {deleteError && (
                  <p role="alert" className="rounded-[14px] bg-danger-bg px-3 py-2 text-[13px] text-danger">
                    {deleteError}
                  </p>
                )}
                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="gray" size="md" disabled={deletingAccount} onClick={closeDeleteModal}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="dangerSolid"
                    size="md"
                    disabled={
                      deletingAccount ||
                      deleteConfirmText.trim().toUpperCase() !== 'DELETE' ||
                      !deletePasswordInput
                    }
                  >
                    {deletingAccount ? 'Deleting…' : 'Delete account'}
                  </Button>
                </div>

              </fieldset>
</form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Isolate account-local dialogs, secrets and asynchronous preference state.
export const SettingsView: React.FC<SettingsViewProps> = props => <SettingsViewBody key={props.currentUser.uid} {...props} />;
