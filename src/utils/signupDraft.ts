// Sign-up progress that survives a reload.
//
// Only steps 1 and 2 may be restored: name, matric/staff ID, department, level,
// recovery email and phone. The password, the confirmation and the ID photo are
// never written here — a crashed tab must not leave a password on disk.
//
// sessionStorage, not localStorage: the draft dies with the tab, and a shared
// device does not keep the last person's ID number for the next one.

export const SIGNUP_DRAFT_KEY = 'gsu_signup_draft_v1';
export const RESET_IDENTIFIER_KEY = 'gsu_forgot_identifier';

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
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const draft = parsed as SignupDraft;
    // Step 3 is never restored: consent and the proof choice are not stored, so a
    // reload returns to step 2 and the person re-confirms before creating.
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
  } catch {
    return null;
  }
}

export function writeSignupDraft(draft: SignupDraft): void {
  try {
    sessionStorage.setItem(
      SIGNUP_DRAFT_KEY,
      JSON.stringify({
        step: draft.step,
        fullName: draft.fullName ?? '',
        idNumber: draft.idNumber ?? '',
        department: draft.department ?? '',
        level: draft.level ?? '',
        email: draft.email ?? '',
        phone: draft.phone ?? '',
        accountType: draft.accountType === 'staff' ? 'staff' : 'student',
      }),
    );
  } catch {
    // Storage full or disabled: the form still works, it just will not restore.
  }
}

export function clearSignupDraft(): void {
  try {
    sessionStorage.removeItem(SIGNUP_DRAFT_KEY);
  } catch {
    // ignore
  }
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
