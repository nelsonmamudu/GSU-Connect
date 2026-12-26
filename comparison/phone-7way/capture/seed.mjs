/** Deterministic extra data so every message type and list state is reachable. Test data only. */
import fs from 'node:fs'; import path from 'node:path'; import { MOCK } from './lib.mjs';
const D = import.meta.dirname; const C = (n) => `00000000-0000-4000-8000-0000000000c${n}`;
const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
const env = (o) => `__GSU_META__:${JSON.stringify({ __gsu: 1, text: '', ...o })}`;
const post = (t, b) => fetch(`${MOCK}/rest/v1/${t}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
export const photo = path.resolve(D, '../../../public/post-photo-campus.jpg'); export const pdf = path.join(D, 'fixtures/sample.pdf');
const photoURI = 'data:image/jpeg;base64,' + fs.readFileSync(photo).toString('base64');
function wav(sec = 4) { const r = 8000, n = r * sec, b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(r, 24); b.writeUInt32LE(r, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); for (let i = 0; i < n; i++) b[44 + i] = 128 + 30 * Math.sin(i / 6); return 'data:audio/wav;base64,' + b.toString('base64'); }
export async function reset({ rich = true } = {}) {
  await fetch(`${MOCK}/__reset`, { method: 'POST' }); if (!rich) return;
  const dm = C(3), g = C(1); const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const M = [
    [dm, 'u-ibrahim', 200, { text: 'Look at the new reading room.', messageType: 'image', mimeType: 'image/jpeg', fileSizeBytes: 281000 }, { media_url: photoURI, file_name: 'reading-room.jpg' }],
    [dm, 'u-me', 190, { messageType: 'voice', audioDurationSec: 14 }, { media_url: wav() }],
    [dm, 'u-ibrahim', 180, { text: 'Past questions, 2019 to 2024.', messageType: 'document', mimeType: 'application/pdf', fileSizeBytes: 2516582 }, { media_url: 'chat-files/seed/csc205.pdf', file_name: 'CSC205-past-questions.pdf' }],
    [dm, 'u-me', 170, { text: 'This is perfect, thank you!', replyToSenderName: 'Ibrahim Sani', replyToSnippet: 'CSC205-past-questions.pdf', replyToMessageType: 'document' }],
    [dm, 'u-ibrahim', 160, { text: 'The 8am CSC 205 slot is unchanged.', isForwarded: true, forwardedFromName: 'Dr. Emeka Okafor' }],
    [dm, 'u-ibrahim', 150, { messageType: 'contact', contactUid: 'u-fatima', contactName: 'Fatima Abdullahi' }],
    [dm, 'u-me', 140, { text: 'I will bring two copies.', editedAt: ago(139) }],
    [dm, 'u-ibrahim', 130, { text: '' }, { is_deleted: true }],
    [dm, 'u-ibrahim', 120, { text: 'Missed voice call', messageType: 'call', callOutcome: 'missed', callDurationSec: 0 }],
    [dm, 'u-me', 110, { text: 'Voice call · 3:07', messageType: 'call', callOutcome: 'completed', callDurationSec: 187 }],
    [dm, 'u-ibrahim', 100, { text: 'My ID card, for the check-in.', messageType: 'image', mimeType: 'image/jpeg', fileSizeBytes: 281000 }, { media_url: photoURI, file_name: 'view-once.jpg', is_view_once: true }],
    [dm, 'u-ibrahim', 95, { text: 'Campus map: https://gsuconnect.com' }],
    [g, 'u-yusuf', 200, { messageType: 'poll', pollQuestion: 'When should we meet for ENV 201 revision?', pollOptions: ['Friday 4pm', 'Saturday 10am', 'Sunday 2pm'], pollVotes: { 'u-ibrahim': 0, 'u-yusuf': 1, 'u-halima': 0 } }],
    [g, 'u-ibrahim', 120, { messageType: 'event', eventTitle: 'ENV 201 revision', eventDate: day(2), eventTime: '16:00', eventVenue: 'Main Library, 2nd floor', eventNotes: 'Bring your soil sampling data.' }],
    [g, 'u-yusuf', 60, { text: 'Photo from the field trip.', messageType: 'image', mimeType: 'image/jpeg', fileSizeBytes: 281000 }, { media_url: photoURI, file_name: 'field-trip.jpg' }],
    [g, 'u-me', 30, { text: 'Great shot. I am free on Friday.' }, { reactions: { 'u-yusuf': '❤️', 'u-ibrahim': '👍' } }],
  ];
  for (const [i, [chat_id, sender_id, m, meta, extra = {}]] of M.entries()) await post('messages', { id: `s${String(i + 1).padStart(2, '0')}`, chat_id, sender_id, content: env(meta), created_at: ago(m), ...extra });
}
/**
 * Library and notice files point at example.invalid in the mock: serve a real PDF.
 * Media uploads go through /api/media/* (Vercel + Backblaze in production): answer
 * them here so the success states can be reached. `uploads: false` leaves them off.
 */
export const fileRoutes = async (ctx, { uploads = true } = {}) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }; const store = new Map(); let last = null;
  await ctx.route(/example\.invalid/, (r) => r.fulfill({ path: pdf, contentType: 'application/pdf', headers: cors }));
  await ctx.route(/\/storage\/v1\/object\/sign\//, (r) => { const u = r.request().url(); const isPdf = /\.pdf|\.docx?/i.test(u); if (r.request().method() === 'OPTIONS') return r.fallback(); if (r.request().method() === 'POST') return r.fulfill({ json: { signedURL: u.replace(/^.*\/storage\/v1/, '').split('?')[0] + '?token=qa' }, headers: cors }); return r.fulfill({ path: isPdf ? pdf : photo, contentType: isPdf ? 'application/pdf' : 'image/jpeg', headers: cors }); });
  if (!uploads) return;
  await ctx.route(/\/api\/media\/presign/, (r) => { let b = {}; try { b = r.request().postDataJSON(); } catch {} const id = `u${store.size + 1}`; store.set(id, null); last = b.contentType || b.type || 'application/octet-stream'; return r.fulfill({ json: { uploadUrl: `https://media.test/put/${id}`, uploadToken: id, contentType: last }, headers: cors }); });
  await ctx.route(/media\.test\/put\//, (r) => { if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors }); const id = r.request().url().split('/').pop(); store.set(id, { body: r.request().postDataBuffer(), type: r.request().headers()['content-type'] || last }); return r.fulfill({ status: 200, body: '', headers: cors }); });
  await ctx.route(/\/api\/media\/verify/, (r) => { const id = r.request().postDataJSON().uploadToken; return r.fulfill({ json: { key: id, publicUrl: `https://media.test/get/${id}`, contentType: store.get(id)?.type }, headers: cors }); });
  // The stored type decides which sample file comes back; the browser does not expose Blob upload bytes.
  await ctx.route(/media\.test\/get\/|media\.gsuconnect\.com/, (r) => { const t = store.get(r.request().url().split('?')[0].split('/').pop())?.type || 'image/jpeg'; const o = store.get(r.request().url().split('/').pop()); return /pdf/.test(t) ? r.fulfill({ path: pdf, contentType: t, headers: cors }) : /image/.test(t) ? r.fulfill({ path: photo, contentType: 'image/jpeg', headers: cors }) : r.fulfill({ body: o?.body || Buffer.alloc(0), contentType: t, headers: cors }); });
};
export { C };
