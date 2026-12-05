import React from 'react';
import { ChevronDown } from 'lucide-react';
import { controlClass, inputTone } from './styles';
import { useFieldControl } from './Field';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export function Select({ className = '', invalid, id, ...rest }: SelectProps) {
  const ctx = useFieldControl();
  const resolvedId = id ?? ctx?.controlId;
  const resolvedInvalid = invalid ?? ctx?.invalid;
  return (
    <div className="relative">
      <select
        id={resolvedId}
        aria-invalid={resolvedInvalid || undefined}
        aria-describedby={ctx?.describedBy}
        className={`${controlClass} w-full ${inputTone(resolvedInvalid)} ${className}`}
        {...rest}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
      />
    </div>
  );
}
