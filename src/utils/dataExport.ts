/**
 * Builds the "Download my data" file (build spec: data access).
 *
 * Media files (photos, voice notes, documents, proof documents) are not
 * embedded in the download. Chat messages carry their text, and material and
 * notice attachments carry their storage link only.
 */

export interface DataExportAccount {
  name: string;
  role: string;
  status: string;
  studentId: string;
  staffId: string;
  department: string;
  level: string;
  email: string;
  phone: string;
  graduationYear: number | null;
  alumni: boolean;
  joinedAt: string;
}

export interface DataExportNotice {
  title: string;
  body: string;
  audience: string;
  status: string;
  postedAt: string;
  decidedBy: string;
  decidedAt: string;
  declineReason: string;
}

export interface DataExportMaterial {
  title: string;
  courseCode: string;
  department: string;
  level: string;
  fileType: string;
  downloads: number;
  uploadedAt: string;
  fileUrl: string;
}

export interface DataExportMessage {
  chat: string;
  sentAt: string;
  text: string;
}

export interface MyDataExport {
  generatedAt: string;
  note: string;
  counts: { notices: number; materials: number; messages: number };
  account: DataExportAccount;
  notices: DataExportNotice[];
  materials: DataExportMaterial[];
  messages: DataExportMessage[];
}

const META_PREFIX = '__GSU_META__:';

/**
 * Chat messages are stored as a small metadata envelope. Return the readable
 * text, or a plain label when the message was a photo, voice note or file.
 */
export function readMessageText(
  content: string | null | undefined,
  mediaType?: string | null,
  fileName?: string | null
): string {
  const raw = typeof content === 'string' ? content : '';
  let text = '';
  if (raw.startsWith(META_PREFIX)) {
    try {
      const parsed = JSON.parse(raw.slice(META_PREFIX.length)) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.text === 'string') text = parsed.text;
        if (!text && typeof parsed.fileName === 'string') text = parsed.fileName;
      }
    } catch {
      text = '';
    }
  } else {
    text = raw;
  }

  text = text.trim();
  if (text) return text;
  if (fileName) return `[file] ${fileName}`;
  if (mediaType === 'audio') return '[voice note]';
  if (mediaType === 'image') return '[photo]';
  if (mediaType === 'pdf' || mediaType === 'document') return '[document]';
  return '[message with no text]';
}

export function buildMyDataExport(input: {
  account: DataExportAccount;
  notices: DataExportNotice[];
  materials: DataExportMaterial[];
  messages: DataExportMessage[];
  generatedAt?: string;
}): MyDataExport {
  return {
    generatedAt: input.generatedAt || new Date().toISOString(),
    note:
      'This is a copy of the account details, notices, study materials and chat messages you created on GSU Connect. ' +
      'Photos, voice notes, documents and verification files are not included in this download; notice and material attachments are listed by link only.',
    counts: {
      notices: input.notices.length,
      materials: input.materials.length,
      messages: input.messages.length,
    },
    account: input.account,
    notices: input.notices,
    materials: input.materials,
    messages: input.messages,
  };
}
