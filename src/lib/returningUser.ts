// Remembers this device has signed in before, so the next sign-out opens the
// sign-in screen directly instead of repeating the Welcome screen.
const KEY = 'gsu_returning';

export function isReturningUser(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberReturningUser(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
}
