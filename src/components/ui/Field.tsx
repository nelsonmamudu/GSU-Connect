import React, { createContext, useContext, useId } from 'react';
import { errorTextClass, hintClass, labelClass } from './styles';

export interface FieldControl {
  controlId: string;
  errorId: string;
  hintId: string;
  describedBy: string | undefined;
  invalid: boolean;
  /** Full accessible name when the visible label is compacted (inset rows). */
  ariaLabel?: string;
}

const FieldContext = createContext<FieldControl | null>(null);

/** Read by `Input`/`Select` so label, error and hint wiring stays in one place. */
export function useFieldControl(): FieldControl | null {
  return useContext(FieldContext);
}

export interface FieldProps {
  label: string;
  /** Id of the control. Auto-generated when omitted. */
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  hint?: string;
  /** Hide the visible label but keep it for assistive tech. */
  hideLabel?: boolean;
  /** Extra element id(s) the control describes itself with, e.g. a live hint. */
  extraDescribedBy?: string;
  /** Final §7.17 inset grouped row: compact visible label on the left; `label` stays the accessible name. */
  insetLabel?: string;
  className?: string;
  children: React.ReactNode;
}

export function Field({
  label,
  htmlFor,
  required,
  optional,
  error,
  hint,
  hideLabel,
  extraDescribedBy,
  insetLabel,
  className = '',
  children,
}: FieldProps) {
  const autoId = useId();
  const controlId = htmlFor ?? autoId.replace(/:/g, '');
  const errorId = `${controlId}-error`;
  const hintId = `${controlId}-help`;
  const describedBy =
    [error ? errorId : null, hint ? hintId : null, extraDescribedBy || null]
      .filter(Boolean)
      .join(' ') || undefined;

  if (insetLabel) {
    return (
      <div className={`contents ${className}`}>
        <div className="gx-inset-row" data-invalid={Boolean(error) || undefined}>
          <label htmlFor={controlId} className="gx-inset-label">
            <span className="sr-only">{label}</span>
            <span aria-hidden="true">{insetLabel}</span>
          </label>
          <FieldContext.Provider
            value={{ controlId, errorId, hintId, describedBy, invalid: Boolean(error), ariaLabel: label }}
          >
            <div className="relative flex min-w-0 flex-1 items-center">{children}</div>
          </FieldContext.Provider>
        </div>
        {error && (
          <p id={errorId} className="gx-err-text">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={hintId} className={`${hintClass} px-1`}>
            {hint}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      <label
        htmlFor={controlId}
        className={`${labelClass} ${hideLabel ? 'sr-only' : ''}`}
      >
        {label}
        {required && (
          <span aria-hidden="true" className="text-danger">
            {' '}
            *
          </span>
        )}
        {optional && (
          <span className="font-normal text-ink-muted">
            {' '}
            (Optional)
          </span>
        )}
      </label>
      <FieldContext.Provider
        value={{ controlId, errorId, hintId, describedBy, invalid: Boolean(error), ariaLabel: label }}
      >
        {children}
      </FieldContext.Provider>
      {error && (
        <p id={errorId} className={errorTextClass}>
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className={hintClass}>
          {hint}
        </p>
      )}
    </div>
  );
}
