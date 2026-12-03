import { passwordStrength } from '../utils/entryRules';

interface PasswordStrengthMeterProps {
  value: string;
  /** Show the textual label ("Strong") next to the bars. */
  showLabel?: boolean;
  /** Keep the empty-state bars and “Too weak” label visible. */
  showWhenEmpty?: boolean;
  /**
   * Id for the label text. Point the password field's `aria-describedby` at it
   * so the rating is announced as it changes; the bars themselves stay silent.
   */
  labelId?: string;
  className?: string;
}

/**
 * Four-segment strength indicator. Purely advisory — the database enforces the
 * 8-character minimum, so this never blocks submission on its own.
 */
export function PasswordStrengthMeter({
  value,
  showLabel = true,
  showWhenEmpty = false,
  labelId,
  className = '',
}: PasswordStrengthMeterProps) {
  if (!value && !showWhenEmpty) return null;
  const strength = passwordStrength(value);
  const barTone = (filled: boolean) =>
    !filled
      ? 'bg-sunken'
      : strength.score <= 1
        ? 'bg-danger'
        : strength.score === 2
          ? 'bg-warn'
          : 'bg-brand';
  const labelTone =
    strength.score <= 1
      ? 'text-danger'
      : strength.score === 2
        ? 'text-warn'
        : 'text-brand';

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex gap-1 flex-1" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${barTone(i < strength.score)}`}
          />
        ))}
      </div>
      {showLabel && (
        <span
          id={labelId}
          aria-live="polite"
          className={`text-[12px] font-semibold ${labelTone}`}
        >
          {strength.label}
        </span>
      )}
    </div>
  );
}
