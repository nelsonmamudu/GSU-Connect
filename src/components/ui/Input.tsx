import React from 'react';
import { inputClass, inputTone } from './styles';
import { useFieldControl } from './Field';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Marks the control invalid; normally supplied by `Field`. */
  invalid?: boolean;
  /** Supplies `aria-describedby`; normally supplied by `Field`. */
  describedBy?: string;
  /** Leading icon, rendered left of the text. */
  leadingIcon?: React.ComponentType<{ className?: string }>;
  /** Trailing content (e.g. a show/hide password button). */
  trailing?: React.ReactNode;
  /** Extra classes for the wrapper, not the input. */
  wrapperClassName?: string;
  /** Final §7.17 inset grouped-field row: borderless control inside a 22px group. */
  inset?: boolean;
}

export function Input({
  leadingIcon: Icon,
  trailing,
  wrapperClassName = '',
  className = '',
  id,
  invalid,
  describedBy,
  inset = false,
  'aria-label': ariaLabel,
  ...rest
}: InputProps) {
  const ctx = useFieldControl();
  const resolvedId = id ?? ctx?.controlId;
  const resolvedAriaLabel = ariaLabel ?? (ctx?.ariaLabel && ctx.ariaLabel.length > 0 ? ctx.ariaLabel : undefined);
  const resolvedInvalid = invalid ?? ctx?.invalid;
  const resolvedDescribedBy = describedBy ?? ctx?.describedBy;
  const padding = Icon ? 'pl-10' : '';
  // The trailing control is a sibling, never an overlay: every interactive
  // element keeps its own full hit box (Task 2k — no control ever overlaps
  // another).
  const trailingPad = '';

  if (inset) {
    return (
      <div className={`relative flex min-w-0 flex-1 items-center ${wrapperClassName}`}>
        {Icon && (
          <Icon className="pointer-events-none mr-2 h-4 w-4 shrink-0 text-ink-3" />
        )}
        <input
          id={resolvedId}
          aria-label={resolvedAriaLabel}
          aria-invalid={resolvedInvalid || undefined}
          aria-describedby={resolvedDescribedBy}
          className={`gx-inset-input min-h-[48px] w-full min-w-0 flex-1 rounded-none bg-transparent px-1 py-2.5 text-[16px] text-ink placeholder:text-ink-3 focus:outline-none focus-visible:ring-0 ${trailing ? 'pr-2' : ''} ${className}`}
          {...rest}
        />
        {trailing && <div className="relative shrink-0 self-center">{trailing}</div>}
      </div>
    );
  }

  return (
    <div className={`relative flex items-center ${wrapperClassName}`}>
      {Icon && (
        <Icon className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      )}
      <input
        id={resolvedId}
        aria-invalid={resolvedInvalid || undefined}
        aria-describedby={resolvedDescribedBy}
        className={`${inputClass} ${padding} min-w-0 flex-1 ${inputTone(resolvedInvalid)} ${className}`}
        {...rest}
      />
      {trailing && <div className="relative shrink-0 self-center">{trailing}</div>}
    </div>
  );
}
