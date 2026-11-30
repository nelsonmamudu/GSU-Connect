#!/usr/bin/env node
/**
 * Prints the generated matrix block for the capability migration from
 * src/config/capabilities.ts.
 *
 * The migration embeds this block verbatim between the BEGIN/END markers, and
 * tests/capability-seed.test.ts regenerates it and compares, so the database
 * seed and the app matrix cannot drift apart.
 *
 *   npx tsx scripts/emit-capability-seed.mjs
 */
import { CAPABILITIES, CAPABILITY_ROLES, ROLES } from '../src/config/capabilities.ts';

const sqlString = (value) => `'${String(value).replace(/'/g, "''")}'`;

const roles = CAPABILITY_ROLES.map(
  (role) =>
    `  (${sqlString(role)}, ${sqlString(ROLES[role].label)}, ${sqlString(ROLES[role].scope)}, ` +
    `${ROLES[role].grantOnly ? 'true' : 'false'}, ${sqlString(ROLES[role].summary)})`
).join(',\n');

const capabilities = CAPABILITIES.map(
  (capability) =>
    `  (${sqlString(capability.id)}, ${sqlString(capability.group)}, ${sqlString(capability.label)})`
).join(',\n');

// Dedupe: role_capabilities is keyed by (role, capability), so a repeated entry
// would silently vanish on apply and make the row count disagree with the app.
const grants = CAPABILITY_ROLES.flatMap((role) =>
  [...new Set(ROLES[role].capabilities)].map(
    (capability) => `  (${sqlString(role)}, ${sqlString(capability)})`
  )
).join(',\n');

process.stdout.write(
  `-- BEGIN GENERATED MATRIX (scripts/emit-capability-seed.mjs) — do not edit by hand
insert into public.capability_roles (role, label, scope_tier, grant_only, summary) values
${roles}
on conflict (role) do update
  set label = excluded.label,
      scope_tier = excluded.scope_tier,
      grant_only = excluded.grant_only,
      summary = excluded.summary;

insert into public.capabilities (id, grouping, label) values
${capabilities}
on conflict (id) do update
  set grouping = excluded.grouping,
      label = excluded.label;

insert into public.role_capabilities (role, capability) values
${grants}
on conflict do nothing;
-- END GENERATED MATRIX
`
);
