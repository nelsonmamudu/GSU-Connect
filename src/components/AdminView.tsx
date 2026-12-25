import {chooseLevelMessage, clearLevelWarning, levelDifference} from '../utils/entryRules';
import { haptic } from '../lib/haptics';
import { supabase } from '../lib/supabase';
import { usePermissions } from '../config/permissions';
import { FEATURE_KEYS, FEATURE_META } from '../config/featureRegistry';
import { applyFeatureFlags, isFeatureEnabled } from '../config/featureFlags';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Ban,
  Building2,
  Check,
  Clock,
  Edit3,
  Eye,
  Flag,
  Globe,
  IdCard,
  KeyRound,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import {
  adminBlockAccount,
  adminExpireUser,
  adminSetAlumniExempt,
  approveOrRejectUser,
  countActiveAdmins,
  countUsersInDepartment,
  deleteCustomGroup,
  deleteDepartment,
  dismissReport,
  fetchAdminAuditLog,
  fetchFeatureFlags,
  fetchUserLastLogins,
  getPendingUserIdCardSignedUrl,
  nudgePendingUser,
  resolveReportDeleteMessage,
  resolveReportSuspendUser,
  saveDepartment,
  searchPeople,
  sendAdminPasswordReset,
  setFeatureFlag,
  updateAllowedEmailDomain,
  updateUserRoleAndStatus,
} from '../services/supabaseService';
import type { AdminAuditRow, FeatureFlagRow } from '../services/supabaseService';
import {
  AppUser,
  ASSIGNABLE_USER_ROLES,
  ChatThread,
  DEFAULT_ALLOWED_EMAIL_DOMAIN,
  DepartmentItem,
  formatCompactLevelLabel,
  formatDateTime,
  formatFacultyLabel,
  formatLevelLabel,
  GSU_FACULTIES,
  isAdminRole,
  isAdminUser,
  ModerationReport,
  ROLE_LABELS,
  UserRole,
} from '../types';
import { CreateGroupModal } from './CreateGroupModal';
import { RoleBadge } from './RoleBadge';
import { RolesView } from './RolesView';
import { UserAvatar } from './UserAvatar';
import { Alert } from './ui/Alert';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Chip, ChipRow } from './ui/Chip';
import { EmptyState } from './ui/EmptyState';
import { Field } from './ui/Field';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { SheetPicker } from './ui/SheetPicker';
import { Tabs } from './ui/Tabs';
import { CrashLogPanel } from './CrashLogPanel';
import type { TabItem } from './ui/Tabs';
import {
  filterPending,
  summarizePending,
  type PendingFilter,
  type PendingSort,
} from '../utils/pendingQueue';
import { graduationLevelLabel, isGraduateLevel } from '../utils/graduationClass';

interface AdminViewProps {
  currentUser: AppUser;
  pendingUsers: AppUser[];
  allUsers: AppUser[];
  approvedUsers: AppUser[];
  allGroups: ChatThread[];
  reports: ModerationReport[];
  departments: DepartmentItem[];
  isDepartmentDirectorySeeded: boolean;
  allowedEmailDomain?: string;
  hasMorePendingUsers?: boolean;
  hasMoreAllUsers?: boolean;
  hasMoreReports?: boolean;
  loadingMore?: boolean;
  onLoadMore?: (key: 'hasMorePendingUsers' | 'hasMoreAllUsers' | 'hasMoreReports') => void;
  onOpenGroup?: (chatId: string) => void;
  /** Founder has full admin rights plus protection from demotion. */
  isFounder?: boolean;
  /** Called after a capability grant or revoke, so App can refresh its own. */
  onGrantsChanged?: () => void;
}

type AdminSubTab =
  | 'pending'
  | 'reports'
  | 'users'
  | 'roles'
  | 'groups'
  | 'departments'
  | 'features'
  | 'audit'
  | 'settings'
  | 'crashes';

function reviewFailure(err: unknown): string {
  const message = err && typeof err === 'object' && 'message' in err ? String(err.message) : '';
  if (/not authorized|review not permitted|permission denied/i.test(message)) return 'You cannot review this request. Check your review scope and whether the request is still pending.';
  if (/invalid cohort|confirm the student level/i.test(message)) return "Choose the student's level first";
  if (/fetch|network|offline/i.test(message)) return 'Could not reach the server. Check your connection and try again.';
  if (/rejection reason/i.test(message)) return 'Enter a reason for the rejection.';
  return message || 'The decision could not be confirmed. Refresh the request and try again.';
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  password_reset_requested: 'Password reset sent',
  feature_flag_toggled: 'Feature switch changed',
  account_blocked: 'Account blocked',
  account_unblocked: 'Account unblocked',
  signup_approved: 'Sign-up approved',
  signup_rejected: 'Sign-up rejected',
  user_status_changed: 'Account status changed',
  role_changed: 'Role changed',
  role_granted: 'Role granted',
  role_grant_revoked: 'Role grant revoked',
  department_changed: 'Department changed',
  department_created: 'Department added',
  department_updated: 'Department changed',
  department_deleted: 'Department removed',
  level_confirmed: 'Level confirmed',
  alumni_exempt_toggled: 'Mentor exemption changed',
  account_expired: 'Account expired',
  expiration_cleared: 'Expiration cleared',
  user_nudged: 'Verification nudge sent',
  setting_changed: 'Setting changed',
  report_dismissed: 'Report dismissed',
  report_resolved: 'Report resolved',
  report_updated: 'Report updated',
  rep_invite_replaced: 'Class rep invite replaced',
};

function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] || action.replace(/_/g, ' ');
}

