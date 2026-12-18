import {useTurnstile} from './Turnstile';
import {updateRecoveryEmail} from '../services/authService';
import {friendlyEntryError} from '../utils/entryErrors';
import {StaffPathPicker,StaffProofAction,staffPaths,type StaffPath} from './StaffVerification';
import {noFileMessage, prepareReviewProof} from '../utils/prepareReviewProof';
import {studentProof,staffProof,proofFileName} from '../utils/proof';
import {takeEntryIssue} from '../services/entryFeedback';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '../lib/constants';
import { mapProfileRowToAppUser } from '../services/supabaseService';
import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Hourglass,
  IdCard,
  Lock,
  Pencil,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  getSignedIdCardUrl,
  signOutUser,
  updateUserLastSeen,
  uploadIdCardFile,
  type SupabaseAuthUser,
} from '../services/supabaseService';
import {
  AcademicLevel,
  AppUser,
  DepartmentItem,
  formatFileSize,
  formatLevelLabel,
  levelsForDuration,
} from '../types';
import { DepartmentPicker } from './DepartmentPicker';
import { ProofDropzone } from './ProofDropzone';
import { Alert } from './ui/Alert';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Field } from './ui/Field';
import { Input } from './ui/Input';
import { SheetPicker } from './ui/SheetPicker';
import { focusRing } from './ui/styles';
import { haptic } from '../lib/haptics';
import { useDisplayPrefs } from '../lib/displayPrefs';
import { trackFunnel } from '../services/funnel';
import { graduationLevelLabel, isGraduateLevel } from '../utils/graduationClass';
import { statusGateBackAction, useAndroidBack } from '../lib/backButton';

interface StatusGateScreenProps {
  user: AppUser;
  authUser: SupabaseAuthUser | null;
  departments: DepartmentItem[];
  onChecked:(profile:AppUser)=>void;
}

