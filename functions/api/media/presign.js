// Cloudflare Pages entry for POST /api/media/presign.
// The handler itself is the unchanged Node-style function in api/media/presign.js.
import handler from '../../../api/media/presign.js';
import { runNodeHandler } from '../../_lib/node-adapter.js';

export const onRequest = (context) => runNodeHandler(handler, context);
