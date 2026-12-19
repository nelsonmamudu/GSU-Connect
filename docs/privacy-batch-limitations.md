# Data and privacy rollout limitations

- Supabase Storage bucket settings enforce the configured byte ceiling and the
  declared MIME type, not file-byte signature. Public B2 uploads go directly
  from the browser to B2 with a presigned PUT. The presign route now rejects
  declared MIME types outside its per-prefix allowlist, but it cannot inspect
  bytes or enforce a maximum upload size. Do not claim B2 uploads are fully
  validated until a bounded server-side ingestion/scanning design is deployed.
- CDN `nosniff` is covered for hits, misses and HEAD. The media deletion worker
  remains hard-disabled pending its reference and key-reuse fencing. No cache
  purge has been implemented or tested; neither a database queue record nor an
  object deletion alone proves cached copies have disappeared.
- Data export pages each category and fails on query errors. It is assembled
  across separate requests, not a transactionally consistent snapshot: concurrent
  changes can affect the result. It includes only rows currently retained by
  the application and describes excluded categories inside the file.
- `consent_events` records future signups; it does not invent historical events.
  It stores a document hash only when an owner-verified mapping for that version
  exists. Otherwise it is null, including on staging. Legacy acceptance is
  exported from `signup_consent` with unknown hash. Exact published bytes and
  retention expectations need owner verification. The event table disallows
  direct update/deletion, but deletes cascade with account deletion.
- Apply migrations and ship the updated proof client together: old clients
  directly updating `profiles.id_card_path` will be denied. The new RPC checks
  active session, ownership, object existence and pending/rejected status.