function toTitleCase(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function TimelineRow({
  done,
  current,
  label,
  hint,
}: {
  done: boolean;
  current?: boolean;
  label: string;
  hint?: string;
}) {
  const state = done ? 'done' : current ? 'current' : 'upcoming';
  return (
    <li className="gx-tline" aria-current={current ? 'step' : undefined}>
      <span aria-hidden="true" className="gx-tline-dot" data-state={state}>
        {done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-[16px] font-semibold leading-snug ${
            state === 'upcoming' ? 'text-ink-2' : 'text-ink'
          }`}
        >
          {label}
        </p>
        {hint && <p className="mt-0.5 text-[14px] leading-snug text-ink-2">{hint}</p>}
      </div>
    </li>
  );
}

const StatusGateScreenBody: React.FC<StatusGateScreenProps> = ({
  user,
  authUser,
  departments, onChecked,
}) => {
  useDisplayPrefs();
  // Arriving from a scrolled signup/auth screen must always land at the top of
  // the status card, never halfway down the page.
  const heroHeadingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('.app-shell')?.scrollTo?.({ top: 0, left: 0 });
    heroHeadingRef.current?.focus({ preventScroll: true });
  }, [user.uid, user.status]);
  const [uploadingIdCard, setUploadingIdCard] = useState(false);
  const [staffPath,setStaffPath]=useState<StaffPath>(()=>{const hint=authUser?.user_metadata?.staff_proof_route;return location.hash.startsWith('#staff-confirm=')?'email':Object.hasOwn(staffPaths,hint)?hint:'email';});
  useEffect(()=>{const route=()=>{if(location.hash.startsWith('#staff-confirm='))setStaffPath('email')};window.addEventListener('hashchange',route);return()=>window.removeEventListener('hashchange',route);},[]);
  const [method,setMethod]=useState(''),[vouchState,setVouchState]=useState('');
  const [hasIdCard, setHasIdCard] = useState<boolean | null>(null);
  const [choosingReplacement, setChoosingReplacement] = useState(false);
  const [resubmitted, setResubmitted] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [uploadStep, setUploadStep] = useState('');
  const [submitFailed, setSubmitFailed] = useState(false);
  const [compressionNote, setCompressionNote] = useState('');
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [proofPreviewLoading, setProofPreviewLoading] = useState(false);
  const backSignOutInFlight = useRef(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const signOutDialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!signOutConfirmOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    signOutDialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !backSignOutInFlight.current) {
        event.preventDefault();
        setSignOutConfirmOpen(false);
        previous?.focus?.();
        return;
      }
      if (event.key === 'Tab' && signOutDialogRef.current) {
        const controls = [...signOutDialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])')];
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [signOutConfirmOpen]);

  const [checkMessage, setCheckMessage] = useState('');
  const [checking, setChecking] = useState(false);
  const checkSeq = useRef(0);
  useEffect(() => () => { checkSeq.current += 1; }, []);
  const lastStatus = useRef(user.status);
  useEffect(() => {
    trackFunnel('status_gate_view', { status: user.status, hasIdCard });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid]);
  const check = React.useCallback(
    async (manual = false) => {
      const seq = ++checkSeq.current;
      if (manual) {
        setChecking(true);
        setCheckMessage('Checking…');
      }
      try {
        const { data, error } = await supabase.rpc('check_own_entry');
        if (error || !data || data.id !== user.uid) throw Error('Unavailable');
        if (seq !== checkSeq.current) return;
        const profile = mapProfileRowToAppUser(data);
        if (profile.status !== lastStatus.current) {
          trackFunnel('status_change', { from: lastStatus.current, to: profile.status });
          lastStatus.current = profile.status;
        }
        onChecked(profile);
        setResubmitted(false);
        if (!profile.idCardPath) setUploadedFileName(null);
        const ready=Boolean(data.proof_method || profile.idCardPath);setMethod(data.proof_method || '');setVouchState(data.vouch_state||'');setHasIdCard(ready);
        setCheckMessage(
          manual
            ? profile.status === 'pending'
              ? ready
                ? 'Still pending — proof received.'
                : 'Not submitted — complete your proof to finish verification.'
              : `Account ${profile.status}.`
            : '',
        );
      } catch {
        if (seq === checkSeq.current) {
          setHasIdCard(null);
          setCheckMessage('Could not check current status. Try again when connected.');
        }
      } finally {
        if (seq === checkSeq.current) setChecking(false);
      }
    },
    [user.uid, onChecked],
  );
  useEffect(() => {
    const onIssue = () => {
      const text = takeEntryIssue(user.uid);
      if (text) setFeedback({ type: 'error', text });
    };
    onIssue();
    const refresh = () => {
      if (!document.hidden) void check();
    };
    window.addEventListener('entry-uploaded', refresh);
    window.addEventListener('entry-feedback', onIssue);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    const channel = supabase
      .channel(`entry-status:${user.uid}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'entry_changes', filter: `user_id=eq.${user.uid}` },
        refresh,
      )
      .subscribe((state) => {
        if (state === 'SUBSCRIBED') refresh();
      });
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => {
      checkSeq.current++;
      clearInterval(timer);
      void supabase.removeChannel(channel);
      window.removeEventListener('entry-uploaded', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('entry-feedback', onIssue);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [user.uid, check]);
  // Displayed department & level (updated optimistically on save since profiles isn't realtime)
  const [displayDepartment, setDisplayDepartment] = useState(user.department);
  const [displayLevel, setDisplayLevel] = useState<AcademicLevel>(user.level);

  // Pending student "Edit details" inline form state
  const [editingDetails, setEditingDetails] = useState(false);
  const [editDepartment, setEditDepartment] = useState(user.department);
  const [editLevel, setEditLevel] = useState<AcademicLevel | ''>(
    user.level === 'Staff' ? '' : user.level
  );
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  // Recovery email state (read from account_recovery table)
  const [recoveryEmail, setRecoveryEmail] = useState<string | null>(null);
  const [loadingRecovery, setLoadingRecovery] = useState(true);
  const [editingRecovery, setEditingRecovery] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const recoveryCheck = useTurnstile('recovery');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [savingRecovery, setSavingRecovery] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayDepartment(user.department);
    setDisplayLevel(user.level);
  }, [user.department, user.level]);

  useEffect(() => {
    let active = true;
    if (!authUser) {
      setLoadingRecovery(false);
      return;
    }
    setLoadingRecovery(true);
    supabase
      .from('account_recovery')
      .select('email').eq('user_id',authUser.id)
      .limit(1)
      .maybeSingle()
      .then(
        ({ data, error }) => {
          if (!active) return;
          if (!error && data && typeof data === 'object') {
            const row = data as { email?: string | null; recovery_email?: string | null };
            const found = (row.email || row.recovery_email || '').trim();
            setRecoveryEmail(found || '');
          } else {
            setRecoveryEmail('');
          }
          setLoadingRecovery(false);
        },
        () => {
          if (!active) return;
          setRecoveryEmail('');
          setLoadingRecovery(false);
        }
      );
    return () => {
      active = false;
    };
  }, [authUser]);

  // Signed, short-lived preview of the attached proof (owner-only via RLS).
  useEffect(() => {
    let active = true;
    if (!user.idCardPath) {
      setProofPreviewUrl(null);
      setProofPreviewLoading(false);
      return;
    }
    const load = async () => {
      setProofPreviewLoading(true);
      try {
        const url = await getSignedIdCardUrl(user.idCardPath!);
        if (active) setProofPreviewUrl(url);
      } catch {
        if (active) setProofPreviewUrl(null);
      } finally {
        if (active) setProofPreviewLoading(false);
      }
    };
    void load();
    // Signed URLs are short-lived; refresh so the preview doesn't break.
    const timer = window.setInterval(() => {
      if (active) void load();
    }, 90_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user.idCardPath]);

  const isSuspended = user.status === 'suspended';
  const isRejected = user.status === 'rejected';
  const isPending = user.status === 'pending';
  const canEditStudentDetails = (isPending || isRejected) && user.accountType === 'student';
  const isLecturerRequest =
    user.accountType === 'staff' || user.requestedRole === 'lecturer';

  const selectedDuration =
    departments.find((d) => d.name.toLowerCase() === editDepartment.trim().toLowerCase())
      ?.durationYears ?? 4;
  const availableLevels:AcademicLevel[] = [...levelsForDuration(selectedDuration),graduationLevelLabel()];

  useEffect(() => {
    if (editingDetails && editLevel && !availableLevels.includes(editLevel)) {
      setEditLevel('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editDepartment, editingDetails]);

  const handleOpenEditDetails = () => {
    setEditDepartment(displayDepartment);
    setEditLevel(displayLevel === 'Staff' ? '' : displayLevel);
    setDetailsError(null);
    setEditingDetails(true);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingDetails) return;
    const cleanDept = editDepartment.trim();
    if (cleanDept.length < 2 || cleanDept.length > 80 || /[\x00-\x1f\x7f]/.test(cleanDept)) {
      setDetailsError('Please select your department.');
      return;
    }
    if (!editLevel || !availableLevels.includes(editLevel)) {
      setDetailsError('Please select your level.');
      return;
    }

    setSavingDetails(true);
    setDetailsError(null);
    setFeedback(null);
    try {
      const { error } = await supabase.rpc('update_own_pending_details', {
        p_department: cleanDept,
        p_level: editLevel,
      });
      if (error) {
        throw new Error(error.message);
      }
      setDisplayDepartment(cleanDept);
      setDisplayLevel(editLevel as AcademicLevel);
      setEditingDetails(false);
      setFeedback({
        type: 'info',
        text: 'Details updated. Your reviewer will see the corrected information.',
      });
    } catch (err) {
      setDetailsError(friendlyEntryError(err, 'Failed to update details.'));
    } finally {
      setSavingDetails(false);
    }
  };

  const handleOpenEditRecovery = () => {
    setRecoveryInput(recoveryEmail || '');
    setRecoveryError(null);
    setRecoveryPassword('');
    setEditingRecovery(true);
  };

  const handleSaveRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRecovery) return;
    const clean = recoveryInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setRecoveryError('Please enter a valid email address.');
      return;
    }

    setSavingRecovery(true);
    setRecoveryError(null);
    try {
      await updateRecoveryEmail(clean, recoveryPassword, await recoveryCheck.consume());
      setRecoveryEmail(clean);
      setEditingRecovery(false); setRecoveryPassword('');
      setFeedback({
        type: 'info',
        text: 'Recovery email updated.',
      });
    } catch (err) {
      setRecoveryError(friendlyEntryError(err, 'Failed to update recovery email.'));
    } finally {
      setSavingRecovery(false);
    }
  };

  const noFile = (accept: string) => setFeedback({type:'error', text:accept === 'application/pdf' ? 'No PDF received. Try again and choose a PDF from Files.' : noFileMessage});
  const submitAttached = async () => {
    setUploadStep('Submitting…');
    const {error} = await supabase.rpc('resubmit_signup');
    if (error) throw error;
    setResubmitted(true);
    setSubmitFailed(false);
  };
  const finishUpload = async () => {
    setChoosingReplacement(false);
    setFeedback({type:'info', text:'Proof uploaded. Waiting for review.'});
    await check();
  };
  const submitOnly = async () => {
    setUploadingIdCard(true);
    setFeedback(null);
    try {
      await submitAttached();
      setChoosingReplacement(false);
      setFeedback({type:'info', text:'Resubmitted — your request is back in the review queue.'});
      await check();
    }
    catch { setSubmitFailed(true); setFeedback({type:'error', text:'Your proof is attached, but we couldn’t resubmit it yet. Tap “Retry submission”.'}); }
    finally { setUploadingIdCard(false); setUploadStep(''); }
  };
  const handleProofFile = async (original: File) => {
    setUploadingIdCard(true);
    setFeedback(null);
    setCompressionNote('');
    let stage = 'prepare';
    trackFunnel('proof_upload_started', {
      rejected: isRejected,
      staffPath,
      bytes: original.size,
      type: original.type,
    });
    try {
      setUploadStep('Preparing file…');
      const file = await prepareReviewProof(original);
      if (file.size < original.size) {
        setCompressionNote(`Photo resized to ${formatFileSize(file.size)} for review.`);
      }
      stage = 'upload'; setUploadStep('Uploading…');
      await uploadIdCardFile(user.uid,file,isLecturerRequest?staffPath:undefined, () => {
        stage = 'attach'; setUploadStep('Attaching proof…');
      });
      setHasIdCard(true);
      setUploadedFileName(proofFileName(original.name));
      trackFunnel('proof_upload_succeeded', {
        rejected: isRejected,
        staffPath,
        bytes: file.size,
        type: file.type,
      });
      if (isRejected) {
        stage = 'submit';
        await submitAttached();
        setChoosingReplacement(false);
        setFeedback({type:'info', text:'Replacement submitted — your request is back in the review queue.'});
        await check();
      } else {
        await finishUpload();
      }
    } catch (err) {
      trackFunnel('proof_upload_failed', { stage, message: String(err) });
      const text = stage === 'submit' ? 'Your proof is attached, but we couldn’t resubmit it yet. Tap “Retry submission”.'
        : stage === 'attach' ? 'Could not attach proof. Please try again.'
        : stage === 'upload' ? 'Upload failed. Please try again.'
        : friendlyEntryError(err, 'Could not prepare this file. Choose another photo or PDF.');
      if (stage === 'submit') setSubmitFailed(true);
      setFeedback({type:'error',text});
    } finally { setUploadingIdCard(false); setUploadStep(''); }
  };

  const Icon = isSuspended ? Lock : isRejected ? X : Hourglass;
  const title = isSuspended
    ? 'Account Suspended'
    : isRejected
      ? 'Registration Not Approved'
      : hasIdCard===null ? 'Checking your status…' : !hasIdCard ? 'Finish Verification' : isLecturerRequest
        ? 'Pending Admin Verification'
        : 'Waiting for Approval';

  const attachedFileName = uploadedFileName || proofFileName(user.idCardPath);

  const needsReplacement = isRejected && !resubmitted && !submitFailed;
  const showPickers = !attachedFileName || needsReplacement || choosingReplacement;
  const attachedIsPdf = (user.idCardPath || '').toLowerCase().endsWith('.pdf');

  const description = isSuspended
    ? 'Your GSU Connect account has been suspended by an administrator due to a moderation review. You cannot read or send messages while suspended.'
    : isRejected
      ? (isLecturerRequest ? 'An admin could not verify your staff registration. Check the reason or contact support.' : 'Check the rejection reason below. You can edit your department and level, then upload replacement proof to resubmit for review.')
      : hasIdCard===null ? 'Check whether your proof has reached the review queue.' : hasIdCard ? 'Your proof has been submitted.' : 'Your account exists. Complete verification below to enter the review queue.';

  const statusBadgeTone =
    isSuspended
      ? 'neutral'
      : isRejected
        ? 'danger'
        : hasIdCard === null || !hasIdCard
          ? 'warn'
          : 'brand';

  // The status gate has no browser history, so an unclaimed hardware Back used
  // to close the app. Close inline work first; at the gate root, mirror the
  // visible Sign out action and return to authentication instead.
  useAndroidBack(true, () => {
    if (signOutConfirmOpen) {
      setSignOutConfirmOpen(false);
      return true;
    }
    const action = statusGateBackAction({
      editingRecovery,
      editingDetails,
      choosingReplacement,
      busy: uploadingIdCard || savingDetails || savingRecovery || checking,
    });
    if (action === 'close-recovery') {
      setEditingRecovery(false);
      setRecoveryPassword('');
      setRecoveryError(null);
    } else if (action === 'close-details') {
      setEditingDetails(false);
      setDetailsError(null);
    } else if (action === 'close-proof-picker') {
      setChoosingReplacement(false);
      setFeedback(null);
    } else if (action === 'sign-out') {
      setSignOutConfirmOpen(true);
    }
    return true;
  });

  // One tone pair drives the hero wash, seal and eyebrow across all three gates.
  const heroStyle = (
    isSuspended
      ? { '--gate-tone': '#8E8E93', '--gate-ink': 'var(--ink-2)' }
      : isRejected
        ? { '--gate-tone': 'var(--color-danger)', '--gate-ink': 'var(--color-danger)' }
        : { '--gate-tone': 'var(--gold)', '--gate-ink': 'var(--color-warn)' }
  ) as React.CSSProperties;

  const gateLabel = isSuspended
    ? 'Account paused'
    : isRejected
      ? 'Action needed'
      : hasIdCard === null
        ? 'Checking status'
        : hasIdCard
          ? 'Under review'
          : 'Action needed';

  const appealMailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `Account suspension appeal — ${user.idNumber}`,
  )}&body=${encodeURIComponent(
    `Hello GSU Connect support,\n\nI would like to appeal the suspension on my account (${user.idNumber}).\n\nWhat happened:\n`,
  )}`;

  const summaryRow = (label: string, value: React.ReactNode) => (
    <div className="gx-inset-row py-2.5">
      <span className="w-[108px] shrink-0 text-[14px] text-ink-2">{label}</span>
      <span className="min-w-0 flex-1 break-words text-right text-[14px] font-medium text-ink">
        {value}
      </span>
    </div>
  );

  const confirmSignOut = async () => {
    if (backSignOutInFlight.current) return;
    backSignOutInFlight.current = true;
    setFeedback(null);
    try {
      await updateUserLastSeen(user.uid).catch(() => undefined);
      await signOutUser();
    } catch {
      setFeedback({type: 'error', text: 'Could not sign out. Please try again.'});
      setSignOutConfirmOpen(false);
    } finally {
      backSignOutInFlight.current = false;
    }
  };

  return (
    <div className="app-shell min-h-[100dvh] bg-transparent">
      <div className="mx-auto flex w-full max-w-[480px] flex-col gap-4 px-4 pb-[max(24px,env(safe-area-inset-bottom,0px))] pt-safe-3 sm:px-5">
        {/* Final §7.17 status hero: 14% tone wash + solid 56px squircle. */}
        <section className="gx-gate-hero mt-2" style={heroStyle}>
          <div className="relative">
            <span aria-hidden="true" className="gx-gate-seal">
              <Icon className="h-7 w-7" strokeWidth={2.2} />
            </span>
            <p className="gx-gate-eyebrow mt-4 text-[12px] font-bold uppercase tracking-[0.08em]">
              {gateLabel}
            </p>
            <h1
              ref={heroHeadingRef}
              tabIndex={-1}
              className="mt-2 font-display text-[28px] font-bold leading-[1.1] tracking-[-0.02em] text-ink outline-none"
            >
              {title}
            </h1>
            <p className="mt-2 text-[15px] leading-[1.4] text-ink-2">{description}</p>
          </div>
        </section>

        {(isRejected || isSuspended) && user.rejectionReason && (
          <section
            role="note"
            aria-label={isSuspended ? 'Reason for suspension' : "Reviewer's reason"}
            className={`rounded-[22px] p-4 ${
              isRejected
                ? 'bg-danger-bg shadow-[inset_0_0_0_0.5px_var(--color-danger-line)]'
                : 'bg-surface shadow-[0_0_0_0.5px_var(--gx-hairline)]'
            }`}
          >
            <p
              className={`flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em] ${
                isRejected ? 'text-danger' : 'text-ink-2'
              }`}
            >
              {isSuspended ? (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isSuspended ? 'Reason for suspension' : "Reviewer's reason"}
            </p>
            <p className="mt-2 text-[15px] leading-[1.4] text-ink">{user.rejectionReason}</p>
          </section>
        )}

        {isPending && (
          <section aria-label="What happens next">
            <h2 className="px-1 pb-2 pt-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
              What happens next
            </h2>
            {isPending && !isLecturerRequest && hasIdCard === false && (
              <p
                role="status"
                className="mb-3 rounded-[16px] bg-warn-bg px-4 py-3 text-[14px] font-semibold text-warn shadow-[inset_0_0_0_0.5px_var(--color-warn-line)]"
              >
                Upload proof to enter the review queue.
              </p>
            )}
            <ol className="rounded-[22px] bg-surface px-[18px] pb-1 pt-[18px] shadow-[0_0_0_0.5px_var(--gx-hairline)]">
              <TimelineRow done label="Account created" hint="You can sign in at any time." />
              <TimelineRow
                done={Boolean(hasIdCard)}
                current={hasIdCard === false}
                label={hasIdCard ? 'Proof submitted' : 'Proof needed'}
                hint={
                  hasIdCard
                    ? 'Your proof is in the review queue.'
                    : 'Upload a photo or PDF to enter the review queue.'
                }
              />
              <TimelineRow
                done={false}
                current={Boolean(hasIdCard)}
                label="Review decision"
                hint={
                  isLecturerRequest
                    ? 'An admin will review your staff submission.'
                    : 'An authorised reviewer will check your submission.'
                }
              />
            </ol>
            <p className="mt-2 px-1 text-[13px] leading-relaxed text-ink-2">
              Review timing depends on admin availability, so there is no fixed
              deadline. This page updates automatically once a decision is made —
              or tap “Check status” to look again.
            </p>
          </section>
        )}

        {!isSuspended && authUser && isLecturerRequest && (
          <div className="space-y-3">
            <StaffPathPicker
              value={staffPath}
              onChange={(next) => {
                setStaffPath(next);
                setFeedback(null);
              }}
            />
            {method && (
              <p className="px-1 text-[13px] leading-relaxed text-ink-2">
                Evidence received: <span className="font-semibold text-ink">{method}</span>. Final admin review is required.
              </p>
            )}
            <StaffProofAction path={staffPath} state={vouchState} onUpdate={() => void check()} />
          </div>
        )}

        {!isSuspended && authUser && (!isLecturerRequest || staffPath === 'id' || staffPath === 'document') && (
          <section
            aria-label="Verification proof"
            className="space-y-3 rounded-[22px] bg-surface p-4 shadow-[0_0_0_0.5px_var(--gx-hairline)]"
          >
            <h2 className="text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
              Verification proof
            </h2>

            {attachedFileName && (
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {proofPreviewUrl && !attachedIsPdf ? (
                    <img
                      src={proofPreviewUrl}
                      alt="Preview of attached proof"
                      className="h-16 w-16 shrink-0 rounded-[14px] object-cover shadow-[0_0_0_0.5px_var(--gx-hairline)]"
                    />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-tint-bg text-brand">
                      <IdCard className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="break-all text-[14px] font-semibold leading-snug text-ink">
                      {attachedFileName}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
                      {needsReplacement
                        ? 'Upload a replacement to resubmit'
                        : 'Attached for reviewer verification'}
                    </p>
                    {proofPreviewUrl && attachedIsPdf && (
                      <a
                        href={proofPreviewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline ${focusRing}`}
                      >
                        Open PDF
                      </a>
                    )}
                    {!proofPreviewUrl && proofPreviewLoading && (
                      <p className="mt-1 text-[12px] text-ink-2">Loading preview…</p>
                    )}
                  </div>
                </div>

                {!showPickers &&
                  (submitFailed ? (
                    <Button
                      type="button"
                      variant="primary"
                      full
                      loading={uploadingIdCard}
                      loadingLabel={uploadStep || 'Submitting…'}
                      onClick={() => void submitOnly()}
                      className="min-h-[44px]"
                    >
                      Retry submission
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="gray"
                      size="sm"
                      full
                      disabled={uploadingIdCard}
                      onClick={() => {
                        haptic('light');
                        setChoosingReplacement(true);
                        setFeedback(null);
                      }}
                      className="min-h-[44px]"
                    >
                      Replace file
                    </Button>
                  ))}
              </div>
            )}

            {showPickers && (
              <div className="space-y-2">
                <ProofDropzone
                  variant="hero"
                  file={null}
                  onFile={(file) => {
                    if (file) void handleProofFile(file);
                  }}
                  accept={
                    isLecturerRequest && staffPath === 'id'
                      ? ['image/*']
                      : ['image/*', 'application/pdf']
                  }
                  disabled={uploadingIdCard}
                  title={isRejected ? 'Upload a replacement' : 'Upload proof of status'}
                  required
                  chooseLabel={isRejected ? 'Choose replacement' : 'Choose photo or PDF'}
                  onCancel={() =>
                    noFile(
                      isLecturerRequest && staffPath === 'id'
                        ? 'image/*'
                        : 'image/*,application/pdf',
                    )
                  }
                />
                {choosingReplacement && !needsReplacement && (
                  <Button
                    type="button"
                    variant="ghost"
                    full
                    disabled={uploadingIdCard}
                    onClick={() => {
                      setChoosingReplacement(false);
                      setFeedback(null);
                    }}
                    className="min-h-[44px]"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            )}

            {uploadStep && (
              <p role="status" className="text-[14px] font-semibold text-brand">
                {uploadStep}
              </p>
            )}
            {compressionNote && (
              <p role="status" className="text-[13px] text-ink-2">
                {compressionNote}
              </p>
            )}
            {showPickers && (
              <p className="text-[12px] leading-relaxed text-ink-2">
                Private verification file. Scheduled for deletion within 48 hours of approval; replaced copies too.
              </p>
            )}
          </section>
        )}

        {feedback && (
          <Alert variant={feedback.type === 'error' ? 'error' : 'success'}>
            {feedback.text}
          </Alert>
        )}

        <section aria-label="Your details">
          <h2 className="px-1 pb-2 pt-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
            Your details
          </h2>
          <div className="gx-inset-group">
            {summaryRow('Full name', toTitleCase(user.fullName))}
            {summaryRow(
              user.accountType === 'staff' ? 'Staff ID' : 'Matric Number',
              <span className="font-mono text-[13px]">{user.idNumber}</span>,
            )}
            {summaryRow('Role', isLecturerRequest ? 'Lecturer / Staff' : 'Student')}
            {summaryRow(
              'Status',
              <Badge tone={statusBadgeTone} className="capitalize">
                {isRejected || isSuspended
                  ? user.status
                  : hasIdCard === null
                    ? 'Checking…'
                    : isPending && !hasIdCard
                      ? 'Incomplete'
                      : user.status}
              </Badge>,
            )}

            {!editingDetails ? (
              <>
                {summaryRow(
                  user.accountType === 'staff' ? 'Dept / Office' : 'Department',
                  displayDepartment,
                )}
                {summaryRow('Level', formatLevelLabel(displayLevel, user.is_alumni))}
              </>
            ) : (
              <form onSubmit={handleSaveDetails} className="gx-inset-row block py-2">
                <div className="-mx-4">
                  <Field
                    label="Department"
                    insetLabel="Department"
                    htmlFor="edit-pending-department"
                  >
                    <DepartmentPicker
                      variant="inset"
                      id="edit-pending-department"
                      departments={departments}
                      value={editDepartment}
                      onChange={setEditDepartment}
                    />
                  </Field>
                  <Field
                    label="Level"
                    insetLabel="Level"
                    htmlFor="edit-pending-level"
                  >
                    <SheetPicker
                      id="edit-pending-level"
                      tone="inset"
                      label="Level"
                      placeholder="Choose…"
                      value={editLevel}
                      options={availableLevels.map((lvl) => ({
                        value: lvl,
                        label: isGraduateLevel(lvl) ? lvl : `${lvl} Level`,
                      }))}
                      onChange={(next) => setEditLevel(next as AcademicLevel | '')}
                    />
                  </Field>
                </div>
                {detailsError && (
                  <div className="-mx-4 mt-2">
                    <p role="alert" className="gx-err-text">
                      {detailsError}
                    </p>
                  </div>
                )}
                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="gray"
                    size="sm"
                    disabled={savingDetails}
                    onClick={() => {
                      setEditingDetails(false);
                      setDetailsError(null);
                    }}
                    className="min-h-[44px]"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    loading={savingDetails}
                    loadingLabel="Saving…"
                    className="min-h-[44px]"
                  >
                    Save
                  </Button>
                </div>
              </form>
            )}

            {user.email &&
              summaryRow(
                'GSU email',
                <span className="block truncate font-mono text-[12px]" title={user.email}>{user.email}</span>,
              )}

            {!editingRecovery ? (
              <div className="gx-inset-row py-1.5">
                <span className="w-[108px] shrink-0 text-[14px] text-ink-2">
                  Recovery email
                </span>
                <span className="min-w-0 flex-1 truncate text-right text-[14px] font-medium text-ink">
                  {loadingRecovery ? 'Loading…' : recoveryEmail || 'Not set'}
                </span>
                {authUser && !loadingRecovery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleOpenEditRecovery}
                    className="-mr-2 min-h-[44px] shrink-0 px-3 text-brand"
                  >
                    Edit
                  </Button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveRecovery} className="relative">
                <Field
                  label="Recovery email"
                  insetLabel="Email"
                  htmlFor="status-recovery-email"
                  error={recoveryError ?? undefined}
                >
                  <Input
                    inset
                    id="status-recovery-email"
                    type="email"
                    required
                    maxLength={120}
                    autoComplete="email"
                    value={recoveryInput}
                    onChange={(e) => setRecoveryInput(e.target.value)}
                    placeholder="e.g. yourname@gmail.com"
                  />
                </Field>
                <Field
                  label="Current password"
                  insetLabel="Password"
                  htmlFor="status-recovery-password"
                >
                  <Input
                    inset
                    id="status-recovery-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={recoveryPassword}
                    onChange={(e) => setRecoveryPassword(e.target.value)}
                    placeholder="Required to confirm"
                  />
                </Field>
                <div className="px-4 pt-2 empty:hidden">{recoveryCheck.widget}</div>
                <div className="flex justify-end gap-2 px-4 pb-3 pt-2">
                  <Button
                    type="button"
                    variant="gray"
                    size="sm"
                    disabled={savingRecovery}
                    onClick={() => {
                      setEditingRecovery(false);
                      setRecoveryPassword('');
                      setRecoveryError(null);
                    }}
                    className="min-h-[44px]"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    loading={savingRecovery}
                    loadingLabel="Saving…"
                    className="min-h-[44px]"
                  >
                    Save
                  </Button>
                </div>
              </form>
            )}
          </div>
          <p className="mt-2 px-1 text-[13px] leading-relaxed text-ink-2">
            Password reset links go to the recovery email on file — the address above until you change it. You can verify a new inbox once your account is approved.
          </p>
        </section>

        {/* Final CTA stack: the primary actions stay pinned to the bottom edge while
            the rest of the gate is longer than the viewport, so reaching the one
            control that matters never depends on discovering the page scrolls.
            While an inline edit form is open the stack returns to normal flow so it
            cannot cover the form's own actions. */}
        <div
          className={
            editingDetails || editingRecovery
              ? 'space-y-3 pt-1'
              : 'sticky bottom-0 z-20 -mx-4 space-y-2 border-t border-line bg-surface px-4 pb-[max(10px,env(safe-area-inset-bottom,0px))] pt-2 sm:-mx-5 sm:px-5'
          }
        >
          {isSuspended ? (
            <>
              <Button
                type="button"
                variant="primary"
                size="lg"
                full
                onClick={() => {
                  haptic('light');
                  window.location.href = appealMailto;
                }}
                className="min-h-[54px]"
              >
                Appeal this decision
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                full
                onClick={() => void check(true)}
                loading={checking}
                loadingLabel="Checking…"
                className="min-h-[50px]"
              >
                Check status
              </Button>
            </>
          ) : isRejected ? (
            <>
              <Button
                type="button"
                variant="primary"
                size="lg"
                full
                disabled={!attachedFileName || uploadingIdCard}
                loading={uploadingIdCard && Boolean(attachedFileName)}
                loadingLabel={uploadStep || 'Submitting…'}
                onClick={() => void (attachedFileName ? submitOnly() : check(true))}
                className="min-h-[54px]"
              >
                Resubmit for review
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                full
                onClick={() => void check(true)}
                loading={checking}
                loadingLabel="Checking…"
                className="min-h-[50px]"
              >
                Check status
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="lg"
              full
              onClick={() => void check(true)}
              loading={checking}
              loadingLabel="Checking…"
              className="min-h-[54px]"
            >
              Check status
            </Button>
          )}

          <p role="status" aria-live="polite" className="text-center text-[13px] leading-snug text-ink-2 empty:hidden">
            {checkMessage}
          </p>
        </div>

        <div className="space-y-3">
          {canEditStudentDetails && !editingDetails && (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              full
              onClick={() => {
                haptic('light');
                handleOpenEditDetails();
              }}
              className="min-h-[50px]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>Correct my details</span>
            </Button>
          )}

          <Button
            type="button"
            variant="gray"
            size="lg"
            full
            onClick={() => {
              haptic('light');
              setSignOutConfirmOpen(true);
            }}
            className="min-h-[54px]"
          >
            Sign out
          </Button>
        </div>

        <footer className="space-y-1.5 px-4 pb-4 text-center text-[13px] leading-relaxed text-ink-2">
          {isSuspended && (
            <p>
              Read the{' '}
              <a
                href="#sheet-terms"
                data-sheet="terms"
                className={`inline-flex min-h-[44px] items-center px-1 font-semibold text-brand underline-offset-2 hover:underline ${focusRing}`}
              >
                Terms of Use
              </a>
            </p>
          )}
          {(isRejected || isSuspended) && (
            <p className="flex min-h-[44px] flex-wrap items-center justify-center">
              <span>Think this is a mistake? Contact support at&nbsp;</span>
              <a
                href={SUPPORT_MAILTO}
                className={`inline-flex min-h-[44px] items-center px-0.5 font-semibold text-brand underline-offset-2 hover:underline ${focusRing}`}
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
          )}
          {isPending && !showPickers && (
            <p>
              Private verification file. Scheduled for deletion within 48 hours of a decision.
            </p>
          )}
        </footer>
      </div>
      {signOutConfirmOpen && (
        <div
          className="scrim flex items-center justify-center p-6"
          onClick={() => setSignOutConfirmOpen(false)}
        >
          <div
            ref={signOutDialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="gate-signout-title"
            aria-describedby="gate-signout-description"
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
            className="glass-sheet w-full max-w-[320px] rounded-[24px] p-5 text-center shadow-float outline-none"
          >
            <h2 id="gate-signout-title" className="text-[17px] font-bold text-ink">Sign out of GSU Connect?</h2>
            <p id="gate-signout-description" className="mt-2 text-[14px] leading-relaxed text-ink-2">
              Your review status and saved files stay on this device. You can sign back in at any time.
            </p>
            <div className="mt-5 space-y-2">
              <Button type="button" variant="dangerSolid" full onClick={() => void confirmSignOut()}>
                Sign out
              </Button>
              <Button type="button" variant="gray" full onClick={() => setSignOutConfirmOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const StatusGateScreen: React.FC<StatusGateScreenProps> = props => <StatusGateScreenBody key={props.user.uid} {...props} />;
