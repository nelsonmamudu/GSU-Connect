import {getGraduationClassYear, graduationLevelLabel} from './graduationClass';

export const minPasswordLength = 8;

/**
 * ~100 of the most-used passwords worldwide (plus the obvious local ones).
 * Compared case-insensitively against the whole password. Spaces are allowed in
 * passwords and passwords are never trimmed — only this comparison normalises.
 */
const COMMON_PASSWORDS = new Set([
  '123456', '1234567', '12345678', '123456789', '1234567890', '12345', '12345678910',
  'password', 'password1', 'password12', 'password123', 'password1234', 'passw0rd',
  'p@ssword', 'p@ssw0rd', 'passwords', 'password!', 'password@123',
  'qwerty', 'qwerty1', 'qwerty12', 'qwerty123', 'qwertyui', 'qwertyuiop', 'qwerty1234',
  '1q2w3e4r', '1q2w3e4r5t', '1qaz2wsx', 'zaq12wsx', 'qazwsx', 'qazwsxedc',
  'abc123', 'abcd1234', 'abc12345', 'a1b2c3d4', 'abcdefgh', 'abcdefg1', 'iloveyou',
  'iloveyou1', 'admin', 'admin1', 'admin123', 'admin1234', 'administrator',
  'letmein', 'letmein1', 'letmein123', 'welcome', 'welcome1', 'welcome123',
  'monkey', 'monkey1', 'dragon', 'football', 'baseball', 'sunshine', 'princess',
  'superman', 'batman', 'trustno1', 'master', 'master1', 'shadow', 'michael',
  'jennifer', 'jordan23', 'harley', 'ranger', 'buster', 'soccer', 'hockey',
  'killer', 'george', 'sexy', 'andrew', 'charlie', 'thomas', 'robert', 'daniel',
  '00000000', '11111111', '22222222', '33333333', '12341234', '12121212',
  '11223344', '87654321', '987654321', '000000', '111111',
  'chocolate', 'computer', 'internet', 'samsung', 'iphone', 'android',
  'gsuconnect', 'gsu2026', 'gsu2025', 'gsuconnect1', 'gombe', 'gombe2026',
  'university', 'student', 'student1', 'student123', 'school123', 'nigeria',
  'nigeria1', 'naija123', 'correcthorsebatterystaple',
]);

/** Lowercase, letters and digits only — for comparing against identity data. */
function comparable(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function looksCommon(password: string): boolean {
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) return true;
  // "Password1!" is the same guess as "password1".
  return COMMON_PASSWORDS.has(lower.replace(/[^a-z0-9]/g, ''));
}

/** Live, non-secret checklist state shared by password recovery UI and tests. */
export function passwordRuleState(value: string) {
  return {
    longEnough: value.length >= minPasswordLength,
    hasLetter: /[A-Za-z]/.test(value),
    hasNumber: /\d/.test(value),
    notCommon: Boolean(value) && !looksCommon(value),
  };
}

export interface PasswordIdentity {
  /** Full name as typed at sign-up / on the profile. */
  name?: string | null;
  /** Matric number or staff ID. */
  idNumber?: string | null;
  email?: string | null;
  phone?: string | null;
}

/**
 * The one password rule set, shared by sign-up, reset and change-password.
 * Returns the first failure as a sentence for inline display, or ''.
 *
 * Never trims and never rejects spaces: a leading or trailing space is a
 * legitimate character in a password.
 */
export function passwordError(value: string, identity?: PasswordIdentity): string {
  if (!value) return 'Enter a password.';
  if (value.length < minPasswordLength) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(value)) return 'Password must include at least one letter.';
  if (!/\d/.test(value)) return 'Password must include at least one number.';

  if (looksCommon(value)) {
    return 'That password is too common. Choose something less guessable.';
  }

  const attempt = comparable(value);
  if (attempt.length >= 3 && identity) {
    const candidates: Array<[string | null | undefined, string]> = [
      [identity.idNumber, 'ID number'],
      [identity.phone, 'phone number'],
      [identity.email, 'email address'],
      [identity.name, 'name'],
    ];
    for (const [raw, label] of candidates) {
      if (!raw) continue;
      const target = comparable(raw);
      if (target.length >= 3 && (attempt === target || attempt.includes(target))) {
        return `Password cannot be your ${label}.`;
      }
      // Name: also catch "aminabello123" from "Amina Bello".
      if (label === 'name') {
        const parts = raw.toLowerCase().split(/\s+/).map(comparable).filter((p) => p.length >= 3);
        if (parts.length > 0 && parts.every((part) => attempt.includes(part))) {
          return 'Password cannot be your name.';
        }
      }
    }
  }

  return '';
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong' | 'Excellent';
}

// Lightweight, dependency-free strength estimate. The rule set in
// passwordError() is what actually blocks submission; this only measures.
export function passwordStrength(value: string): PasswordStrength {
  if (!value) return { score: 0, label: 'Too weak' };
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  if (looksCommon(value)) score = 0;
  const clamped = Math.max(0, Math.min(4, score)) as PasswordStrength['score'];
  const labels: PasswordStrength['label'][] = ['Too weak', 'Weak', 'Fair', 'Strong', 'Excellent'];
  return { score: clamped, label: labels[clamped] };
}

export function graduateError(year: number = getGraduationClassYear()) {
  return `Graduate is only for the ${graduationLevelLabel(year)}. Otherwise, choose your current numeric level.`;
}
export function validateGraduate(account: string, level: string, selected: boolean, year?: number) {
  const configured = getGraduationClassYear();
  if (!selected && !/^class of /i.test(level) && year === undefined) return;
  if (
    account !== 'student' ||
    !selected ||
    year !== configured ||
    level !== graduationLevelLabel(configured)
  ) {
    throw new Error(graduateError(configured));
  }
}
export const chooseLevelMessage = "Choose the student's level first";
export function clearLevelWarning<T extends {uid:string; text:string}>(message:T|null, uid:string, selection:string) {
  return selection && message?.uid === uid && message.text === chooseLevelMessage ? null : message;
}
export function levelDifference(requested:string, confirmed:string) {
  return confirmed && confirmed !== requested ? `Differs from requested level ${requested}` : '';
}
