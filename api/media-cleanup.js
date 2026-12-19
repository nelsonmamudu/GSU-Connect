// Only one narrow message producer is wired; no scheduler is active. Do not
// enable this endpoint until object-reference and key-reuse checks are complete.
import { createClient } from '@supabase/supabase-js';
import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { timingSafeEqual } from 'node:crypto';
import { blockedOutsideProduction } from './_lib/deploymentGuard.js';

const allowedB2 = new Set(['avatars', 'chat-media', 'resources']);
const allowedSupabase = new Set(['avatars', 'chat-media', 'resources', 'chat-files', 'notice-attachments', 'id-cards']);

export function createB2Remover(client, bucket) {
  return key => client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function drainMediaQueue(db, removeB2) {
  const { data, error } = await db.rpc('claim_media_deletions', { p_limit: 25 });
  if (error) throw error;
  let completed = 0;
  let failed = 0;
  for (const item of data || []) {
    let success = false;
    try {
      // Never trust data returned by the database as a reason to expand the
      // provider scope; SQL constraints are an independent second boundary.
      const validKey = typeof item.object_key === 'string' && item.object_key.length > 0 &&
        item.object_key.length <= 1024 && !item.object_key.startsWith('/') &&
        !item.object_key.includes('..') && !item.object_key.includes('\\');
      if (!validKey) throw new Error('invalid key');
      // Fail closed if the lease expired, references remain, or the database
      // does not yet support this bucket's reference model.
      const preflight = await db.rpc('media_deletion_preflight', { p_id: item.id, p_lease: item.lease_id });
      if (preflight.error || preflight.data !== true) throw new Error('deletion not cleared');
      if (item.provider === 'b2' && allowedB2.has(item.bucket)) {
        await removeB2(`${item.bucket}/${item.object_key}`);
      } else if (item.provider === 'supabase' && allowedSupabase.has(item.bucket)) {
        const result = await db.storage.from(item.bucket).remove([item.object_key]);
        if (result.error) throw result.error;
      } else throw new Error('invalid provider or bucket');
      success = true;
    } catch { /* Persist a retry without exposing object paths or credentials. */ }
    const result = await db.rpc('finish_media_deletion', { p_id: item.id, p_lease: item.lease_id, p_success: success });
    if (result.error || result.data !== true) throw new Error('queue completion failed');
    if (success) completed++; else failed++;
  }
  return { completed, failed };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const secret = process.env.CRON_SECRET || '';
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(req.headers.authorization || '');
  if (!secret || actual.length !== expected.length || !timingSafeEqual(actual, expected)) return res.status(401).json({ error: 'Unauthorized' });
  // This endpoint is shipped with the app, even without a cron. A shared
  // reference may be created after preflight and keys can be overwritten.
  // An environment variable must not accidentally enable destructive work.
  return res.status(503).json({ error: 'Media cleanup disabled pending safety review' });
}

// Reserved for the future reviewed worker deployment, not reachable from the
// HTTP handler above. Do not expose until provider-safe fencing is implemented.
export async function runConfiguredMediaCleanup() {
  if (blockedOutsideProduction()) throw new Error('Cleanup unavailable outside production');
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.GSU_SUPABASE_SECRET_KEY;
  const accessKeyId = process.env.B2_WRITE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.B2_WRITE_SECRET_ACCESS_KEY;
  const bucket = process.env.B2_BUCKET_NAME;
  const endpoint = process.env.B2_ENDPOINT;
  const region = process.env.B2_REGION;
  if (!url || !serviceKey) throw new Error('Cleanup not configured');
  try {
    const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const s3 = accessKeyId && secretAccessKey && bucket && endpoint && region
      ? new S3Client({ endpoint, region, credentials: { accessKeyId, secretAccessKey } })
      : null;
    const removeB2 = s3 ? createB2Remover(s3, bucket) : async () => { throw new Error('B2 not configured'); };
    const result = await drainMediaQueue(db, removeB2);
    return result;
  } catch {
    throw new Error('Cleanup incomplete; queue retained');
  }
}
