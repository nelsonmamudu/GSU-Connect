/**
 * Final §2 `GR` initials gradients: deterministic per name/user id so named
 * authors and reply writers without a photo don't all share one flat green disc.
 * Kept outside the eager `UserAvatar` chunk; imported by lazy feed/post/search views.
 */
const INITIALS_GRADIENTS = [
  'from-[#34d399] to-[#0a7a4f]',
  'from-[#fbbf24] to-[#d97706]',
  'from-[#60a5fa] to-[#2563eb]',
  'from-[#f472b6] to-[#db2777]',
  'from-[#a78bfa] to-[#7c3aed]',
  'from-[#2dd4bf] to-[#0d9488]',
  'from-[#3b6b5a] to-[#0b3d2e]',
] as const;

export function avatarGradientClass(seed: string): string {
  let hash = 0;
  const key = seed.trim().toLowerCase() || 'gsu';
  for (let i = 0; i < key.length; i += 1) {
    hash = (Math.imul(hash, 31) + key.charCodeAt(i)) | 0;
  }
  return `bg-gradient-to-br text-white ${INITIALS_GRADIENTS[Math.abs(hash) % INITIALS_GRADIENTS.length]}`;
}
