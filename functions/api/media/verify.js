// Cloudflare Pages entry for POST /api/media/verify.
// The handler itself is the unchanged Node-style function in api/media/verify.js.
import handler from '../../../api/media/verify.js';
import { runNodeHandler } from '../../_lib/node-adapter.js';

export const onRequest = (context) => runNodeHandler(handler, context);
