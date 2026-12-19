import {useTurnstile} from './Turnstile';
import {requestRecoveryEmailVerification} from '../services/authService';
import {friendlyEntryError} from '../utils/entryErrors';
import {prepareReviewProof} from '../utils/prepareReviewProof';
import {proofFileName, proofTypes} from '../utils/proof';
import {takeEntryIssue} from '../services/entryFeedback';
import { mapProfileRowToAppUser } from '../services/supabaseService';
import React, { useEffect, useRef, useState } from 'react';
import { Check, Hourglass, Lock, Mail, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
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
import { haptic } from '../lib/haptics';
import { useDisplayPrefs } from '../lib/displayPrefs';
import { trackFunnel } from '../services/funnel';
import { graduationLevelLabel, isGraduateLevel } from '../utils/graduationClass';
import { statusGateBackAction, useAndroidBack } from '../lib/backButton';

interface StatusGateScreenProps {
  user: AppUser;
  authUser: SupabaseAuthUser | null;
  departments: DepartmentItem[];
  onChecked: (profile: AppUser) => void;
}

function toTitleCase(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function compactLevel(level: string, isAlumni?: boolean): string {
  if (isAlumni) return 'Alumni';
  const v = (level || '').trim();
  if (!v || v.toLowerCase() === 'staff') return 'Staff';
  if (/^\d{3}$/.test(v)) return `${v}L`;
  return formatLevelLabel(level, isAlumni);
}

const StatusGateScreenBody: React.FC<StatusGateScreenProps> = ({
  user,
  authUser,
  departments,
  onChecked,
}) => {
  useDisplayPrefs();
  const heroHeadingRef = useRef<HTMLHeadingElement>(null);
  const signOutAlertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('.app-shell')?.scrollTo?.({ top: 0, left: 0 });
    heroHeadingRef.current?.focus({ preventScroll: true });
  }, [user.uid, user.status]);

  const [uploadingIdCard, setUploadingIdCard] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [uploadStep, setUploadStep] = useState('');
  const [hasIdCard, setHasIdCard] = useState<boolean | null>(null);
  const [resubmitted, setResubmitted] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [compressionNote, setCompressionNote] = useState('');
  const [checkMessage, setCheckMessage] = useState('');
  const [checking, setChecking] = useState(false);
  const checkSeq = useRef(0);
  const backSignOutInFlight = useRef(false);
  const [signOutConfirm, setSignOutConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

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
        const ready = Boolean(data.proof_method || profile.idCardPath);
        setHasIdCard(ready);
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

  const [displayDepartment, setDisplayDepartment] = useState(user.department);
  const [displayLevel, setDisplayLevel] = useState<AcademicLevel>(user.level);
  useEffect(() => {
    setDisplayDepartment(user.department);
    setDisplayLevel(user.level);
  }, [user.department, user.level]);

  const [editingDetails, setEditingDetails] = useState(false);
  const [editDepartment, setEditDepartment] = useState(user.department);
  const [editLevel, setEditLevel] = useState<AcademicLevel | ''>(
    user.level === 'Staff' ? '' : user.level,
  );
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [recoveryEmail, setRecoveryEmail] = useState<string | null>(null);
  const [loadingRecovery, setLoadingRecovery] = useState(true);
  const [editingRecovery, setEditingRecovery] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const recoveryCheck = useTurnstile('recovery');
  const [savingRecovery, setSavingRecovery] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!authUser) {
      setLoadingRecovery(false);
      return;
    }
    setLoadingRecovery(true);
    supabase
      .from('account_recovery')
      .select('email').eq('user_id', authUser.id)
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
        },
      );
    return () => { active = false; };
  }, [authUser]);

  const isSuspended = user.status === 'suspended';
  const isRejected = user.status === 'rejected';
  const isPending = user.status === 'pending';
  const isLecturerRequest = user.accountType === 'staff' || user.requestedRole === 'lecturer';
  const canEditStudentDetails = (isPending || isRejected) && user.accountType === 'student';

  const selectedDuration =
    departments.find((d) => d.name.toLowerCase() === editDepartment.trim().toLowerCase())
      ?.durationYears ?? 4;
  const availableLevels: AcademicLevel[] = [
    ...(isLecturerRequest ? (['Staff'] as AcademicLevel[]) : []),
    ...levelsForDuration(selectedDuration),
    graduationLevelLabel(),
  ];
  useEffect(() => {
    if (editingDetails && editLevel && !availableLevels.includes(editLevel)) setEditLevel('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editDepartment, editingDetails]);

  const handleOpenEditDetails = () => {
    setEditDepartment(displayDepartment);
    setEditLevel(displayLevel === 'Staff' ? (isLecturerRequest ? 'Staff' : '') : displayLevel);
    setDetailsError(null);
    setFeedback(null);
    setEditingDetails(true);
  };

  const submitAttached = async () => {
    setUploadStep('Submitting…');
    const { error } = await supabase.rpc('resubmit_signup');
    if (error) throw error;
    setResubmitted(true);
    setSubmitFailed(false);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingDetails) return;
    const cleanDept = editDepartment.trim();
    if (cleanDept.length < 2 || cleanDept.length > 80 || /[\x00-\x1f\x7f]/.test(cleanDept)) {
      setDetailsError('Please select your department.');
      return;
    }
    if (!editLevel) {
      setDetailsError('Please select your level.');
      return;
    }
    setSavingDetails(true);
    setDetailsError(null);
    setFeedback(null);
    try {
      if (editLevel !== 'Staff' || user.accountType !== 'staff') {
        const { error } = await supabase.rpc('update_own_pending_details', {
          p_department: cleanDept,
          p_level: editLevel,
        });
        if (error) throw new Error(error.message);
      }
      setDisplayDepartment(cleanDept);
      setDisplayLevel(editLevel as AcademicLevel);
      if (isRejected) {
        await submitAttached();
        setFeedback({ type: 'info', text: 'Resubmitted — your request is back in the review queue.' });
        await check();
      } else {
        setFeedback({ type: 'info', text: 'Details updated. Your reviewer will see the corrected information.' });
      }
      setEditingDetails(false);
    } catch (err) {
      setDetailsError(friendlyEntryError(err, 'Failed to update details.'));
    } finally {
      setSavingDetails(false);
      setUploadStep('');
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
      await requestRecoveryEmailVerification(clean, recoveryPassword, await recoveryCheck.consume());
      setEditingRecovery(false);
      setRecoveryPassword('');
      setFeedback({ type: 'info', text: 'Check your new email to confirm the change.' });
    } catch (err) {
      setRecoveryError(friendlyEntryError(err, 'Failed to update recovery email.'));
    } finally {
      setSavingRecovery(false);
    }
  };

  const handleProofFile = async (original: File) => {
    setUploadingIdCard(true);
    setFeedback(null);
    setCompressionNote('');
    let stage = 'prepare';
    trackFunnel('proof_upload_started', { rejected: isRejected, bytes: original.size, type: original.type });
    try {
      setUploadStep('Preparing file…');
      const file = await prepareReviewProof(original);
      if (file.size < original.size) {
        setCompressionNote(`Photo resized to ${formatFileSize(file.size)} for review.`);
      }
      stage = 'upload';
      setUploadStep('Uploading…');
      await uploadIdCardFile(user.uid, file, undefined, () => {
        stage = 'attach';
        setUploadStep('Attaching proof…');
      });
      setHasIdCard(true);
      setUploadedFileName(proofFileName(original.name));
      trackFunnel('proof_upload_succeeded', { rejected: isRejected, bytes: file.size, type: file.type });
      if (isRejected) {
        stage = 'submit';
        await submitAttached();
        setFeedback({ type: 'info', text: 'Replacement submitted — your request is back in the review queue.' });
        await check();
      } else {
        setFeedback({ type: 'info', text: 'Proof uploaded. Waiting for review.' });
        await check();
      }
    } catch (err) {
      trackFunnel('proof_upload_failed', { stage, message: String(err) });
      const text = stage === 'submit'
        ? 'Your proof is attached, but we couldn’t resubmit it yet.'
        : stage === 'attach'
          ? 'Could not attach proof. Please try again.'
          : stage === 'upload'
            ? 'Upload failed. Please try again.'
            : friendlyEntryError(err, 'Could not prepare this file. Choose another photo or PDF.');
      if (stage === 'submit') setSubmitFailed(true);
      setFeedback({ type: 'error', text });
    } finally {
      setUploadingIdCard(false);
      setUploadStep('');
    }
  };

  const openSignOutConfirm = () => {
    haptic('light');
    setSignOutConfirm(true);
  };

  const confirmSignOut = async () => {
    if (backSignOutInFlight.current) return;
    backSignOutInFlight.current = true;
    setSigningOut(true);
    try {
      await updateUserLastSeen(user.uid).catch(() => undefined);
      await signOutUser();
    } catch {
      setFeedback({ type: 'error', text: 'Could not sign out. Please try again.' });
    } finally {
      backSignOutInFlight.current = false;
      setSigningOut(false);
      setSignOutConfirm(false);
    }
  };

  const handleVouch = async () => {
    haptic('light');
    const text = `Please vouch for ${user.fullName} (${user.idNumber}) on GSU Connect.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'GSU Connect', text });
        setFeedback({ type: 'info', text: 'Vouch request shared.' });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setFeedback({ type: 'info', text: 'Vouch request copied. Send it to a verified classmate.' });
      } else {
        setFeedback({ type: 'info', text: 'Ask a verified classmate to vouch for you in the app.' });
      }
    } catch {
      /* Share sheet dismissed. */
    }
  };

  useEffect(() => {
    if (!signOutConfirm) return;
    signOutAlertRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSignOutConfirm(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [signOutConfirm]);

  useAndroidBack(true, () => {
    if (signOutConfirm) {
      setSignOutConfirm(false);
      return true;
    }
    const action = statusGateBackAction({
      editingRecovery,
      editingDetails,
      choosingReplacement: false,
      busy: uploadingIdCard || savingDetails || savingRecovery || checking || signingOut,
    });
    if (action === 'close-recovery') {
      setEditingRecovery(false);
      setRecoveryPassword('');
      setRecoveryError(null);
    } else if (action === 'close-details') {
      setEditingDetails(false);
      setDetailsError(null);
    } else if (action === 'sign-out') {
      setSignOutConfirm(true);
    }
    return true;
  });

  const cfg = isSuspended
    ? { c: '#8E8E93', Icon: Lock, t: 'Account suspended', m: 'Your account has been suspended while we look into a report.' }
    : isRejected
      ? { c: '#FF3B30', Icon: X, t: 'Registration not approved', m: 'Your registration couldn’t be approved this time. You can correct your details and resubmit.' }
      : { c: '#F6B91A', Icon: Hourglass, t: 'Your account is in review', m: 'A reviewer is checking your details. You’ll get an email as soon as there’s a decision. Review times vary, so there’s no fixed wait.' };
  const GateIcon = cfg.Icon;

  const attachedFileName = uploadedFileName || proofFileName(user.idCardPath);
  const hasProof = Boolean(attachedFileName || hasIdCard);

  const appealMailto = `mailto:${'support@gsuconnect.com'}?subject=${encodeURIComponent(
    `${isSuspended ? 'Account suspension appeal' : 'Account appeal'} — ${user.idNumber}`,
  )}&body=${encodeURIComponent(
    `Hello GSU Connect support,\n\nI would like to appeal the decision on my account (${user.idNumber}).\n\nWhat happened:\n`,
  )}`;

  const createdHint = user.createdAt
    ? new Date(user.createdAt.toMillis()).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
    : '';

  return (
    <div className="gate-zip app-shell">
      <div className="scroll canvas">
        <div style={{ height: 'calc(var(--sat) + 30px)' }} />
        <div className="gate-hero" style={{ background: `${cfg.c}24` }}>
          <span className="seal" style={{ background: cfg.c }}>
            <GateIcon size={30} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <h1 ref={heroHeadingRef} tabIndex={-1} className="t-t2" style={{ outline: 'none' }}>
            {cfg.t}
          </h1>
          <div className="l2 t-sub" style={{ maxWidth: 300 }}>{cfg.m}</div>
        </div>

        <div className="pad" style={{ marginTop: 18 }}>
          {isPending ? (
            <div className="tline">
              <div className="st ok">
                <i><Check size={14} strokeWidth={3.2} aria-hidden="true" /></i>
                <div>
                  <b className="t-sub">Account created</b>
                  {createdHint && <div className="l2 t-foot">{createdHint}</div>}
                </div>
              </div>
              <div className="st ok">
                <i><Check size={14} strokeWidth={3.2} aria-hidden="true" /></i>
                <div>
                  <b className="t-sub">Details received</b>
                  <div className="l2 t-foot">{hasProof ? 'ID card added as proof' : 'Proof not uploaded yet'}</div>
                </div>
              </div>
              <div className="st now">
                <i><Hourglass size={13} strokeWidth={2.6} aria-hidden="true" /></i>
                <div>
                  <b className="t-sub">In review</b>
                  <div className="l2 t-foot">A class rep or admin is looking at it</div>
                </div>
              </div>
              <div className="st">
                <i />
                <div>
                  <b className="t-sub l2">Approved</b>
                </div>
              </div>
            </div>
          ) : (
            (isRejected || isSuspended) && user.rejectionReason ? (
              <div className="card" role="note" aria-label={isSuspended ? 'Reason for suspension' : "Reviewer's reason"} style={{ padding: 14, marginTop: 4, textAlign: 'left' }}>
                <div className="t-cap b l2">{isRejected ? 'REVIEWER’S REASON' : 'REASON'}</div>
                <div className="t-sub" style={{ marginTop: 4 }}>{user.rejectionReason}</div>
              </div>
            ) : null
          )}
        </div>

        <div className="sect">Account</div>
        <div className="grp">
          <div className="row">
            <span className="grow l2">Name</span>
            <b>{toTitleCase(user.fullName)}</b>
          </div>
          <div className="row">
            {/* Staff sign-in numbers are STF/…; calling that field "Matric"
                on the gate is what the staging audit flagged. */}
            <span className="grow l2">{user.accountType === 'staff' ? 'Staff ID' : 'Matric'}</span>
            <b className="mono">{user.idNumber}</b>
          </div>
          <div className="row">
            <span className="grow l2">Department</span>
            <b>{displayDepartment} · {compactLevel(displayLevel, user.is_alumni)}</b>
          </div>
        </div>

        {editingDetails && (
          <form onSubmit={handleSaveDetails} className="pad" style={{ marginTop: 16 }}>
            <div className="inset">
              <div className="f">
                <label>Department</label>
                <DepartmentPicker
                  variant="inset"
                  id="edit-pending-department"
                  departments={departments}
                  value={editDepartment}
                  onChange={setEditDepartment}
                />
              </div>
            </div>
            <div className="sect" style={{ paddingLeft: 4 }}>Level</div>
            <div className="strip" style={{ paddingLeft: 0, paddingRight: 0 }}>
              {availableLevels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className="chip hit-44"
                  aria-pressed={editLevel === lvl}
                  onClick={() => setEditLevel(lvl)}
                >
                  {isGraduateLevel(lvl) ? 'Graduate' : lvl === 'Staff' ? 'Staff' : `${lvl}L`}
                </button>
              ))}
            </div>
            {canEditStudentDetails && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                  <span className="l2 t-sub">
                    {attachedFileName ? `Proof: ${attachedFileName}` : hasProof ? 'Proof on file' : 'No proof uploaded yet'}
                  </span>
                  <button
                    type="button"
                    className="tinted b t-sub hit-44"
                    style={{ height: 44, padding: '0 4px' }}
                    disabled={uploadingIdCard}
                    onClick={() => document.getElementById('gate-proof-file')?.click()}
                  >
                    {attachedFileName ? 'Replace proof' : 'Add proof'}
                  </button>
                </div>
                <input
                  id="gate-proof-file"
                  type="file"
                  accept={proofTypes.join(',')}
                  aria-label="Proof file"
                  style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleProofFile(file);
                  }}
                />
              </>
            )}
            {!editingRecovery ? (
              authUser && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                  <span className="l2 t-sub">
                    Recovery email: {loadingRecovery ? 'Loading…' : recoveryEmail || 'Not set'}
                  </span>
                  {!loadingRecovery && (
                    <button
                      type="button"
                      className="tinted b t-sub hit-44"
                      style={{ height: 44, padding: '0 4px' }}
                      onClick={handleOpenEditRecovery}
                    >
                      Edit
                    </button>
                  )}
                </div>
              )
            ) : (
              <div className="inset" style={{ marginTop: 12 }}>
                <div className="f">
                  <label htmlFor="status-recovery-email">Recovery email</label>
                  <input
                    id="status-recovery-email"
                    type="email"
                    required
                    maxLength={120}
                    autoComplete="email"
                    value={recoveryInput}
                    onChange={(e) => setRecoveryInput(e.target.value)}
                    placeholder="e.g. yourname@gmail.com"
                  />
                </div>
                <div className="f">
                  <label htmlFor="status-recovery-password">Current password</label>
                  <input
                    id="status-recovery-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={recoveryPassword}
                    onChange={(e) => setRecoveryPassword(e.target.value)}
                    placeholder="Required to confirm"
                  />
                </div>
              </div>
            )}
            {editingRecovery && (
              <>
                <div className="empty:hidden" style={{ marginTop: 8 }}>{recoveryCheck.widget}</div>
                {recoveryError && <div className="err-t" role="alert">{recoveryError}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn hit-44 g"
                    style={{ height: 44, fontSize: 15 }}
                    disabled={savingRecovery}
                    onClick={() => { void handleSaveRecovery(new Event('submit') as unknown as React.FormEvent); }}
                  >
                    {savingRecovery ? 'Saving…' : 'Save email'}
                  </button>
                  <button
                    type="button"
                    className="btn hit-44 g"
                    style={{ height: 44, fontSize: 15 }}
                    onClick={() => { setEditingRecovery(false); setRecoveryPassword(''); setRecoveryError(null); }}
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
            {uploadStep && <p role="status" className="t-foot l2" style={{ marginTop: 8 }}>{uploadStep}</p>}
            {compressionNote && <p role="status" className="t-foot l2">{compressionNote}</p>}
            {detailsError && <div className="err-t" role="alert">{detailsError}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button
                type="button"
                className="btn hit-44 g glassb glass live"
                style={{ height: 48, fontSize: 16 }}
                disabled={savingDetails || uploadingIdCard}
                onClick={() => { setEditingDetails(false); setEditingRecovery(false); setDetailsError(null); }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn hit-44 p"
                style={{ height: 48, fontSize: 16 }}
                disabled={savingDetails || uploadingIdCard}
              >
                {savingDetails ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        )}

        {feedback && (
          <div className="pad" style={{ marginTop: 12 }}>
            <p role={feedback.type === 'error' ? 'alert' : 'status'} className={feedback.type === 'error' ? 'err-t' : 't-sub tinted'} style={{ padding: 0 }}>
              {feedback.text}
            </p>
          </div>
        )}

        <div className="pad" style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {isSuspended ? (
            <button
              type="button"
              className="btn hit-44 g glassb glass live"
              style={{ height: 54 }}
              onClick={() => { haptic('light'); window.location.href = `mailto:support@gsuconnect.com?subject=${encodeURIComponent(`Account support — ${user.idNumber}`)}`; }}
            >
              <Mail size={19} aria-hidden="true" />
              Contact support
            </button>
          ) : isRejected ? (
            <>
              <button
                type="button"
                className="btn hit-44 p"
                style={{ height: 54 }}
                disabled={uploadingIdCard}
                onClick={() => {
                  haptic('light');
                  if (canEditStudentDetails) handleOpenEditDetails();
                  else void check(true);
                }}
              >
                Correct details and resubmit
              </button>
              <button
                type="button"
                className="btn hit-44 g glassb glass live"
                style={{ height: 54 }}
                onClick={() => { haptic('light'); window.location.href = appealMailto; }}
              >
                Appeal this decision
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn hit-44 g glassb glass live"
                style={{ height: 54 }}
                onClick={() => { haptic('light'); handleOpenEditDetails(); }}
              >
                Edit my details
              </button>
              <button
                type="button"
                className="btn hit-44 t"
                style={{ height: 54 }}
                onClick={() => void handleVouch()}
              >
                Ask a classmate to vouch
              </button>
            </>
          )}
          <button type="button" className="btn hit-44 d" style={{ height: 54 }} onClick={openSignOutConfirm}>
            Sign out
          </button>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <button
              type="button"
              className="tinted b t-sub hit-44"
              style={{ height: 44, padding: '0 6px' }}
              disabled={checking}
              onClick={() => void check(true)}
            >
              {checking ? 'Checking…' : 'Check status'}
            </button>
            <p role="status" aria-live="polite" className="t-foot l2" style={{ margin: 0, textAlign: 'center' }}>
              {checkMessage}
            </p>
          </div>
        </div>
        <div style={{ height: 'calc(var(--sab) + 28px)' }} />
      </div>

      {signOutConfirm && (
        <div className="gate-confirm-scrim" onClick={() => setSignOutConfirm(false)}>
          <div
            ref={signOutAlertRef}
            tabIndex={-1}
            className="gate-confirm-alert"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="signout-confirm-title"
            onClick={(e) => e.stopPropagation()}
            style={{ outline: 'none' }}
          >
            <div className="at">
              <h2 id="signout-confirm-title" className="t-head" style={{ margin: 0 }}>Sign out of GSU Connect?</h2>
              <p className="l2 t-sub" style={{ margin: '6px 0 0' }}>
                You’ll need your matric number and password to get back in.
              </p>
            </div>
            <div className="ab">
              <button type="button" className="d hit-44" onClick={() => void confirmSignOut()} disabled={signingOut}>
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
              <button type="button" onClick={() => setSignOutConfirm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const StatusGateScreen: React.FC<StatusGateScreenProps> = props => <StatusGateScreenBody key={props.user.uid} {...props} />;
