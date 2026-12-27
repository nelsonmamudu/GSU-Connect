import { replayChain } from '/home/user/GSU-Connect/supabase/tests/chain/run-chain.mjs';
const cur = await replayChain();
for (const sig of ['feature_flags_public()','my_confessions()','is_approved()']) {
  const row = cur.final.get(sig);
  console.log(sig, row ? JSON.stringify({acl:row.acl, anon:row.anon, auth:row.authenticated, sr:row.service_role}) : 'absent');
}
const hit = cur.history.filter(h => (h.changes||[]).some(c => c.signature === 'feature_flags_public()'));
for (const h of hit) console.log('changed at', h.file, JSON.stringify(h.changes.filter(c=>c.signature==='feature_flags_public()')));
