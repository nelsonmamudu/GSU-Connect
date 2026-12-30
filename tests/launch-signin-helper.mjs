// Shared sign-in route for browser suites, following the redesigned first-run path:
// the launch intros are marked seen and the FillMyFeed setup is marked done, then the
// test goes Get started-equivalent → "I already have an account" → Welcome "Sign in".
// Test-only helper: it changes no app code.
const SEED = () => {
  try {
    localStorage.setItem('gsu:launch-welcome-seen', '1');
    localStorage.setItem('gsu:feed-setup', JSON.stringify({ done: true, at: '2026-01-01T00:00:00.000Z', courses: [], interests: [], hostel: '', connections: [] }));
  } catch {}
};

// navigate:false keeps the page's current path (deep links) by seeding and reloading it instead.
export async function openSignInRoom(page, base, { navigate = true } = {}) {
  await page.addInitScript(SEED);
  if (navigate) await page.goto(base);
  else {
    await page.evaluate(SEED);
    await page.reload();
  }
  const already = page.getByRole('button', { name: 'I already have an account', exact: true });
  const signIn = page.getByRole('button', { name: 'Sign in', exact: true });
  // The launch screen animates in, so wait for whichever door appears first.
  await already.or(signIn).first().waitFor({ state: 'visible', timeout: 15000 });
  if (await already.isVisible().catch(() => false)) await already.click();
  await signIn.click();
}

// Stops on the redesigned Welcome (the screen that carries the Door Book welcome copy and its
// "Sign in" button): launch door → "I already have an account" → "Back to welcome".
export async function openWelcome(page, base) {
  await openSignInRoom(page, base);
  await page.getByRole('button', { name: 'Back to welcome', exact: true }).click();
}
