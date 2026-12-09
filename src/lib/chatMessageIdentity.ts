/** Only a conflict on the requested message's primary key can acknowledge a retry. */
export function isDuplicateMessageId(
  error: { code?: string; message?: string; details?: string | null },
  messageId: string,
): boolean {
  if (error.code !== '23505' || !messageId) return false;
  const details = error.details || '';
  // Postgres provides the actual conflicting key in its details. Do not treat
  // an unrelated uniqueness violation as delivery.
  return details.includes(`Key (id)=(${messageId})`) ||
    (!details && /messages_pkey/i.test(error.message || ''));
}
