/** Convert a CSS time token into milliseconds for Web Animations API options. */
export function cssTimeToMs(value: string, fallbackMs = 430): number {
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(ms|s)$/i.exec(value.trim());
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const milliseconds = match[2].toLowerCase() === 's' ? amount * 1000 : amount;
  return Number.isFinite(milliseconds) && milliseconds >= 0 ? milliseconds : fallbackMs;
}