function auditDetailValue(value: unknown): string {
  if (value === null || value === undefined) return 'none';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function auditDetailsText(details: Record<string, unknown> | null | undefined): string {
  if (!details) return '';
  return Object.entries(details)
    .map(([key, value]) => `${key.replace(/_/g, ' ')}: ${auditDetailValue(value)}`)
    .join(' · ');
}

/** Show every registry key even when the server list is partial or offline. */
function withRegistryKeys(rows: FeatureFlagRow[]): FeatureFlagRow[] {
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const merged = [...rows];
  for (const key of FEATURE_KEYS) {
    if (!byKey.has(key)) {
      merged.push({
        key,
        label: FEATURE_META[key].label,
        description: FEATURE_META[key].description,
        enabled: isFeatureEnabled(key),
        updated_at: null,
        updated_by: null,
        updated_by_name: null,
      });
    }
  }
  return merged.sort((a, b) => a.label.localeCompare(b.label));
}

export const AdminView: React.FC<AdminViewProps> = ({
  currentUser,
  pendingUsers,
  allUsers,
  approvedUsers,
  allGroups,
  reports,
  departments,
  isDepartmentDirectorySeeded,
  allowedEmailDomain = DEFAULT_ALLOWED_EMAIL_DOMAIN,
  hasMorePendingUsers = false,
  hasMoreAllUsers = false,
  hasMoreReports = false,
  loadingMore = false,
  onLoadMore,
  onOpenGroup,
  isFounder = false,
  onGrantsChanged,
}) => {
  const idCardModalTitleId = React.useId();
  const deptModalTitleId = React.useId();
  const rejectModalTitleId = React.useId();
  const expireModalTitleId = React.useId();
  const blockModalTitleId = React.useId();
  const userChangeModalTitleId = React.useId();
  const deleteDeptModalTitleId = React.useId();

  const isAdmin = usePermissions(currentUser).canAccessAdminPanel || isFounder;
  const [subTab, setSubTab] = useState<AdminSubTab>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [remoteUserResults, setRemoteUserResults] = useState<AppUser[]>([]);
  const [pendingRoleMap, setPendingRoleMap] = useState<Record<string, UserRole>>({});
  // Pending queue triage: search, filter and sort are client-side over the
  // already-scoped queue, so they never widen a reviewer's access.
  const [pendingQuery, setPendingQuery] = useState('');
  const [pendingFilter, setPendingFilter] = useState<PendingFilter>('all');
  const [pendingSort, setPendingSort] = useState<PendingSort>('newest');
  const [nudgeState, setNudgeState] = useState<Record<string, {status:'sending'|'sent'|'error'; at?: string; message?: string}>>({});

  // Settings (allowed email domain) state
  const [domainInput, setDomainInput] = useState(allowedEmailDomain);
  const [domainBusy, setDomainBusy] = useState(false);
  const [domainMessage, setDomainMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Launch checklist state: last logins, block reason, password reset, flags, audit.
  const [lastLogins, setLastLogins] = useState<Record<string, string | null>>({});
  const [lastLoginsError, setLastLoginsError] = useState(false);
  const [resetBusyId, setResetBusyId] = useState<string | null>(null);
  const [blockTarget, setBlockTarget] = useState<AppUser | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [blockError, setBlockError] = useState<string | null>(null);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlagRow[]>([]);
  const [flagsLoading, setFlagsLoading] = useState(false);
  const [flagsReload, setFlagsReload] = useState(0);
  const [flagBusyKey, setFlagBusyKey] = useState<string | null>(null);
  const [flagsError, setFlagsError] = useState<string | null>(null);
  const [auditRows, setAuditRows] = useState<AdminAuditRow[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditReload, setAuditReload] = useState(0);

  useEffect(() => {
    setDomainInput(allowedEmailDomain);
  }, [allowedEmailDomain]);

  // Group management state
  const [groupSearch, setGroupSearch] = useState('');
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [groupBanner, setGroupBanner] = useState<string | null>(null);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  // Pending rejection reason & ID card preview state
  const [rejectTarget, setRejectTarget] = useState<AppUser | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [idCardModal, setIdCardModal] = useState<{
    user: AppUser;
    url: string | null;
    isPdf: boolean;
    fileName?: string;
    loading: boolean;
    error: string | null;
  } | null>(null);

  // Department management state
  const [deptSearch, setDeptSearch] = useState('');
  const [editingDept, setEditingDept] = useState<DepartmentItem | null>(null);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptNameInput, setDeptNameInput] = useState('');
  const [deptFacultyInput, setDeptFacultyInput] = useState(GSU_FACULTIES[0]);
  const [customFacultyInput, setCustomFacultyInput] = useState('');
  const [deptBusy, setDeptBusy] = useState(false);
  const [deptMessage, setDeptMessage] = useState<string | null>(null);
  const [deptError, setDeptError] = useState<string | null>(null);
  const [deleteDeptTarget, setDeleteDeptTarget] = useState<DepartmentItem | null>(null);

  // User role/department confirmation & alumni lifecycle controls state
  const [pendingUserChange, setPendingUserChange] = useState<
    | { kind: 'role'; user: AppUser; nextRole: UserRole }
    | { kind: 'department'; user: AppUser; nextDepartment: string }
    | null
  >(null);
  const [expireTarget, setExpireTarget] = useState<AppUser | null>(null);
  const [userBanner, setUserBanner] = useState<string | null>(null);
  const [userError, setUserError] = useState<string | null>(null);

  const [committedDecisionIds, setCommittedDecisionIds] = useState<Set<string>>(
    () => new Set()
  );
  const [confirmId, setConfirmId] = useState<string | null>(null);

  // Android back closes the dialog on top, newest layer first.
  const closeTopModal = (): boolean => {
    if (blockTarget) {
      setBlockTarget(null);
      setBlockReasonInput('');
      setBlockError(null);
      return true;
    }
    if (idCardModal) {
      setIdCardModal(null);
      return true;
    }
    if (rejectTarget) {
      setRejectTarget(null);
      setRejectionReasonInput('');
      return true;
    }
    if (expireTarget) {
      setExpireTarget(null);
      return true;
    }
    if (deleteDeptTarget) {
      setDeleteDeptTarget(null);
      return true;
    }
    if (deptModalOpen) {
      setDeptModalOpen(false);
      return true;
    }
    if (pendingUserChange) {
      setPendingUserChange(null);
      return true;
    }
    if (createGroupOpen) {
      setCreateGroupOpen(false);
      return true;
    }
    if (confirmDeleteGroupId) {
      setConfirmDeleteGroupId(null);
      return true;
    }
    return false;
  };
  const anyModalOpen = Boolean(
    blockTarget ||
      idCardModal ||
      rejectTarget ||
      expireTarget ||
      deleteDeptTarget ||
      deptModalOpen ||
      pendingUserChange ||
      createGroupOpen ||
      confirmDeleteGroupId
  );
  useAndroidBack(anyModalOpen, closeTopModal);
  useBodyScrollLock(anyModalOpen);
  const [decisionMessage, setDecisionMessage] = useState<{uid:string; text:string; error?:boolean} | null>(null);
  const decisionLock = useRef(false);

  const [canDecide,setCanDecide]=useState(false);
  const [caseId,setCaseId]=useState(''),[caseStatus,setCaseStatus]=useState('pending'),[caseReason,setCaseReason]=useState('');
  useEffect(()=>{let active=true;setCanDecide(false);if(isAdmin)void supabase.rpc('elevated_workspace_access').then(({data})=>{if(active)setCanDecide(data===true)});return()=>{active=false}},[isAdmin,currentUser.uid]);
  async function decideCase(){setBusyId(caseId);try{const {error}=await supabase.rpc('administrative_decision',{target:caseId,decision:caseStatus,reason:caseReason});if(error)throw error;setCaseId('');setCaseReason('');setUserBanner('Decision recorded.');}catch(e){setAdminError(e && typeof e==='object' && 'message' in e ? String(e.message):'Could not record decision.');}finally{setBusyId(null);}}
  const [adminError, setAdminError] = useState<string | null>(null);
  const [cohortNotice, setCohortNotice] = useState('');
  const [draftLevels,setDraftLevels]=useState<Record<string,string>>({});
  const levelChoices = (user: AppUser) => currentUser.role === 'class_rep' ? [currentUser.level]
    : isGraduateLevel(user.level) ? [user.level] : ['100','200','300','400','500',graduationLevelLabel()];
  const selectedLevel = (user: AppUser) => draftLevels[user.uid] ?? (user.status !== 'pending' && levelChoices(user).includes(user.level) ? user.level : '');
  const confirmLevel = async (user: AppUser) => {
    const level = selectedLevel(user);
    const { error } = await supabase.rpc('confirm_review_level', { target: user.uid, confirmed_level: level });
    if (error) { setAdminError(reviewFailure(error)); return false; }
    if (user.status !== 'pending') setCohortNotice(`Confirmed level ${level} for ${user.fullName}.`);
    return true;
  };
  const cohortPicker = (user: AppUser, standalone = false) => (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="font-semibold text-ink-soft">Confirm level for approval</span>
      <Select
        aria-label={`Confirm level for ${user.fullName}`}
        disabled={!!busyId || confirmId === user.uid}
        value={selectedLevel(user)}
        className="w-auto"
        onChange={(e) => {
          const value = e.target.value;
          setDraftLevels({ ...draftLevels, [user.uid]: value });
          setDecisionMessage((prev) => clearLevelWarning(prev, user.uid, value));
        }}
      >
        <option value="">Choose level</option>
        {levelChoices(user).map((v) => (
          <option key={v}>{v}</option>
        ))}
      </Select>
      {standalone && (
        <Button
          type="button"
          variant="secondary"
          disabled={!selectedLevel(user)}
          onClick={() => void confirmLevel(user)}
        >
          Confirm level
        </Button>
      )}
    </div>
  );
  const bannerTimerRef = useRef<number | null>(null);
  useEffect(() => {
    setCommittedDecisionIds((prev) => {
      if (prev.size === 0) return prev;
      const pendingSet = new Set(pendingUsers.map((u) => u.uid));
      let changed = false;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (pendingSet.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [pendingUsers]);

  useEffect(() => {
    if (
      !isAdmin &&
      (subTab === 'departments' || subTab === 'settings' || subTab === 'features' || subTab === 'audit')
    ) {
      setSubTab('pending');
    }
  }, [isAdmin, subTab]);

  const scheduleBannerClear = (setter: React.Dispatch<React.SetStateAction<string | null>>, ms = 4000) => {
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setter(null), ms);
  };

  const [inviteLink, setInviteLink] = useState('');
  async function issueInvite() {
    const { data, error } = await supabase.rpc('issue_entry_invite');
    if (error) {
      setAdminError(error.message);
      return;
    }
    const link = new URL('/', location.origin);
    link.searchParams.set('invite', data);
    setInviteLink(link.href);
  }
  const scopedPending = useMemo(() => {
    const visiblePending = pendingUsers.filter((u) => !committedDecisionIds.has(u.uid));
    if (isAdmin) return visiblePending;
    // Class reps see only pending student accounts in their own department
    // and level. Dept helpers remain department-scoped.
    const sameDept = (u: AppUser) =>
      u.department.trim().toLowerCase() === currentUser.department.trim().toLowerCase();
    if (currentUser.role === 'class_rep') {
      return visiblePending.filter(
        (u) =>
          sameDept(u) &&
          u.accountType === 'student' &&
          !u.is_alumni &&
          u.level.trim().toLowerCase() === currentUser.level.trim().toLowerCase() &&
          (!u.requestedRole || u.requestedRole === 'student')
      );
    }
    return visiblePending.filter(
      (u) =>
        sameDept(u) &&
        u.accountType === 'student' &&
        (!u.requestedRole || u.requestedRole === 'student')
    );
  }, [
    isAdmin,
    pendingUsers,
    currentUser.department,
    committedDecisionIds,
  ]);

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  const pendingSummary = useMemo(() => summarizePending(scopedPending), [scopedPending]);

  const visiblePending = useMemo(
    () =>
      filterPending(scopedPending, {
        query: pendingQuery,
        filter: pendingFilter,
        sort: pendingSort,
      }),
    [scopedPending, pendingQuery, pendingFilter, pendingSort]
  );

  const pendingFilterOptions = useMemo<
    { key: PendingFilter; label: string; count?: number }[]
  >(() => {
    const summary = pendingSummary;
    return [
      { key: 'all', label: 'All', count: summary.total },
      { key: 'students', label: 'Students', count: summary.students },
      { key: 'staff', label: 'Staff', count: summary.staff },
      { key: 'invited', label: 'Rep invites', count: summary.invited },
      { key: 'no-proof', label: 'No proof yet', count: summary.withoutProof },
    ];
  }, [pendingSummary]);

  const adminTabs = useMemo<TabItem<AdminSubTab>[]>(() => {
    const items: TabItem<AdminSubTab>[] = [
      { key: 'pending', label: 'Pending Sign-ups', count: scopedPending.length },
    ];
    // Class reps and department helpers only approve sign-ups in their own
    // scope. Moderation, people, groups and settings are admin/founder work.
    if (isAdmin) {
      items.push(
        { key: 'reports', label: 'Reports', count: openReportsCount },
        { key: 'users', label: 'Roles & Users' },
        { key: 'roles', label: 'Access', icon: ShieldCheck },
        { key: 'groups', label: 'Groups', count: allGroups.length },
        { key: 'departments', label: 'Departments', count: departments.length },
        { key: 'features', label: 'Features', icon: SlidersHorizontal },
        { key: 'audit', label: 'Audit log', icon: Clock },
        { key: 'settings', label: 'Settings', icon: Settings }
      );
    }
    // Crash reports are founder-only: the database refuses anyone else, so the
    // tab is not offered to anyone else either.
    if (isFounder) {
      items.push({ key: 'crashes', label: 'Crashes' });
    }
    return items;
  }, [
    isAdmin,
    isFounder,
    scopedPending.length,
    openReportsCount,
    allGroups.length,
    departments.length,
  ]);

  useEffect(() => {
    if (subTab !== 'users') {
      setRemoteUserResults([]);
      return;
    }
    const q = userSearch.trim();
    if (q.length < 2) {
      setRemoteUserResults([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      searchPeople(q)
        .then((res) => {
          if (active) setRemoteUserResults(res);
        })
        .catch(() => {
          if (active) setRemoteUserResults([]);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [subTab, userSearch]);

  const filteredAllUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const mergedMap = new Map<string, AppUser>();
    approvedUsers.forEach((u) => mergedMap.set(u.uid, u));
    allUsers.forEach((u) => mergedMap.set(u.uid, u));
    remoteUserResults.forEach((u) => mergedMap.set(u.uid, u));
    return Array.from(mergedMap.values())
      .filter((u) => u.status !== 'pending')
      .filter((u) => {
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.idNumber.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [approvedUsers, allUsers, remoteUserResults, userSearch]);

  useEffect(() => {
    if (!isAdmin || subTab !== 'users') return;
    const ids = filteredAllUsers.map((u) => u.uid);
    if (ids.length === 0) return;
    let active = true;
    setLastLoginsError(false);
    fetchUserLastLogins(ids)
      .then((map) => {
        if (active) setLastLogins((prev) => ({ ...prev, ...map }));
      })
      .catch(() => {
        if (active) setLastLoginsError(true);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, subTab, filteredAllUsers]);

  useEffect(() => {
    if (!isAdmin || subTab !== 'features') return;
    let active = true;
    setFlagsLoading(true);
    setFlagsError(null);
    fetchFeatureFlags()
      .then((rows) => {
        applyFeatureFlags(rows);
        if (active) setFeatureFlags(withRegistryKeys(rows));
      })
      .catch((err) => {
        if (active) setFlagsError(err instanceof Error ? err.message : 'Unable to load feature switches.');
      })
      .finally(() => {
        if (active) setFlagsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, subTab, flagsReload]);

  useEffect(() => {
    if (!isAdmin || subTab !== 'audit') return;
    let active = true;
    setAuditLoading(true);
    setAuditError(null);
    fetchAdminAuditLog(100)
      .then((rows) => {
        if (active) setAuditRows(rows);
      })
      .catch((err) => {
        if (active) setAuditError(err instanceof Error ? err.message : 'Unable to load the audit log.');
      })
      .finally(() => {
        if (active) setAuditLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, subTab, auditReload]);

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    return [...departments]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((d) => {
        if (!q) return true;
        return (
          d.name.toLowerCase().includes(q) ||
          d.faculty.toLowerCase().includes(q)
        );
      });
  }, [departments, deptSearch]);

  const filteredGroups = useMemo(() => {
    const q = groupSearch.trim().toLowerCase();
    const rank = (t: ChatThread['type']) =>
      t === 'general' ? 0 : t === 'custom' ? 1 : 2;
    return [...allGroups]
      .filter((g) => {
        if (!q) return true;
        return (
          g.name.toLowerCase().includes(q) ||
          g.department.toLowerCase().includes(q) ||
          g.level.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const diff = rank(a.type) - rank(b.type);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name);
      });
  }, [allGroups, groupSearch]);

  const handleDeleteGroup = async (group: ChatThread) => {
    if (group.type !== 'custom') return;
    setAdminError(null);
    setBusyId(group.id);
    try {
      await deleteCustomGroup(group.id);
      setConfirmDeleteGroupId(null);
      setGroupBanner(`Deleted group "${group.name}".`);
      scheduleBannerClear(setGroupBanner, 4000);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to delete group.');
    } finally {
      setBusyId(null);
    }
  };

  const getDefaultApprovalRole = (user: AppUser): UserRole =>
    user.requestedRole === 'lecturer' || user.accountType === 'staff'
      ? 'lecturer'
      : 'student';

  const handleDecision = async (user: AppUser, decision: 'approved' | 'rejected', reason?: string) => {
    if (decisionLock.current) return;
    decisionLock.current = true;
    setBusyId(user.uid);
    setAdminError(null);
    setCohortNotice('');
    setRejectTarget(null);
    let step = 'Confirming level';
    try {
      if (decision === 'approved' && user.accountType !== 'staff' && user.requestedRole !== 'lecturer') {
        setDecisionMessage({uid:user.uid, text:'Confirming level…'});
        const {error} = await supabase.rpc('confirm_review_level', {target:user.uid, confirmed_level:selectedLevel(user)});
        if (error) throw error;
      }
      step = decision === 'approved' ? 'Saving approval' : 'Saving rejection';
      setDecisionMessage({uid:user.uid, text:`${step}…`});
      const role = isAdmin && decision === 'approved' ? pendingRoleMap[user.uid] || getDefaultApprovalRole(user) : undefined;
      await approveOrRejectUser(user, decision, role, reason);
      setCommittedDecisionIds(prev => new Set(prev).add(user.uid));
      setCohortNotice(`${decision === 'approved' ? 'Approved' : 'Rejected'}: ${user.fullName}`);
      setDecisionMessage(null);
      setRejectionReasonInput('');
    } catch (err) {
      setDecisionMessage({uid:user.uid, text:`${step} failed: ${reviewFailure(err)}`, error:true});
    } finally {
      setConfirmId(null);
      decisionLock.current = false;
      setBusyId(null);
    }
  };

  const handleNudge = async (user: AppUser) => {
    if (nudgeState[user.uid]?.status === 'sending') return;
    setNudgeState((prev) => ({...prev, [user.uid]: {status:'sending'}}));
    try {
      const at = await nudgePendingUser(user.uid);
      if (!at) throw new Error('The reminder delivery could not be confirmed.');
      setNudgeState((prev) => ({
        ...prev,
        [user.uid]: {status:'sent', at},
      }));
    } catch (err) {
      setNudgeState((prev) => ({
        ...prev,
        [user.uid]: {status:'error', message: err instanceof Error ? err.message : 'Could not send the reminder.'},
      }));
    }
  };

  const reminderNote = (user: AppUser) => {
    const local = nudgeState[user.uid];
    if (local?.status === 'sending') return 'Sending reminder…';
    if (local?.status === 'error') {
      const raw = (local.message || 'Could not send the reminder.').trim();
      const msg = raw.replace(/^Reminder not delivered:\s*/i, '');
      return `Reminder not delivered: ${/[.!?]$/.test(msg) ? msg : `${msg}.`}`;
    }
    const at = local?.status === 'sent' ? local.at : user.lastReminderAt ? user.lastReminderAt.toISOString() : null;
    return at ? `Reminder sent ${formatDateTime(at)}.` : 'No reminder sent yet.';
  };

  const handleOpenIdCardPreview = async (user: AppUser) => {
    setIdCardModal({ user, url: null, isPdf: false, loading: true, error: null });
    try {
      const signed = await getPendingUserIdCardSignedUrl(user.uid);
      if (!signed) {
        setIdCardModal({
          user,
          url: null,
          isPdf: false,
          loading: false,
          error: 'No verification proof is available for this submission.',
        });
        return;
      }
      setIdCardModal({
        user,
        url: signed.url,
        isPdf: signed.isPdf,
        fileName: signed.fileName,
        loading: false,
        error: null,
      });
    } catch (err) {
      setIdCardModal({
        user,
        url: null,
        isPdf: false,
        loading: false,
        error: err instanceof Error ? err.message : 'Unable to load verification proof.',
      });
    }
  };

  const handleSaveEmailDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setDomainBusy(true);
    setDomainMessage(null);
    try {
      const saved = await updateAllowedEmailDomain(domainInput);
      setDomainInput(saved);
      setDomainMessage({
        type: 'ok',
        text: `Allowed email domain updated to @${saved}.`,
      });
    } catch (err) {
      setDomainMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save domain.',
      });
    } finally {
      setDomainBusy(false);
    }
  };

  const isUserExpired = (user: AppUser): boolean => {
    if ((user.status as string) === 'expired') return true;
    if (!user.expires_at) return false;
    const ms = Date.parse(user.expires_at);
    return Number.isFinite(ms) && ms <= Date.now();
  };

  const isUserVerifyPending = (user: AppUser): boolean => {
    if (!user.is_alumni || user.is_exempt || isUserExpired(user)) return false;
    if (!user.verify_deadline) return false;
    if (!user.alumni_verified_at) return true;
    const deadlineMs = Date.parse(user.verify_deadline);
    const verifiedMs = Date.parse(user.alumni_verified_at);
    if (!Number.isFinite(deadlineMs) || !Number.isFinite(verifiedMs)) return false;
    return deadlineMs - verifiedMs > 90 * 86_400_000;
  };

  const ensureNotLastAdmin = async (
    targetUser: AppUser,
    actionVerb: 'demote' | 'suspend'
  ): Promise<boolean> => {
    if (!isAdminUser(targetUser)) return true;
    const localAdmins = new Set<string>();
    [currentUser, ...approvedUsers, ...allUsers].forEach((u) => {
      if (isAdminUser(u) && u.status === 'approved' && !isUserExpired(u)) {
        localAdmins.add(u.uid);
      }
    });
    let activeAdminCount = localAdmins.size;
    try {
      const remoteCount = await countActiveAdmins();
      activeAdminCount = Math.max(remoteCount, 0);
    } catch {
      // Fall back to merged local admin count if head-count query fails
    }
    const targetCountsAsActive =
      targetUser.status === 'approved' && !isUserExpired(targetUser);
    const remainingAdmins = targetCountsAsActive
      ? activeAdminCount - 1
      : activeAdminCount;
    if (remainingAdmins < 1) {
      setUserError(
        `Cannot ${actionVerb} ${targetUser.fullName} because they are the last remaining admin. Promote another user to Admin first so nobody is locked out.`
      );
      return false;
    }
    return true;
  };

  const handleRequestRoleChange = async (user: AppUser, nextRole: UserRole) => {
    if (nextRole === user.role) return;
    setAdminError(null);
    setUserError(null);
    if (isAdminUser(user) && !isAdminRole(nextRole)) {
      setBusyId(user.uid);
      const allowed = await ensureNotLastAdmin(user, 'demote');
      setBusyId(null);
      if (!allowed) return;
    }
    setPendingUserChange({ kind: 'role', user, nextRole });
  };

  const handleRequestDepartmentChange = (user: AppUser, nextDepartment: string) => {
    if (nextDepartment === user.department) return;
    setAdminError(null);
    setUserError(null);
    setPendingUserChange({ kind: 'department', user, nextDepartment });
  };

  const handleConfirmUserChange = async () => {
    if (!pendingUserChange) return;
    const change = pendingUserChange;
    setAdminError(null);
    setUserError(null);
    setBusyId(change.user.uid);
    try {
      if (change.kind === 'role') {
        if (isAdminUser(change.user) && !isAdminRole(change.nextRole)) {
          const allowed = await ensureNotLastAdmin(change.user, 'demote');
          if (!allowed) {
            setPendingUserChange(null);
            return;
          }
        }
        await updateUserRoleAndStatus(change.user.uid, { role: change.nextRole });
        setRemoteUserResults((prev) =>
          prev.map((u) =>
            u.uid === change.user.uid
              ? { ...u, role: change.nextRole, dbRole: change.nextRole }
              : u
          )
        );
        setUserBanner(
          `Updated ${change.user.fullName}'s role to ${ROLE_LABELS[change.nextRole]}.`
        );
      } else {
        await updateUserRoleAndStatus(change.user.uid, {
          department: change.nextDepartment,
        });
        setRemoteUserResults((prev) =>
          prev.map((u) =>
            u.uid === change.user.uid
              ? { ...u, department: change.nextDepartment }
              : u
          )
        );
        setUserBanner(
          `Moved ${change.user.fullName} to ${change.nextDepartment}.`
        );
      }
      setPendingUserChange(null);
      scheduleBannerClear(setUserBanner, 4000);
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : change.kind === 'role'
            ? 'Unable to update user role.'
            : 'Unable to update user department.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSuspend = async (user: AppUser) => {
    setAdminError(null);
    setUserError(null);
    if (user.status !== 'suspended') {
      setBlockTarget(user);
      setBlockReasonInput('');
      setBlockError(null);
      return;
    }
    setBusyId(user.uid);
    try {
      await updateUserRoleAndStatus(user.uid, { status: 'approved' });
      setUserBanner(`Reactivated ${user.fullName}.`);
      scheduleBannerClear(setUserBanner, 4000);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to update user status.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmBlock = async () => {
    if (!blockTarget || blockTarget.uid === currentUser.uid) return;
    const target = blockTarget;
    if (blockReasonInput.trim().length < 3) {
      setBlockError('Give a reason for blocking this account.');
      return;
    }
    setAdminError(null);
    setUserError(null);
    setBlockError(null);
    setBusyId(target.uid);
    try {
      if (isAdminUser(target)) {
        const allowed = await ensureNotLastAdmin(target, 'suspend');
        if (!allowed) {
          setBlockError('Cannot block the last remaining admin. Promote another admin first.');
          return;
        }
      }
      await adminBlockAccount(target.uid, blockReasonInput);
      setRemoteUserResults((prev) =>
        prev.map((u) =>
          u.uid === target.uid
            ? { ...u, status: 'suspended', rejectionReason: blockReasonInput.trim() }
            : u
        )
      );
      setBlockTarget(null);
      setBlockReasonInput('');
      setBlockError(null);
      setUserBanner(`Blocked ${target.fullName}. Their sessions were signed out.`);
      scheduleBannerClear(setUserBanner, 4000);
    } catch (err) {
      setBlockError(
        err instanceof Error ? err.message : 'Unable to block this account.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSendPasswordReset = async (user: AppUser) => {
    if (resetBusyId) return;
    setAdminError(null);
    setUserError(null);
    setResetBusyId(user.uid);
    try {
      await sendAdminPasswordReset(user.uid);
      setUserBanner(`Password reset email sent to ${user.fullName}.`);
      scheduleBannerClear(setUserBanner, 4000);
    } catch (err) {
      setUserError(
        err instanceof Error ? err.message : 'Unable to send the password reset email.'
      );
    } finally {
      setResetBusyId(null);
    }
  };

  const handleToggleFeatureFlag = async (flag: FeatureFlagRow) => {
    setFlagsError(null);
    setFlagBusyKey(flag.key);
    try {
      await setFeatureFlag(flag.key, !flag.enabled);
      const rows = await fetchFeatureFlags();
      applyFeatureFlags(rows);
      setFeatureFlags(withRegistryKeys(rows));
    } catch (err) {
      setFlagsError(
        err instanceof Error ? err.message : 'Unable to update feature flag.'
      );
    } finally {
      setFlagBusyKey(null);
    }
  };

  const handleToggleAlumniExempt = async (user: AppUser) => {
    if (!user.is_alumni || user.uid === currentUser.uid) return;
    const nextExempt = !user.is_exempt;
    setAdminError(null);
    setBusyId(user.uid);
    try {
      await adminSetAlumniExempt(user.uid, nextExempt);
      setRemoteUserResults((prev) =>
        prev.map((u) => (u.uid === user.uid ? { ...u, is_exempt: nextExempt } : u))
      );
      setUserBanner(
        nextExempt
          ? `${user.fullName} is now kept as a mentor (exempt from re-verification).`
          : `Removed mentor exemption for ${user.fullName}.`
      );
      scheduleBannerClear(setUserBanner, 4000);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to update alumni mentor exemption.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmExpireUser = async () => {
    if (!expireTarget || expireTarget.uid === currentUser.uid) return;
    const target = expireTarget;
    setAdminError(null);
    setBusyId(target.uid);
    try {
      await adminExpireUser(target.uid);
      const nowIso = new Date().toISOString();
      setRemoteUserResults((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, expires_at: nowIso } : u))
      );
      setExpireTarget(null);
      setUserBanner(`Expired Alumni account for ${target.fullName}.`);
      scheduleBannerClear(setUserBanner, 4000);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to expire alumni account.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReportedMessage = async (report: ModerationReport) => {
    setAdminError(null);
    setBusyId(report.id);
    try {
      await resolveReportDeleteMessage(report);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to delete reported message.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspendReportedUser = async (report: ModerationReport) => {
    setAdminError(null);
    setBusyId(report.id);
    try {
      await resolveReportSuspendUser(report);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to suspend reported user.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDismissReport = async (reportId: string) => {
    setAdminError(null);
    setBusyId(reportId);
    try {
      await dismissReport(reportId);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to dismiss report.');
    } finally {
      setBusyId(null);
    }
  };

  const openAddDepartment = () => {
    setEditingDept(null);
    setDeptNameInput('');
    setDeptFacultyInput(GSU_FACULTIES[0]);
    setCustomFacultyInput('');
    setDeptModalOpen(true);
  };

  const openEditDepartment = (dept: DepartmentItem) => {
    setEditingDept(dept);
    setDeptNameInput(dept.name);
    if (GSU_FACULTIES.includes(dept.faculty)) {
      setDeptFacultyInput(dept.faculty);
      setCustomFacultyInput('');
    } else {
      setDeptFacultyInput('__other__');
      setCustomFacultyInput(dept.faculty);
    }
    setDeptModalOpen(true);
  };

  const handleSaveDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    const faculty =
      deptFacultyInput === '__other__' ? customFacultyInput : deptFacultyInput;
    if (deptNameInput.trim().length < 2 || faculty.trim().length < 2) return;

    setAdminError(null);
    setDeptBusy(true);
    try {
      await saveDepartment({
        id: editingDept?.id,
        name: deptNameInput,
        faculty,
      });
      setDeptModalOpen(false);
      setDeptMessage(
        editingDept ? 'Department updated in directory.' : 'Department added to directory.'
      );
      scheduleBannerClear(setDeptMessage, 3500);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to save department.');
    } finally {
      setDeptBusy(false);
    }
  };

  const getDepartmentUserCount = async (deptName: string): Promise<number> => {
    const targetLower = deptName.trim().toLowerCase();
    const localIds = new Set<string>();
    [...allUsers, ...approvedUsers, ...pendingUsers].forEach((u) => {
      if (u.department.trim().toLowerCase() === targetLower) {
        localIds.add(u.uid);
      }
    });
    let remoteCount = 0;
    try {
      remoteCount = await countUsersInDepartment(deptName);
    } catch {
      // Fall back to known profiles if count query fails
    }
    return Math.max(localIds.size, remoteCount);
  };

  const handleRequestDeleteDepartment = async (dept: DepartmentItem) => {
    setAdminError(null);
    setDeptError(null);
    setBusyId(dept.id);
    try {
      const userCount = await getDepartmentUserCount(dept.name);
      if (userCount > 0) {
        const msg = `${userCount} ${userCount === 1 ? 'user is' : 'users are'} in ${dept.name} and must be moved first.`;
        setDeptError(msg);
        return;
      }
      setDeleteDeptTarget(dept);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteDepartment = async () => {
    if (!deleteDeptTarget) return;
    const dept = deleteDeptTarget;
    setAdminError(null);
    setDeptError(null);
    setBusyId(dept.id);
    try {
      const userCount = await getDepartmentUserCount(dept.name);
      if (userCount > 0) {
        const msg = `${userCount} ${userCount === 1 ? 'user is' : 'users are'} in ${dept.name} and must be moved first.`;
        setDeleteDeptTarget(null);
        setDeptError(msg);
        return;
      }
      await deleteDepartment(dept.id);
      setDeleteDeptTarget(null);
      setDeptMessage(`Removed "${dept.name}" from directory.`);
      scheduleBannerClear(setDeptMessage, 3500);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to delete department.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {adminError && (
        <div
          role="alert"
          className="rounded-2xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 px-4 py-2.5 text-xs text-danger flex items-center justify-between gap-2"
        >
          <span>{adminError}</span>
          <button
            type="button"
            onClick={() => setAdminError(null)}
            aria-label="Dismiss admin error"
            className="-my-1.5 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-danger hover:text-danger-line cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="space-y-2">
        <Tabs<AdminSubTab>
          label="Admin sections"
          value={subTab}
          onChange={setSubTab}
          tabs={adminTabs}
        />
        {currentUser.role==='class_rep' && (
          <div className="space-y-2">
            <Button type="button" variant="secondary" onClick={issueInvite}>
              Generate a 7-day department invite (replaces previous link)
            </Button>
            {inviteLink && (
              <input
                aria-label="Share this registration link"
                readOnly
                value={inviteLink}
                onFocus={(e) => e.target.select()}
                className="w-full min-h-[44px] px-3.5 rounded-full border border-line bg-sunken text-sm text-ink font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              />
            )}
          </div>
        )}
        {canDecide && inviteLink && (
          <input
            readOnly
            aria-label="New registration link"
            value={inviteLink}
            onFocus={(e) => e.target.select()}
            className="w-full min-h-[44px] px-3.5 rounded-full border border-line bg-sunken text-sm text-ink font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          />
        )}
        {cohortNotice && <p role="status">{cohortNotice}</p>}
        {!isAdmin && (
          <p className="text-xs text-ink-muted">
            Showing pending student sign-ups for {currentUser.department} (Lecturer requests require an Admin)
          </p>
        )}
      </div>

      {subTab === 'crashes' && isFounder && <CrashLogPanel />}

      {/* Pending Sign-ups */}
      {subTab === 'pending' && (
        <>
          {scopedPending.length > 0 && (
            <div className="space-y-2.5 rounded-[28px] border border-line bg-surface p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Field label="Search pending sign-ups" htmlFor="pending-search" hideLabel className="flex-1">
                  <Input
                    id="pending-search"
                    type="search"
                    value={pendingQuery}
                    leadingIcon={Search}
                    placeholder="Search sign-ups"
                    onChange={(e) => setPendingQuery(e.target.value)}
                  />
                </Field>
                <Field label="Sort by" htmlFor="pending-sort" hideLabel>
                  <Select
                    id="pending-sort"
                    value={pendingSort}
                    onChange={(e) => setPendingSort(e.target.value as PendingSort)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="name">Name A–Z</option>
                    <option value="department">Department A–Z</option>
                  </Select>
                </Field>
              </div>

              <ChipRow label="Filter pending sign-ups">
                {pendingFilterOptions.map((option) => (
                  <Chip
                    key={option.key}
                    active={pendingFilter === option.key}
                    count={option.count}
                    onClick={() => setPendingFilter(option.key)}
                  >
                    {option.label}
                  </Chip>
                ))}
                {pendingFilter !== 'all' && (
                  <Chip
                    onClick={() => setPendingFilter('all')}
                    label="Clear filter"
                  >
                    Clear filter
                  </Chip>
                )}
              </ChipRow>

              <p className="text-xs text-ink-muted tabular-nums">
                Showing {visiblePending.length} of {pendingSummary.total}
                {pendingSummary.oldestWaitingHours !== null &&
                  ` · oldest waiting ${pendingSummary.oldestWaitingHours}h`}
              </p>
            </div>
          )}

          {scopedPending.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title="All caught up"
              body="There are no pending account registrations waiting for approval."
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSubTab('users')}
              >
                Review approved accounts
              </Button>
            </EmptyState>
          ) : visiblePending.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matches"
              body="No pending sign-ups match this search or filter."
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPendingQuery('');
                  setPendingFilter('all');
                }}
              >
                Clear search and filters
              </Button>
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visiblePending.map((user) => {
                const isLecturerReq =
                  user.requestedRole === 'lecturer' || user.accountType === 'staff';
                const selectedRole =
                  pendingRoleMap[user.uid] || getDefaultApprovalRole(user);

                return (
                  <Card key={user.uid} className="overflow-hidden !p-0">
                    {/* A todo strip: every unverified sign-up reads as work waiting. */}
                    <div className="flex items-center justify-between gap-2 border-b border-line bg-warn-bg/60 px-4 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-warn">
                        <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden="true" />
                        Awaiting review
                      </span>
                      <span className="text-[12px] font-semibold text-ink-muted">
                        {formatDateTime(user.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-start gap-3 p-4 pb-0">
                      <UserAvatar
                        name={user.fullName}
                        photoURL={user.photoURL}
                        avatarId={user.avatarId}
                        size="lg"
                        roundedClass="rounded-2xl"
                        fallbackClassName={
                          isLecturerReq
                            ? 'bg-info-bg dark:bg-info-bg/60 text-info'
                            : 'bg-warn-bg dark:bg-warn-bg/60 text-warn'
                        }
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3
                            className="text-sm font-bold text-ink truncate"
                            title={user.fullName}
                          >
                            {user.fullName}
                          </h3>
                          <Badge tone={isLecturerReq ? 'info' : 'neutral'} className="shrink-0">
                            {user.invited && 'Rep invite · '}Requested: {isLecturerReq ? 'Lecturer' : 'Student'}
                          </Badge>
                        </div>

                        <p className="text-xs text-ink-body dark:text-ink-soft">
                          <span className="text-ink-muted">
                            {user.accountType === 'staff' ? 'Staff ID: ' : 'Matric Number: '}
                          </span>
                          <span className="font-mono text-ink dark:text-ink-soft">{user.idNumber}</span>
                        </p>

                        <p className="text-xs text-ink-body dark:text-ink-soft">
                          <span className="text-ink-muted">
                            {user.accountType === 'staff' ? 'Dept / Office: ' : 'Department: '}
                          </span>
                          <span className="font-medium text-ink dark:text-ink-soft">{user.department}</span>
                          <span aria-hidden="true"> · </span>
                          <span>
                            {formatLevelLabel(user.level, user.is_alumni)}
                          </span>
                        </p>

                        <p
                          className="text-[12px] font-mono text-ink-muted truncate"
                          title={user.email || undefined}
                        >
                          {user.email || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 p-4">
                    {!isLecturerReq && <><p className="text-[12px] font-semibold text-ink-soft">Student requested {formatLevelLabel(user.level, user.is_alumni)}</p>{cohortPicker(user)}</>}
                    {isAdmin && (
                      <div className="flex items-center justify-between gap-3 bg-sunken rounded-2xl px-3.5 py-2 border border-line dark:border-line/80">
                        <label
                          htmlFor={`approve-role-${user.uid}`}
                          className="text-xs font-semibold text-ink-body dark:text-ink-soft whitespace-nowrap"
                        >
                          Assign Role
                        </label>
                        <Select
                          id={`approve-role-${user.uid}`}
                          aria-label={`Assign role for ${user.fullName}`}
                          value={selectedRole}
                          disabled={busyId === user.uid}
                          className="w-auto"
                          onChange={(e) =>
                            setPendingRoleMap((prev) => ({
                              ...prev,
                              [user.uid]: e.target.value as UserRole,
                            }))
                          }
                        >
                          {ASSIGNABLE_USER_ROLES.map((roleKey) => (
                            <option key={roleKey} value={roleKey}>
                              {ROLE_LABELS[roleKey]}
                            </option>
                          ))}
                        </Select>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-sunken px-3 py-2">
                      <span className="min-w-0">
                        <span className="block text-[12px] font-semibold uppercase tracking-[0.07em] text-ink-muted">
                          Evidence
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] font-semibold text-ink-soft">
                          {user.proofMethod
                            ? <>{user.proofMethod}{user.proofDetail && ` · ${user.proofDetail}`}</>
                            : 'No proof uploaded yet'}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-semibold uppercase tracking-[0.05em] ${
                          user.proofMethod
                            ? 'bg-success-bg text-success'
                            : 'bg-warn-bg text-warn'
                        }`}
                      >
                        {user.proofMethod ? 'Provided' : 'Missing'}
                      </span>
                    </div>
                    {!!user.proofMethod && ['Uploaded document','Staff ID photo'].includes(user.proofMethod) && (
                      <Button
                        type="button"
                        variant="secondary"
                        full
                        onClick={() => handleOpenIdCardPreview(user)}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View verification proof</span>
                      </Button>
                    )}
                    {!user.proofMethod && (
                      <div className="rounded-2xl border border-dashed border-line dark:border-line/80 px-3.5 py-2.5 space-y-2">
                        <p
                          className={`text-[12px] ${
                            nudgeState[user.uid]?.status === 'error' ? 'text-danger' : 'text-ink-muted'
                          }`}
                        >
                          {reminderNote(user)}
                          {' '}You can still approve if their details check out.
                        </p>
                        <Button
                          type="button"
                          variant="secondary"
                          full
                          loading={nudgeState[user.uid]?.status === 'sending'}
                          loadingLabel="Sending reminder…"
                          disabled={busyId === user.uid || nudgeState[user.uid]?.status === 'sending'}
                          onClick={() => void handleNudge(user)}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Send reminder</span>
                        </Button>
                      </div>
                    )}

                    {decisionMessage?.uid === user.uid && (
                      <Alert variant={decisionMessage.error ? 'error' : 'success'}>
                        {decisionMessage.text}
                      </Alert>
                    )}
                    {confirmId === user.uid ? (
                      <div className="rounded-xl border border-success-line dark:border-success-line/70 p-3 space-y-2">
                        {!isLecturerReq && levelDifference(user.level,selectedLevel(user)) && (
                          <p className="text-sm font-medium text-warn">
                            {levelDifference(user.level,selectedLevel(user))}
                          </p>
                        )}
                        <p className="font-semibold">
                          Approve {user.fullName} as {isLecturerReq ? 'staff' : selectedLevel(user)}?
                        </p>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            loading={busyId === user.uid}
                            loadingLabel="Approving…"
                            disabled={!!busyId && busyId !== user.uid}
                            onClick={() => void handleDecision(user, 'approved')}
                          >
                            Confirm
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={busyId === user.uid}
                            onClick={() => setConfirmId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="danger"
                          full
                          disabled={!!busyId && busyId !== user.uid}
                          onClick={() => {
                            setRejectTarget(user);
                            setRejectionReasonInput('');
                          }}
                        >
                          <X className="w-4 h-4" />
                          <span>Reject</span>
                        </Button>
                        <Button
                          type="button"
                          full
                          disabled={!!busyId && busyId !== user.uid}
                          onClick={() => {
                            setCohortNotice('');
                            if (!isLecturerReq && !selectedLevel(user)) {
                              setDecisionMessage({uid:user.uid, text:chooseLevelMessage, error:true});
                              return;
                            }
                            setDecisionMessage(null);
                            setConfirmId(user.uid);
                          }}
                        >
                          <Check className="w-4 h-4" />
                          <span>Approve</span>
                        </Button>
                      </div>
                    )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
          {hasMorePendingUsers && onLoadMore && (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                loading={loadingMore}
                loadingLabel="Loading…"
                onClick={() => onLoadMore('hasMorePendingUsers')}
              >
                Load more pending accounts
              </Button>
            </div>
          )}
        </>
      )}

      {/* Reports Queue */}
      {subTab === 'reports' && (
        <>
          {reports.length === 0 ? (
            <EmptyState
              icon={Flag}
              title="No reports"
              body="Reported messages from chats will appear here for moderation review."
            />
          ) : (
            <div className="space-y-3">
              {reports.map((report) => {
                const isOpen = report.status === 'open';
                return (
                  <div
                    key={report.id}
                    className="rounded-[28px] border border-line bg-surface p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-ink">
                            {report.reason}
                          </span>
                          <span aria-hidden="true" className="text-ink-3">·</span>
                          <span className="text-xs text-ink-body dark:text-ink-soft">{report.chatName}</span>
                          <span aria-hidden="true" className="text-ink-3">·</span>
                          <span className="text-xs text-ink-muted font-mono tabular-nums">
                            {formatDateTime(report.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-ink-muted">
                          {report.targetKind === 'conversation' ? 'Target' : report.targetKind === 'member' ? 'Member' : 'Sender'}: <span className="font-semibold text-ink dark:text-ink-soft">{report.reportedUserName}</span>
                          {' · '}
                          Reported by: <span className="font-medium text-ink-soft">{report.reporterName}</span>
                        </p>
                      </div>

                      <span
                        className={`text-xs font-semibold capitalize shrink-0 ${
                          isOpen
                            ? 'text-warn'
                            : report.status === 'resolved'
                              ? 'text-brand'
                              : 'text-ink-muted'
                        }`}
                      >
                        {report.status}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-sunken border border-line dark:border-line/80 p-3.5 text-sm text-ink dark:text-ink-soft whitespace-pre-wrap">
                      {report.messageText}
                    </div>

                    {report.details && (
                      <p className="text-xs text-ink-body dark:text-ink-soft">
                        Note: {report.details}
                      </p>
                    )}

                    {isOpen ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {report.messageId && (!report.targetKind || report.targetKind === 'message') && <button
                          type="button"
                          disabled={busyId === report.id}
                          onClick={() => handleDeleteReportedMessage(report)}
                          className="min-h-[44px] px-3.5 rounded-full bg-warn-bg dark:bg-warn-bg/60 hover:bg-warn-line hover:bg-warn/60 text-warn text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete Message</span>
                        </button>}
                        {report.reportedUserId && report.targetKind !== 'conversation' && report.reportedUserId !== currentUser.uid && (
                          <button
                            type="button"
                            disabled={busyId === report.id}
                            onClick={() => handleSuspendReportedUser(report)}
                            className="min-h-[44px] px-3.5 rounded-full bg-danger hover:bg-danger text-danger-on text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Ban className="w-4 h-4" />
                            <span>Suspend User</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === report.id}
                          onClick={() => handleDismissReport(report.id)}
                          className="min-h-[44px] px-3.5 rounded-full border border-line hover:bg-sunken text-ink-soft text-[13px] font-semibold cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-ink-muted">
                        Resolution: <span className="font-medium text-ink-soft">{report.resolutionAction.replace('_', ' ')}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {hasMoreReports && onLoadMore && (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                loading={loadingMore}
                loadingLabel="Loading…"
                onClick={() => onLoadMore('hasMoreReports')}
              >
                Load more reports
              </Button>
            </div>
          )}
        </>
      )}

      {/* Users & Roles */}
      {subTab === 'users' && (
        <div className="space-y-3">
          <div className="glass-panel p-3">
            <div className="relative">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users"
                className="w-full min-h-[44px] pl-10 pr-10 rounded-full border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
              />
              {userSearch && (
                <button
                  type="button"
                  onClick={() => setUserSearch('')}
                  aria-label="Clear user search"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink-soft absolute right-0 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {userBanner && (
            <div className="rounded-2xl bg-brand-subtle dark:bg-brand-subtle/60 border border-success-line dark:border-success-line/70 px-4 py-2.5 text-xs text-brand font-medium">
              {userBanner}
            </div>
          )}

          {userError && (
            <div
              role="alert"
              className="rounded-2xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 px-4 py-2.5 text-xs text-danger font-medium flex items-center justify-between gap-2"
            >
              <span>{userError}</span>
              <button
                type="button"
                onClick={() => setUserError(null)}
                aria-label="Dismiss user error"
                className="-my-1.5 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-danger hover:text-danger-line cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {filteredAllUsers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No matching users"
              body={
                userSearch.trim()
                  ? `No campus members matched "${userSearch.trim()}".`
                  : 'No user accounts have loaded yet.'
              }
            >
              {userSearch.trim() && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setUserSearch('')}
                >
                  Clear search
                </Button>
              )}
            </EmptyState>
          ) : (
          <div className="space-y-2.5">
            {filteredAllUsers.map((user) => {
              const isSelf = user.uid === currentUser.uid;
              const isSuspended = user.status === 'suspended';
              const expired = isUserExpired(user);
              const verifyPending = isUserVerifyPending(user);
              return (
                <div
                  key={user.uid}
                  className="glass-panel p-4 flex flex-col gap-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-ink">
                          {user.fullName}
                        </span>
                        <RoleBadge role={user.role} showStudent />
                        {user.is_alumni && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[12px] font-semibold bg-info-bg dark:bg-info-bg/60 text-info border border-info-line/70 dark:border-info/70">
                            <Award className="w-3 h-3" />
                            <span>Alumni</span>
                          </span>
                        )}
                        {user.is_alumni && user.is_exempt && !expired && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[12px] font-semibold bg-brand-subtle dark:bg-brand-subtle/60 text-brand border border-success-line/70">
                            Exempt
                          </span>
                        )}
                        {verifyPending && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[12px] font-semibold bg-warn-bg dark:bg-warn-bg/60 text-warn border border-warn-line/70 dark:border-warn/70">
                            Verify pending
                          </span>
                        )}
                        {expired && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[12px] font-semibold bg-danger-bg dark:bg-danger-bg/60 text-danger border border-danger-line/70 dark:border-danger/70">
                            Expired
                          </span>
                        )}
                        {isSuspended && (
                          <span className="text-xs font-semibold text-danger">
                            Suspended
                          </span>
                        )}
                        {user.status === 'rejected' && (
                          <span className="text-xs font-semibold text-ink-muted">
                            Rejected
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ink-muted mt-0.5">
                        <span className="font-mono">{user.idNumber}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{user.department}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatCompactLevelLabel(user.level, user.is_alumni)}</span>
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        <span>Signed up {user.createdAt ? formatDateTime(user.createdAt) : 'Unknown'}</span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          Last login{' '}
                          {lastLogins[user.uid]
                            ? formatDateTime(lastLogins[user.uid])
                            : Object.prototype.hasOwnProperty.call(lastLogins, user.uid)
                              ? 'Never'
                              : lastLoginsError
                                ? 'Unavailable'
                                : 'Loading…'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {canDecide && !isSelf && (
                        caseId !== user.uid ? (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => {
                              setCaseId(user.uid);
                              setCaseReason('');
                              setCaseStatus('pending');
                            }}
                          >
                            Review decision
                          </Button>
                        ) : (
                          <div className="space-y-2 w-full">
                            <Field label={`Decision for ${user.fullName}`}>
                              <Select
                                value={caseStatus}
                                onChange={(e) => setCaseStatus(e.target.value)}
                              >
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                                <option value="suspended">Suspended</option>
                              </Select>
                            </Field>
                            <Field label="Decision reason" hint="Shown to the student.">
                              <Input
                                placeholder="Decision reason"
                                maxLength={500}
                                value={caseReason}
                                onChange={(e) => setCaseReason(e.target.value)}
                              />
                            </Field>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                loading={busyId === caseId}
                                disabled={!caseReason.trim()}
                                onClick={decideCase}
                              >
                                Record decision
                              </Button>
                              <Button type="button" variant="ghost" onClick={() => setCaseId('')}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )
                      )}
                      {canDecide && user.role==='class_rep' && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={async () => {
                            const { data, error } = await supabase.rpc('manage_rep_invite', {
                              rep_id: user.uid,
                            });
                            if (error) setAdminError(error.message);
                            else {
                              const link = new URL('/', location.origin);
                              link.searchParams.set('invite', data);
                              setInviteLink(link.href);
                            }
                          }}
                        >
                          Replace department invite
                        </Button>
                      )}
                      {isAdmin && user.role==='class_rep' && cohortPicker(user, true)}
                      <SheetPicker
                        label={`Change department for ${user.fullName}`}
                        value={user.department}
                        disabled={busyId === user.uid}
                        className="w-auto max-w-full"
                        buttonClassName="px-3 text-[13px] font-medium"
                        options={[
                          ...(!departments.some((d) => d.name === user.department)
                            ? [{ value: user.department, label: user.department }]
                            : []),
                          ...departments.map((dept) => ({ value: dept.name, label: dept.name })),
                        ]}
                        onChange={(next) => handleRequestDepartmentChange(user, next)}
                      />

                      <SheetPicker
                        label={`Assign role for ${user.fullName}`}
                        value={user.role}
                        disabled={busyId === user.uid || isSelf || user.role === 'founder'}
                        className="w-auto"
                        buttonClassName="px-3 text-[13px]"
                        options={[
                          ...(user.role === 'founder'
                            ? [{ value: 'founder', label: 'Founder' }]
                            : []),
                          ...ASSIGNABLE_USER_ROLES.map((roleKey) => ({
                            value: roleKey,
                            label: ROLE_LABELS[roleKey],
                          })),
                        ]}
                        onChange={(next) => handleRequestRoleChange(user, next as UserRole)}
                      />

                      {!isSelf && (
                        <button
                          type="button"
                          disabled={busyId === user.uid || resetBusyId === user.uid}
                          onClick={() => void handleSendPasswordReset(user)}
                          className="min-h-[44px] px-3 rounded-full border border-line text-xs font-semibold text-ink-soft hover:bg-sunken inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <KeyRound className="w-4 h-4" />
                          <span>{resetBusyId === user.uid ? 'Sending…' : 'Send password reset'}</span>
                        </button>
                      )}

                      {!isSelf && (
                        <button
                          type="button"
                          disabled={busyId === user.uid}
                          onClick={() => handleToggleSuspend(user)}
                          className={`min-h-[44px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            isSuspended
                              ? 'bg-brand-subtle dark:bg-brand-subtle/60 text-brand hover:bg-brand-subtle dark:hover:bg-brand-subtle/60'
                              : 'bg-danger-bg dark:bg-danger-bg/50 text-danger hover:bg-danger-line hover:bg-danger/60'
                          }`}
                        >
                          {isSuspended ? (
                            <>
                              <ShieldCheck className="w-4 h-4" />
                              <span>Reactivate</span>
                            </>
                          ) : (
                            <>
                              <UserX className="w-4 h-4" />
                              <span>Block</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {user.is_alumni && !isSelf && (
                    <div className="pt-2.5 border-t border-line flex flex-wrap items-center justify-between gap-2.5">
                      <label className="inline-flex items-center gap-2.5 text-[13px] font-medium text-ink-soft cursor-pointer select-none">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(user.is_exempt)}
                          aria-label={`Keep ${user.fullName} as mentor (exempt)`}
                          disabled={busyId === user.uid}
                          onClick={() => {
                            haptic('light');
                            handleToggleAlumniExempt(user);
                          }}
                          className="-my-2.5 -mr-2 grid h-11 w-12 shrink-0 cursor-pointer place-items-center rounded-full disabled:opacity-60"
                        >
                          <span
                            aria-hidden="true"
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              user.is_exempt
                                ? 'bg-brand border-brand'
                                : 'glass-toggle border-line'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-resting transition-transform ${
                                user.is_exempt ? 'translate-x-5.5' : 'translate-x-1'
                              }`}
                            />
                          </span>
                        </button>
                        <span>Keep as mentor (exempt)</span>
                      </label>

                      {!expired && (
                        <button
                          type="button"
                          disabled={busyId === user.uid}
                          onClick={() => setExpireTarget(user)}
                          className="min-h-[44px] px-3 rounded-full border border-danger-line dark:border-danger/70 bg-danger-bg/70 dark:bg-danger-bg/40 hover:bg-danger-line hover:bg-danger/50 text-danger text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Expire account</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          )}
          {hasMoreAllUsers && onLoadMore && (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                loading={loadingMore}
                loadingLabel="Loading…"
                onClick={() => onLoadMore('hasMoreAllUsers')}
              >
                Load more users
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Groups Directory & Creation */}
      {subTab === 'groups' && (
        <div className="space-y-3">
          <div className="rounded-[28px] border border-line bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={groupSearch}
                onChange={(e) => setGroupSearch(e.target.value)}
                placeholder="Search groups"
                className="w-full min-h-[44px] pl-10 pr-10 rounded-full border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
              />
              {groupSearch && (
                <button
                  type="button"
                  onClick={() => setGroupSearch('')}
                  aria-label="Clear group search"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink-soft absolute right-0 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCreateGroupOpen(true)}
                className="min-h-[44px] px-4 rounded-full bg-brand hover:bg-brand-strong text-on-brand text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Group</span>
              </button>
            </div>
          </div>

          {groupBanner && (
            <div className="rounded-2xl bg-brand-subtle dark:bg-brand-subtle/60 border border-success-line dark:border-success-line/70 px-4 py-2.5 text-xs text-brand font-medium">
              {groupBanner}
            </div>
          )}

          {filteredGroups.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No groups yet"
              body="Department and General groups are provisioned automatically, or create a custom group."
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateGroupOpen(true)}
              >
                Create a group
              </Button>
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredGroups.map((group) => {
                const scopeLabel =
                  group.type === 'general'
                    ? 'Campus-wide general group'
                    : group.type === 'department'
                      ? `${group.department}${group.level ? ` · ${formatLevelLabel(group.level)}` : ' · All levels'}`
                      : group.accessKey === 'invited'
                        ? 'Custom · Invite-only'
                        : group.accessKey?.startsWith('deptLevel:')
                          ? `Custom · ${group.department} (${group.level ? formatLevelLabel(group.level) : 'All'})`
                          : group.accessKey?.startsWith('dept:')
                            ? `Custom · ${group.department}`
                            : 'Custom · All GSU';

                return (
                  <div
                    key={group.id}
                    className="glass-panel p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">
                        {group.name}
                      </p>
                      <p className="text-xs text-ink-muted truncate mt-0.5">
                        {scopeLabel}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {onOpenGroup && (
                        <button
                          type="button"
                          onClick={() => onOpenGroup(group.id)}
                          aria-label={`Open ${group.name}`}
                          className="min-h-[44px] px-3 rounded-full bg-brand-subtle dark:bg-brand-subtle/60 hover:bg-brand-subtle dark:hover:bg-brand-subtle/60 text-brand text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                      )}
                      {group.type === 'custom' && confirmDeleteGroupId !== group.id && (
                        <button
                          type="button"
                          disabled={busyId === group.id}
                          onClick={() => setConfirmDeleteGroupId(group.id)}
                          aria-label={`Delete ${group.name}`}
                          className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:text-danger hover:bg-danger-bg hover:bg-danger-bg/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      {group.type === 'custom' && confirmDeleteGroupId === group.id && (
                        <div className="inline-flex items-center gap-1 rounded-full bg-danger-bg dark:bg-danger-bg/60 border border-danger-line dark:border-danger/70 p-1">
                          <button
                            type="button"
                            disabled={busyId === group.id}
                            onClick={() => handleDeleteGroup(group)}
                            className="min-h-[44px] px-2.5 rounded-full bg-danger hover:bg-danger disabled:opacity-60 text-danger-on text-[12px] font-semibold cursor-pointer"
                          >
                            {busyId === group.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === group.id}
                            onClick={() => setConfirmDeleteGroupId(null)}
                            className="min-h-[44px] px-2 rounded-full text-ink-body dark:text-ink-soft hover:bg-white dark:hover:bg-sunken text-[12px] font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Departments Directory (Admins only) */}
      {isAdmin && subTab === 'departments' && (
        <div className="space-y-3">
          <div className="rounded-[28px] border border-line bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                placeholder="Search departments"
                className="w-full min-h-[44px] pl-10 pr-10 rounded-full border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
              />
              {deptSearch && (
                <button
                  type="button"
                  onClick={() => setDeptSearch('')}
                  aria-label="Clear department search"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink-soft absolute right-0 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openAddDepartment}
                className="min-h-[44px] px-4 rounded-full bg-brand hover:bg-brand-strong text-on-brand text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Department</span>
              </button>
            </div>
          </div>

          {deptMessage && (
            <div className="rounded-2xl bg-brand-subtle dark:bg-brand-subtle/60 border border-success-line dark:border-success-line/70 px-4 py-2.5 text-xs text-brand font-medium">
              {deptMessage}
            </div>
          )}

          {deptError && (
            <div
              role="alert"
              className="rounded-2xl bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 px-4 py-2.5 text-xs text-danger font-medium flex items-center justify-between gap-2"
            >
              <span>{deptError}</span>
              <button
                type="button"
                onClick={() => setDeptError(null)}
                aria-label="Dismiss department error"
                className="-my-1.5 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-danger hover:text-danger-line cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {filteredDepartments.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No departments found"
              body="Add a new department or adjust your search filter."
            >
              {deptSearch.trim() && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeptSearch('')}
                >
                  Clear search
                </Button>
              )}
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredDepartments.map((dept) => (
                <div
                  key={dept.id}
                  className="glass-panel p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink truncate">
                      {dept.name}
                    </p>
                    <p className="text-xs text-ink-muted truncate mt-0.5">
                      {formatFacultyLabel(dept.faculty)}
                    </p>
                  </div>

                  {isDepartmentDirectorySeeded && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditDepartment(dept)}
                        aria-label={`Edit ${dept.name}`}
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:text-brand hover:bg-brand-subtle dark:hover:bg-brand-subtle/60 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dept.id}
                        onClick={() => handleRequestDeleteDepartment(dept)}
                        aria-label={`Delete ${dept.name}`}
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:text-danger hover:bg-danger-bg hover:bg-danger-bg/40 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Auth Domain Settings (Admins only) */}
      {isAdmin && subTab === 'roles' && (
        <RolesView
          currentUser={currentUser}
          candidates={approvedUsers}
          onGrantsChanged={onGrantsChanged}
        />
      )}

      {isAdmin && subTab === 'settings' && (
        <div className="rounded-[28px] border border-line bg-surface p-6 max-w-xl space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-subtle dark:bg-brand-subtle/60 text-brand flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">
                University Email Domain
              </h3>
              <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                Optional GSU email domain suggested during sign-up (e.g., for signing in with campus email). Student submissions go to authorised reviewers. Only admins decide lecturer and staff applications. This suggestion does not change the staff email domain used for verification.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveEmailDomain} className="space-y-3">
            <div>
              <label htmlFor="allowedDomainInput" className="block text-xs font-semibold text-ink-soft mb-1.5">
                Email Domain
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono text-ink-muted select-none">@</span>
                <input
                  id="allowedDomainInput"
                  type="text"
                  required
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  placeholder="gsu.edu.ng"
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-full border border-line bg-sunken/70 dark:bg-sunken/80 text-sm font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={domainBusy}
              className="w-full sm:w-auto min-h-[44px] px-5 rounded-full bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-[13px] font-semibold cursor-pointer"
            >
              {domainBusy ? 'Saving...' : 'Save Domain'}
            </button>

            {domainMessage && (
              <div
                role="status"
                className={`rounded-2xl px-3.5 py-2.5 text-xs font-medium ${
                  domainMessage.type === 'ok'
                    ? 'bg-brand-subtle dark:bg-brand-subtle/60 border border-success-line dark:border-success-line/70 text-brand'
                    : 'bg-danger-bg dark:bg-danger-bg/50 border border-danger-line dark:border-danger/70 text-danger'
                }`}
              >
                {domainMessage.text}
              </div>
            )}
          </form>
        </div>
      )}

      {isAdmin && subTab === 'features' && (
        <div className="space-y-3">
          <div className="rounded-[28px] border border-line bg-surface p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-brand-subtle dark:bg-brand-subtle/60 text-brand flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">Feature switches</h3>
                <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                  Turn a feature off to stop new use. Existing content stays. Changes are logged.
                </p>
              </div>
            </div>
          </div>

          {flagsError && (
            <Alert variant="error" onDismiss={() => setFlagsError(null)}>
              {flagsError}
            </Alert>
          )}

          {flagsLoading && featureFlags.length === 0 ? (
            <p className="text-xs text-ink-muted">Loading feature switches…</p>
          ) : flagsError && featureFlags.length === 0 ? (
            <div className="flex justify-start">
              <button
                type="button"
                onClick={() => setFlagsReload((n) => n + 1)}
                className="min-h-[44px] rounded-full border border-line px-4 text-[13px] font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
              >
                Try again
              </button>
            </div>
          ) : featureFlags.length === 0 ? (
            <EmptyState
              icon={SlidersHorizontal}
              title="No feature switches"
              body="No feature switches are available right now."
            />
          ) : (
            <div className="space-y-2.5">
              {featureFlags.map((flag) => (
                <div
                  key={flag.key}
                  className="glass-panel p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink">{flag.label}</p>
                    {flag.description && <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{flag.description}</p>}
                    <p className="text-[12px] text-ink-muted mt-1">
                      {flagBusyKey === flag.key
                        ? 'Saving…'
                        : flag.enabled
                          ? 'On'
                          : 'Off'}
                      {flag.updated_at && flag.updated_by_name
                        ? ` · last changed by ${flag.updated_by_name} on ${formatDateTime(flag.updated_at)}`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={flag.enabled}
                    aria-label={`${flag.enabled ? 'Turn off' : 'Turn on'} ${flag.label}`}
                    disabled={flagBusyKey === flag.key}
                    onClick={() => void handleToggleFeatureFlag(flag)}
                    className="-my-2.5 -mr-2 grid h-11 w-12 shrink-0 cursor-pointer place-items-center rounded-full disabled:opacity-60"
                  >
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        flag.enabled ? 'bg-brand border-brand' : 'glass-toggle border-line'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-resting transition-transform ${
                          flag.enabled ? 'translate-x-5.5' : 'translate-x-1'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isAdmin && subTab === 'audit' && (
        <div className="space-y-3">
          <div className="rounded-[28px] border border-line bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-brand-subtle dark:bg-brand-subtle/60 text-brand flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">Audit log</h3>
                <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                  Admin actions, newest first.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={auditLoading}
              onClick={() => setAuditReload((n) => n + 1)}
              className="min-h-[44px] px-4 rounded-full border border-line text-[13px] font-semibold text-ink-soft hover:bg-sunken cursor-pointer disabled:opacity-60 shrink-0"
            >
              {auditLoading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          {auditError && (
            <Alert variant="error" onDismiss={() => setAuditError(null)}>
              {auditError}
            </Alert>
          )}

          {auditLoading && auditRows.length === 0 ? (
            <p className="text-xs text-ink-muted">Loading audit log…</p>
          ) : auditError && auditRows.length === 0 ? (
            <div className="flex justify-start">
              <button
                type="button"
                onClick={() => setAuditReload((n) => n + 1)}
                className="min-h-[44px] rounded-full border border-line px-4 text-[13px] font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
              >
                Try again
              </button>
            </div>
          ) : auditRows.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No admin actions yet"
              body="Admin actions will appear here."
            />
          ) : (
            <div className="space-y-2">
              {auditRows.map((row) => {
                const detailText = auditDetailsText(row.details);
                return (
                  <div key={row.id} className="glass-panel p-3.5 space-y-1">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-ink">{auditActionLabel(row.action)}</p>
                      <span className="text-[12px] text-ink-muted">{formatDateTime(row.created_at)}</span>
                    </div>
                    <p className="text-xs text-ink-muted break-words">
                      {row.actor_name} ({row.actor_role.replace(/_/g, ' ')}) · {row.target_type.replace(/_/g, ' ')}
                    </p>
                    {detailText && (
                      <p className="text-xs text-ink-soft break-words">{detailText}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Department Modal */}
      {deptModalOpen && (
        <div className="scrim-soft flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="w-full sm:max-w-md glass-sheet gx-sheet-enter rounded-t-[40px] sm:rounded-[40px] p-6 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={deptModalTitleId}
          >
            <div className="flex items-center justify-between">
              <h3 id={deptModalTitleId} className="text-base font-bold text-ink">
                {editingDept ? 'Edit Department' : 'Add Department'}
              </h3>
              <button
                type="button"
                onClick={() => setDeptModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDepartment} className="space-y-3.5">
              <div>
                <label htmlFor="deptName" className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Department Name
                </label>
                <input
                  id="deptName"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={deptNameInput}
                  onChange={(e) => setDeptNameInput(e.target.value)}
                  placeholder="e.g. Science Laboratory Technology"
                  className="w-full min-h-[44px] px-3.5 rounded-full border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-ink-soft mb-1.5">
                  Faculty
                </span>
                <SheetPicker
                  id="deptFaculty"
                  label="Faculty"
                  value={deptFacultyInput}
                  options={[
                    ...GSU_FACULTIES.map((fac) => ({ value: fac, label: fac })),
                    { value: '__other__', label: 'Other Faculty…' },
                  ]}
                  onChange={(next) => setDeptFacultyInput(next)}
                />
              </div>

              {deptFacultyInput === '__other__' && (
                <div>
                  <label htmlFor="customFaculty" className="block text-xs font-semibold text-ink-soft mb-1.5">
                    Faculty Name
                  </label>
                  <input
                    id="customFaculty"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={customFacultyInput}
                    onChange={(e) => setCustomFacultyInput(e.target.value)}
                    placeholder="e.g. Environmental Sciences"
                    className="w-full min-h-[44px] px-3.5 rounded-full border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeptModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-full border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deptBusy}
                  className="flex-1 min-h-[44px] rounded-full bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold cursor-pointer"
                >
                  {deptBusy ? 'Saving...' : editingDept ? 'Save Changes' : 'Add Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {createGroupOpen && (
        <CreateGroupModal
          currentUser={currentUser}
          departments={departments}
          approvedUsers={approvedUsers}
          onClose={() => setCreateGroupOpen(false)}
          onCreated={(chatId) => {
            setCreateGroupOpen(false);
            setGroupBanner('Custom group created.');
            scheduleBannerClear(setGroupBanner, 4000);
            if (onOpenGroup) {
              onOpenGroup(chatId);
            }
          }}
        />
      )}

      {/* Rejection Confirmation Modal */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reject sign-up request"
          className="scrim-soft flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className="w-full sm:max-w-md glass-sheet gx-sheet-enter rounded-t-[40px] sm:rounded-[40px] p-6 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={rejectModalTitleId}
          >
            <div className="flex items-center justify-between">
              <h3 id={rejectModalTitleId} className="text-base font-bold text-ink">
                Reject Sign-up Request
              </h3>
              <button
                type="button"
                disabled={busyId === rejectTarget.uid}
                onClick={() => setRejectTarget(null)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-ink-body dark:text-ink-soft leading-relaxed">
              Are you sure you want to reject{' '}
              <span className="font-semibold text-ink">{rejectTarget.fullName}</span>{' '}
              ({rejectTarget.idNumber})? Give a reason they will see on their Awaiting Approval page:
            </p>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-ink-soft">Quick reason</span>
              <ChipRow label="Quick reason">
                {[
                  'Document unreadable',
                  rejectTarget.accountType === 'staff'
                    ? 'Name or staff ID does not match'
                    : 'Name or Matric Number does not match',
                  'Wrong level selected',
                ].map((v) => (
                  <Chip
                    key={v}
                    active={rejectionReasonInput === v}
                    onClick={() => setRejectionReasonInput(v)}
                  >
                    {v}
                  </Chip>
                ))}
              </ChipRow>
            </div>
            <textarea
              rows={3}
              maxLength={300}
              value={rejectionReasonInput}
              onChange={(e) => setRejectionReasonInput(e.target.value)}
              placeholder="Required reason (e.g. Matric Number could not be matched with department records.)"
              className="w-full p-3 rounded-xl border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
            />

            <p className="text-xs break-words">Applicant will see: {rejectionReasonInput.trim() || 'Add a reason above.'}</p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busyId === rejectTarget.uid}
                onClick={() => setRejectTarget(null)}
                className="flex-1 min-h-[44px] rounded-full border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === rejectTarget.uid || !rejectionReasonInput.trim()}
                onClick={() => handleDecision(rejectTarget, 'rejected', rejectionReasonInput)}
                className="flex-1 min-h-[44px] rounded-full bg-danger hover:bg-danger disabled:opacity-60 text-danger-on text-sm font-semibold cursor-pointer"
              >
                {busyId === rejectTarget.uid ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signed ID Card Preview Modal */}
      {idCardModal && (
        <div
          onClick={() => setIdCardModal(null)}
          className="scrim flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg glass-sheet rounded-[40px] p-5 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={idCardModalTitleId}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <IdCard className="w-5 h-5 text-brand shrink-0" />
                <div className="min-w-0">
                  <h3 id={idCardModalTitleId} className="text-sm font-bold text-ink truncate">
                    {idCardModal.user.fullName} · Verification proof
                  </h3>
                  <p className="text-xs font-mono text-ink-muted truncate">
                    {idCardModal.user.idNumber}
                  </p>
                  {idCardModal.fileName && <p className="text-sm break-words">{idCardModal.fileName}</p>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIdCardModal(null)}
                aria-label="Close verification preview"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-sunken border border-line/80 dark:border-line p-3 flex items-center justify-center min-h-[240px]">
              {idCardModal.loading ? (
                <p className="text-xs text-ink-muted">
                  Loading private verification file...
                </p>
              ) : idCardModal.error ? (
                <p className="text-xs text-danger text-center">
                  {idCardModal.error}
                </p>
              ) : idCardModal.url ? (
                idCardModal.isPdf ? (
                  <iframe
                    src={idCardModal.url}
                    title={idCardModal.fileName || "Verification document PDF"}
                    className="w-full h-[360px] rounded-xl border border-line"
                  />
                ) : (
                  <img
                    src={idCardModal.url}
                    alt={`Verification proof for ${idCardModal.user.fullName}`}
                    className="max-h-[420px] w-auto rounded-xl object-contain"
                  />
                )
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Expire Alumni Account Modal */}
      {expireTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm expire alumni account"
          className="scrim-soft flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className="w-full sm:max-w-md glass-sheet gx-sheet-enter rounded-t-[40px] sm:rounded-[40px] p-6 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={expireModalTitleId}
          >
            <div className="flex items-center justify-between">
              <h3 id={expireModalTitleId} className="text-base font-bold text-ink">
                Expire Alumni Account
              </h3>
              <button
                type="button"
                disabled={busyId === expireTarget.uid}
                onClick={() => setExpireTarget(null)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-ink-body dark:text-ink-soft leading-relaxed">
              Are you sure you want to expire the Alumni account for{' '}
              <span className="font-semibold text-ink">
                {expireTarget.fullName}
              </span>{' '}
              ({expireTarget.idNumber})? They will be signed out and locked out of GSU Connect with an Account expired notice.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={busyId === expireTarget.uid}
                onClick={() => setExpireTarget(null)}
                className="flex-1 min-h-[44px] rounded-full border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === expireTarget.uid}
                onClick={handleConfirmExpireUser}
                className="flex-1 min-h-[44px] rounded-full bg-danger hover:bg-danger disabled:opacity-60 text-danger-on text-sm font-semibold cursor-pointer"
              >
                {busyId === expireTarget.uid ? 'Expiring...' : 'Expire Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block Account Modal */}
      {blockTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Block account"
          className="scrim-soft flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className="w-full sm:max-w-md glass-sheet gx-sheet-enter rounded-t-[40px] sm:rounded-[40px] p-6 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={blockModalTitleId}
          >
            <div className="flex items-center justify-between">
              <h3 id={blockModalTitleId} className="text-base font-bold text-ink">
                Block account
              </h3>
              <button
                type="button"
                disabled={busyId === blockTarget.uid}
                onClick={() => {
                  setBlockTarget(null);
                  setBlockReasonInput('');
                  setBlockError(null);
                }}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-ink-body dark:text-ink-soft leading-relaxed">
              Block <span className="font-semibold text-ink">{blockTarget.fullName}</span>{' '}
              ({blockTarget.idNumber})? They are signed out at once and cannot use GSU Connect until you reactivate the account.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="blockReasonInput" className="block text-xs font-semibold text-ink-soft">
                Reason
              </label>
              <textarea
                id="blockReasonInput"
                rows={3}
                maxLength={500}
                value={blockReasonInput}
                onChange={(e) => {
                  setBlockReasonInput(e.target.value);
                  if (blockError) setBlockError(null);
                }}
                aria-invalid={Boolean(blockError)}
                aria-describedby={blockError ? 'blockReasonError' : undefined}
                placeholder="Shown to the account holder."
                className="w-full p-3 rounded-xl border border-line bg-sunken/70 dark:bg-sunken/80 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-white dark:focus:bg-sunken focus:border-brand"
              />
            </div>

            {blockError && (
              <p id="blockReasonError" role="alert" className="rounded-[14px] bg-danger-bg px-3 py-2 text-[13px] font-medium text-danger">
                {blockError}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                disabled={busyId === blockTarget.uid}
                onClick={() => {
                  setBlockTarget(null);
                  setBlockReasonInput('');
                  setBlockError(null);
                }}
                className="flex-1 min-h-[44px] rounded-full border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === blockTarget.uid}
                onClick={() => void handleConfirmBlock()}
                className="flex-1 min-h-[44px] rounded-full bg-danger hover:bg-danger disabled:opacity-60 text-danger-on text-sm font-semibold cursor-pointer"
              >
                {busyId === blockTarget.uid ? 'Blocking…' : 'Block account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Role / Department Change Modal */}
      {pendingUserChange && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            pendingUserChange.kind === 'role'
              ? 'Confirm role change'
              : 'Confirm department change'
          }
          className="scrim-soft flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className="w-full sm:max-w-md glass-sheet gx-sheet-enter rounded-t-[40px] sm:rounded-[40px] p-6 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={userChangeModalTitleId}
          >
            <div className="flex items-center justify-between">
              <h3 id={userChangeModalTitleId} className="text-base font-bold text-ink">
                {pendingUserChange.kind === 'role'
                  ? 'Confirm Role Change'
                  : 'Confirm Department Change'}
              </h3>
              <button
                type="button"
                disabled={busyId === pendingUserChange.user.uid}
                onClick={() => setPendingUserChange(null)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {pendingUserChange.kind === 'role' ? (
              <p className="text-xs text-ink-body dark:text-ink-soft leading-relaxed">
                Change role for{' '}
                <span className="font-semibold text-ink">
                  {pendingUserChange.user.fullName}
                </span>{' '}
                ({pendingUserChange.user.idNumber}) from{' '}
                <span className="font-semibold text-ink">
                  {ROLE_LABELS[pendingUserChange.user.role]}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-brand">
                  {ROLE_LABELS[pendingUserChange.nextRole]}
                </span>
                ?
              </p>
            ) : (
              <p className="text-xs text-ink-body dark:text-ink-soft leading-relaxed">
                Move{' '}
                <span className="font-semibold text-ink">
                  {pendingUserChange.user.fullName}
                </span>{' '}
                ({pendingUserChange.user.idNumber}) from{' '}
                <span className="font-semibold text-ink">
                  {pendingUserChange.user.department}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-brand">
                  {pendingUserChange.nextDepartment}
                </span>
                ?
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                disabled={busyId === pendingUserChange.user.uid}
                onClick={() => setPendingUserChange(null)}
                className="flex-1 min-h-[44px] rounded-full border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === pendingUserChange.user.uid}
                onClick={handleConfirmUserChange}
                className="flex-1 min-h-[44px] rounded-full bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-sm font-semibold cursor-pointer"
              >
                {busyId === pendingUserChange.user.uid ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Department Modal */}
      {deleteDeptTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete department"
          className="scrim-soft flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className="w-full sm:max-w-md glass-sheet gx-sheet-enter rounded-t-[40px] sm:rounded-[40px] p-6 space-y-4 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby={deleteDeptModalTitleId}
          >
            <div className="flex items-center justify-between">
              <h3 id={deleteDeptModalTitleId} className="text-base font-bold text-ink">
                Delete Department
              </h3>
              <button
                type="button"
                disabled={busyId === deleteDeptTarget.id}
                onClick={() => setDeleteDeptTarget(null)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-ink-body dark:text-ink-soft leading-relaxed">
              Are you sure you want to remove{' '}
              <span className="font-semibold text-ink">
                {deleteDeptTarget.name}
              </span>{' '}
              ({formatFacultyLabel(deleteDeptTarget.faculty)}) from the departments directory?
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={busyId === deleteDeptTarget.id}
                onClick={() => setDeleteDeptTarget(null)}
                className="flex-1 min-h-[44px] rounded-full border border-line text-sm font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteDeptTarget.id}
                onClick={handleConfirmDeleteDepartment}
                className="flex-1 min-h-[44px] rounded-full bg-danger hover:bg-danger disabled:opacity-60 text-danger-on text-sm font-semibold cursor-pointer"
              >
                {busyId === deleteDeptTarget.id ? 'Removing...' : 'Delete Department'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
