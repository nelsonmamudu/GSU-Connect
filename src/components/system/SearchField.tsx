import React, { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { focusRing } from '../ui/styles';

/**
 * Search field.
 *
 * The prototype's Explore header: one 44px pill of quiet fill, a magnifier, and
 * a placeholder that says what can be searched. The clear button only appears
 * when there is text, and it keeps a 44px box.
 *
 * `role="searchbox"` is not needed: this is a real `<input type="search">` with a
 * label, and the OS role follows.
 */
export interface SearchFieldProps {
  value: string;
  onChange: (next: string) => void;
  /** What can be searched, e.g. "Name, department or course code". */
  placeholder: string;
  /** Accessible name when the placeholder alone is ambiguous. */
  label?: string;
  onSubmit?: () => void;
  autoFocus?: boolean;
  className?: string;
  id?: string;
}

export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  onSubmit,
  autoFocus,
  className = '',
  id,
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
      className={`ds-search ${className}`}
    >
      <Search className="h-[18px] w-[18px] shrink-0 text-ink-3" aria-hidden="true" />
      <input
        ref={inputRef}
        id={id}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="[&::-webkit-search-cancel-button]:appearance-none"
      />
      {value.length > 0 && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            haptic('light');
            onChange('');
            inputRef.current?.focus();
          }}
          className={`hit-44 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-3 ${focusRing}`}
        >
          <span aria-hidden="true" className="grid h-[18px] w-[18px] place-items-center rounded-full bg-fill-2">
            <X className="h-[11px] w-[11px]" strokeWidth={3} />
          </span>
        </button>
      )}
    </form>
  );
}
