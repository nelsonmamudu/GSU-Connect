// Cloudflare Pages entry for GET/POST /api/proof-cleanup.
// The handler itself is the unchanged Node-style function in api/proof-cleanup.js.
// The daily trigger is the gsu-connect-proof-cron Worker (cloudflare/proof-cron).
import handler from '../../api/proof-cleanup.js';
import { runNodeHandler } from '../_lib/node-adapter.js';

export const onRequest = (context) => runNodeHandler(handler, context);
