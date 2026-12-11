import type { ChatThread } from '../types';

/** Display metadata only. Never use a presentation kind to grant membership,
 * sending, moderation or account privileges; those remain server-authorized. */
export function isOfficialChat(chat: ChatThread): boolean {
  return chat.sourceGroupType === 'announcement' || chat.sourceGroupType === 'faculty';
}

/** Honor legacy explicit level snapshots when no graduation-year cohort exists.
 * A display name alone is not evidence that a room is official or a cohort. */
export function storedChatLevel(chat: ChatThread): string | null {
  const level = (chat.level || '').trim();
  const numeric = level.match(/^(\d{3})(?:L|\s*Level)?$/i);
  if (numeric) return `${numeric[1]} Level`;
  if (/^class of \d{4}$/i.test(level) || /^alumni$/i.test(level)) return level;
  return null;
}
