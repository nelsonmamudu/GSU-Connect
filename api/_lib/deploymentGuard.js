// Deployment guard for the server-side API routes.
//
// Why this exists: the Vercel project's environment variables are set for
// `production`, `preview` *and* `development`, including the B2 write
// credentials (`B2_WRITE_ACCESS_KEY_ID`, `B2_WRITE_SECRET_ACCESS_KEY`) and the
// Supabase service-role secret. A preview deployment is a build of whatever
// branch someone pushed, served on a public URL. Giving every preview the
// production write credentials means one compromised or careless preview can
// write into the live media bucket, or worse, use the service-role key against
// the live database.
//
// The approved fix is twofold:
//   1. strip Preview/Development from the sensitive variables in the dashboard
//      (operator action, not code), and
//   2. keep a guard in code so that a preview build that *does* still receive
//      them cannot act on them.
//
// This is (2). It is deliberately a hard refusal rather than a warning: a route
// that cannot do its job should say so, not half-do it.
//
// `VERCEL_ENV` is set by Vercel to `production`, `preview` or `development`. It
// is absent locally, which is why an absent value is allowed: local `vercel dev`
// and the test suite must keep working. Anything else — including a value
// someone sets by hand to `staging` — is not production.

const PRODUCTION = 'production';

/** The deployment environment as Vercel reports it, or null off-platform. */
export function deploymentEnv(env = process.env) {
  const value = (env.VERCEL_ENV || '').trim().toLowerCase();
  return value || null;
}

/**
 * True only for a real production deployment.
 *
 * Off-platform (no `VERCEL_ENV`) counts as production for the purposes of
 * *allowing* the route, because the alternative is breaking local development
 * and the tests. The sensitive-credential check below is what protects us then:
 * the credentials still have to be present, and locally they usually are not.
 */
export function isProductionDeployment(env = process.env) {
  const value = deploymentEnv(env);
  return value === null || value === PRODUCTION;
}

/**
 * Whether a preview/development deployment must refuse to use production
 * credentials.
 *
 * Named for what it protects rather than how it works, so the call sites read
 * correctly: `if (blockedOutsideProduction()) return refuse(res);`
 */
export function blockedOutsideProduction(env = process.env) {
  return !isProductionDeployment(env);
}

/** Human-readable environment for logs and refusal messages. Never a secret. */
export function deploymentLabel(env = process.env) {
  return deploymentEnv(env) ?? 'local';
}

/**
 * Refuse a request because this deployment is not production.
 *
 * 503 rather than 403: nothing about the caller is wrong, the deployment simply
 * cannot serve this. No secrets, bucket names or key material in the body.
 */
export function refuseOutsideProduction(sendJson) {
  sendJson(503, {
    error: 'This endpoint is only available in production.',
    reason: 'non_production_deployment',
  });
}
