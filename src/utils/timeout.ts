/**
 * A ceiling on how long a network call may take before the UI gives up.
 *
 * Supabase's client has no per-call abort signal, so a stalled request cannot be
 * cancelled — the app simply stops waiting and reports the standard network
 * error, which is the same answer a dropped connection gives. Without this, a
 * half-open connection leaves the button spinning forever.
 */
export const REQUEST_TIMEOUT_MS = 12000;

/** Worded to match `formatAuthError`'s network branch, so every screen agrees. */
export const REQUEST_TIMEOUT_MESSAGE =
  'Network request failed. Please check your internet connection and try again.';

export function withTimeout<T>(
  work: PromiseLike<T>,
  ms: number = REQUEST_TIMEOUT_MS,
  message: string = REQUEST_TIMEOUT_MESSAGE,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(message));
    }, ms);
    Promise.resolve(work).then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}
