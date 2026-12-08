/**
 * Final §2 `GR` initials gradients: six deterministic brand gradients with
 * crisp white initials so every member without a photo gets accessible contrast.
 */
const INITIALS_GRADIENTS = [
  'from-[#0a7a4f] to-[#0b3d2e]',
  'from-[#b34700] to-[#7a2a00]',
  'from-[#0b5fcc] to-[#063a75]',
  'from-[#8e3cc7] to-[#3d1264]',
  'from-[#0e7c8c] to-[#073f4a]',
  'from-[#c22343] to-[#5e1230]',
] as const;

export function avatarGradientClass(seed: string): string {
  let hash = 0;
  const key = seed.trim().toLowerCase() || 'gsu';
  for (let i = 0; i < key.length; i += 1) {
    hash = (Math.imul(hash, 31) + key.charCodeAt(i)) | 0;
  }
  return `bg-gradient-to-br text-white ${INITIALS_GRADIENTS[Math.abs(hash) % INITIALS_GRADIENTS.length]}`;
}
