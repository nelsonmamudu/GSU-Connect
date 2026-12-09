import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { GlassSheet } from './Glass';
import { focusRing } from './styles';
import { haptic } from '../../lib/haptics';

export interface SheetPickerOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
}

interface SheetPickerProps<T extends string = string> {
  id?: string;
  value: T;
  options: ReadonlyArray<SheetPickerOption<T>>;
  onChange: (value: T) => void;
  /** Sheet heading and accessible trigger label. */
  label: string;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  /** Dark pill for immersive screens such as Focus room; inset for grouped rows. */
  tone?: 'default' | 'dark' | 'inset';
  className?: string;
  buttonClassName?: string;
  searchable?: boolean;
}

/**
 * Replaces native select menus on touch screens: Android WebView paints native
 * dropdowns as square grey boxes that ignore border-radius and centre text oddly.
 * This renders a true pill trigger and opens a Liquid Glass bottom sheet with
 * ≥48px rows (and search once the option list grows past 8 items).
 */
export function SheetPicker<T extends string = string>({
  id,
  value,
  options,
  onChange,
  label,
  placeholder = 'Choose…',
  disabled = false,
  invalid,
  describedBy,
  icon: Icon,
  tone = 'default',
  className = '',
  buttonClassName = '',
  searchable,
}: SheetPickerProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((opt) => opt.value === value);
  const canSearch = searchable ?? options.length > 8;
  const dark = tone === 'dark';
  const inset = tone === 'inset';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => `${opt.label} ${opt.hint ?? ''}`.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          haptic('light');
          setQuery('');
          setOpen(true);
        }}
        className={`gx-press inline-flex w-full items-center gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${
          inset
            ? 'min-h-[48px] min-w-0 justify-between rounded-lg px-1 text-[16px] font-normal text-ink'
            : dark
              ? 'min-h-[44px] rounded-full border border-white/15 bg-white/10 px-4 text-[15px] font-semibold text-white'
              : `min-h-[44px] rounded-full bg-fill px-4 text-[15px] font-semibold text-ink ${invalid ? 'ring-1 ring-danger' : ''}`
        } ${className} ${buttonClassName}`}
      >
        {Icon && <Icon className={`h-4 w-4 shrink-0 ${dark ? 'text-white/70' : 'text-ink-2'}`} aria-hidden="true" />}
        <span className={`min-w-0 flex-1 truncate ${!selected && !value ? (dark ? 'text-white/60' : inset ? 'text-ink-3' : 'text-ink-2') : ''}`}>
          {selected?.label || value || placeholder}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 ${dark ? 'text-white/60' : 'text-ink-3'}`} aria-hidden="true" />
      </button>

      <GlassSheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        subtitle={selected ? `Current: ${selected.label}` : undefined}
      >
        <div className="space-y-2">
          {canSearch && (
            <label className="flex min-h-[44px] items-center gap-2.5 rounded-full bg-fill px-4">
              <Search className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${label.toLowerCase()}…`}
                aria-label={`Search ${label}`}
                className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </label>
          )}

          <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line" role="radiogroup" aria-label={label}>
            {filtered.length === 0 ? (
              <p className="px-4 py-8 text-center text-[14px] text-ink-2">No matches for “{query.trim()}”.</p>
            ) : (
              filtered.map((opt, idx) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      haptic('selection');
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex min-h-[52px] w-full items-center gap-3 px-4 text-left transition-colors ${
                      idx > 0 ? 'border-t border-line/60' : ''
                    } ${active ? 'bg-tint-bg/60' : 'hover:bg-fill/60'}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[16px] leading-snug ${active ? 'font-bold text-ink' : 'font-medium text-ink'}`}>
                        {opt.label}
                      </span>
                      {opt.hint && <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{opt.hint}</span>}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full ${
                        active ? 'bg-brand-fill text-on-brand' : 'ring-[1.5px] ring-line-strong'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </GlassSheet>
    </>
  );
}
