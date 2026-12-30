// Sign-up progress that survives a reload, and the thinner copy that survives a kill.
//
// Only steps 1 and 2 may be restored: name, matric/staff ID, department, level,
// recovery email and phone. The password, the confirmation and the ID photo are
// never written here — a crashed tab must not leave a password on disk.
//
// sessionStorage, not localStorage: the draft dies with the tab, and a shared
// device does not keep the last person's ID number for the next one.
//
// Door Book p.532 changes one thing: "We couldn't send your sign-up · Your answers are saved
// on this phone" is a promise the user hears *after the submit has already failed*, and the app
// can be swiped away in the next hour. A tab-scoped draft does not survive that, so the same
// answers are also written to localStorage (`persistSignupDraft`). Two things keep that safe:
//
//   · the surviving copy is a field whitelist written one key at a time, so a password, a
//     confirmation, an ID photo, a Turnstile token or any field added later can only reach disk
//     if this file is edited deliberately — and `SENSITIVE_KEYS` says out loud what may never;
//   · the surviving copy never unlocks anything. Coming back from it resumes at the step where
//     the password is typed again and the ID photo is chosen again, and it ages out in 30 days.

export const SIGNUP_DRAFT_KEY = 'gsu_signup_draft_v1';
export const RESET_IDENTIFIER_KEY = 'gsu_forgot_identifier';
export const SIGNUP_SURVIVE_KEY = 'gsu_signup_survive_v1';

/** Never in either store. Kept as a constant so a test can assert the written JSON excludes them. */
export const SENSITIVE_KEYS = ['password', 'confirmPassword', 'idPhoto', 'photo', 'turnstileToken'] as const;

/** How long a kill-surviving draft may sit on the phone before it is dropped. */
export const SIGNUP_SURVIVE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface SignupDraft {
  step?: 1 | 2;
  fullName?: string;
  idNumber?: string;
  department?: string;
  level?: string;
  email?: string;
  phone?: string;
  accountType?: 'student' | 'staff';
}

export function readSignupDraft(): SignupDraft | null {
  try {
    const raw = sessionStorage.getItem(SIGNUP_DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    // Step 3 is never restored: consent and the proof choice are not stored, so a reload returns to
    // step 2 and the person re-confirms before creating.
    return normalizeDraft(parsed);
  } catch {
    return null;
  }
}

/** Shape check plus the step cap. Shared by the tab draft and the surviving draft. */
function normalizeDraft(parsed: unknown): SignupDraft | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const draft = parsed as SignupDraft;
  // Step 3 is never restored: consent and the proof choice are not stored, so a reload returns to
  // step 2 and the person re-confirms before creating.
  return {
    fullName: typeof draft.fullName === 'string' ? draft.fullName : '',
    idNumber: typeof draft.idNumber === 'string' ? draft.idNumber : '',
    department: typeof draft.department === 'string' ? draft.department : '',
    level: typeof draft.level === 'string' ? draft.level : '',
    email: typeof draft.email === 'string' ? draft.email : '',
    phone: typeof draft.phone === 'string' ? draft.phone : '',
    accountType: draft.accountType === 'staff' ? 'staff' : 'student',
    step: draft.step === 2 ? 2 : 1,
  };
}

export function writeSignupDraft(draft: SignupDraft): void {
  const clean = {
    step: draft.step,
    fullName: draft.fullName ?? '',
    idNumber: draft.idNumber ?? '',
    department: draft.department ?? '',
    level: draft.level ?? '',
    email: draft.email ?? '',
    phone: draft.phone ?? '',
    accountType: draft.accountType === 'staff' ? 'staff' : 'student',
  } as const;
  try {
    sessionStorage.setItem(SIGNUP_DRAFT_KEY, JSON.stringify(clean));
  } catch {
    // Storage full or disabled: the form still works, it just will not restore.
  }
  persistSignupDraft(clean);
}

/**
 * The p.532 copy: the same answers, in localStorage, so they are still there after the app is
 * swiped away or the phone restarts. Written field by field from the shape above — a `password`,
 * a `confirmPassword`, an `idPhoto` or anything added to `SignupDraft` later cannot ride along by
 * accident, because there is no spread and no `JSON.stringify(draft)`.
 */
export function persistSignupDraft(draft: SignupDraft): void {
  try {
    localStorage.setItem(
      SIGNUP_SURVIVE_KEY,
      JSON.stringify({
        fullName: draft.fullName ?? '',
        idNumber: draft.idNumber ?? '',
        department: draft.department ?? '',
        level: draft.level ?? '',
        email: draft.email ?? '',
        phone: draft.phone ?? '',
        accountType: draft.accountType === 'staff' ? 'staff' : 'student',
        // What the returning user has to give again. Not a hint — a record of what is missing.
        needsPassword: true,
        needsProof: true,
        savedAt: Date.now(),
      }),
    );
  } catch {
    // Private mode / quota: "saved on this phone" quietly becomes true only for this session.
  }
}

/** The surviving draft, or null when there is none, it is stale, or it names a field it must not. */
export function readSurvivingSignupDraft(): (SignupDraft & { savedAt?: number }) | null {
  try {
    const raw = localStorage.getItem(SIGNUP_SURVIVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const rec = parsed as Record<string, unknown>;
    // A stored record that carries a secret is deleted on sight rather than trusted and filtered.
    if (SENSITIVE_KEYS.some((k) => rec[k] !== undefined && rec[k] !== '')) {
      localStorage.removeItem(SIGNUP_SURVIVE_KEY);
      return null;
    }
    const savedAt = typeof rec.savedAt === 'number' ? rec.savedAt : 0;
    if (savedAt && Date.now() - savedAt > SIGNUP_SURVIVE_TTL_MS) {
      localStorage.removeItem(SIGNUP_SURVIVE_KEY);
      return null;
    }
    const draft = normalizeDraft(rec);
    return draft ? { ...draft, savedAt } : null;
  } catch {
    return null;
  }
}

export function clearSurvivingSignupDraft(): void {
  try {
    localStorage.removeItem(SIGNUP_SURVIVE_KEY);
  } catch {
    // ignore
  }
}

/** Sign-up succeeded (or was abandoned on purpose): both copies go, tab and phone. */
export function clearSignupDraft(): void {
  clearSurvivingSignupDraft();
  try {
    sessionStorage.removeItem(SIGNUP_DRAFT_KEY);
  } catch {
    // ignore
  }
}

/** True when this phone is holding sign-up answers that a killed app would have lost. */
export function hasResumableSignup(): boolean {
  return readSurvivingSignupDraft() !== null;
}

/**
 * The identifier a "request a new link" screen should prefill.
 *
 * The last identifier this device actually submitted to Forgot password wins:
 * someone coming back from an expired link is resuming that request, not a
 * sign-up. Only when no reset attempt was ever made does the sign-up draft's ID
 * stand in. Never read from an expired link itself.
 */
export function prefillResetIdentifier(): string {
  try {
    const remembered = sessionStorage.getItem(RESET_IDENTIFIER_KEY);
    if (remembered) return remembered;
  } catch {
    // Storage disabled: fall through to the draft.
  }
  return readSignupDraft()?.idNumber || '';
}

export function rememberResetIdentifier(identifier: string): void {
  try {
    const clean = identifier.trim();
    if (clean) sessionStorage.setItem(RESET_IDENTIFIER_KEY, clean);
  } catch {
    // ignore
  }
}
