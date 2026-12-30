// The redesigned Pulse has no "What's happening on campus?" trigger; the composer opens from
// Create → Post, and the sheet keeps that wording as its placeholder. Test-only helper.
export async function openNewPost(page) {
  await page.getByRole('button', {name: 'Create', exact: true}).click();
  await page.getByRole('button', {name: 'Post', exact: true}).click();
}
