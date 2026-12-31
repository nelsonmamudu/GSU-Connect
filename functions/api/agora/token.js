// Cloudflare Pages entry for POST /api/agora/token.
// runNodeHandler copies context.env (AGORA_APP_ID, AGORA_APP_CERTIFICATE, the
// Supabase URL/keys) onto process.env before the Node-style handler runs.
import handler from '../../../api/agora/token.js';
import { runNodeHandler } from '../../_lib/node-adapter.js';

export const onRequest = (context) => runNodeHandler(handler, context);
