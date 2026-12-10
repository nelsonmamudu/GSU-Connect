import React, { useMemo } from 'react';
import { useFieldControl } from './Field';
import { SheetPicker, type SheetPickerOption } from './SheetPicker';

export interface SelectProps {
  id?: string;
  value?: string | number;
  defaultValue?: string | number;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  'aria-label'?: string;
  onChange?: (event: { target: { value: string }; currentTarget: { value: string } }) => void;
  children?: React.ReactNode;
}

function readNodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(readNodeText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return readNodeText(node.props.children);
  }
  return '';
}

function collectOptions(
  children: React.ReactNode,
  out: { value: string; label: string; disabled?: boolean }[] = [],
) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      collectOptions((child.props as { children?: React.ReactNode }).children, out);
      return;
    }
    if (child.type === 'option') {
      const props = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
      const label = readNodeText(props.children).trim();
      const rawValue = props.value !== undefined ? String(props.value) : label;
      out.push({ value: rawValue, label: label || rawValue, disabled: Boolean(props.disabled) });
    }
  });
  return out;
}

/**
 * Field-aware Liquid Glass picker replacing legacy native select dropdowns:
 * parses `<option>` children into a `SheetPicker` pill + bottom radio sheet.
 */
export function Select({
  className = '',
  invalid,
  id,
  value,
  defaultValue,
  disabled,
  'aria-label': ariaLabel,
  onChange,
  children,
}: SelectProps) {
  const ctx = useFieldControl();
  const resolvedId = id ?? ctx?.controlId;
  const resolvedInvalid = invalid ?? ctx?.invalid;
  const resolvedLabel = ariaLabel ?? ctx?.ariaLabel ?? 'Choose option';

  const parsed = useMemo(() => collectOptions(children), [children]);
  const placeholderOpt = parsed.find((opt) => opt.value === '');
  const selectableOptions = useMemo<SheetPickerOption[]>(
    () =>
      parsed
        .filter((opt) => opt.value !== '' && !opt.disabled)
        .map((opt) => ({ value: opt.value, label: opt.label })),
    [parsed],
  );

  const currentValue =
    value !== undefined
      ? String(value)
      : defaultValue !== undefined
        ? String(defaultValue)
        : '';

  const fallbackCurrent = parsed.find((opt) => opt.value === currentValue);
  const options = useMemo<SheetPickerOption[]>(() => {
    if (
      fallbackCurrent &&
      fallbackCurrent.value !== '' &&
      !selectableOptions.some((opt) => opt.value === fallbackCurrent.value)
    ) {
      return [{ value: fallbackCurrent.value, label: fallbackCurrent.label }, ...selectableOptions];
    }
    return selectableOptions;
  }, [fallbackCurrent, selectableOptions]);

  return (
    <SheetPicker
      id={resolvedId}
      value={currentValue}
      options={options}
      placeholder={placeholderOpt?.label || 'Choose…'}
      label={resolvedLabel}
      disabled={disabled}
      invalid={resolvedInvalid}
      describedBy={ctx?.describedBy}
      className={className}
      onChange={(next) => {
        onChange?.({ target: { value: next }, currentTarget: { value: next } });
      }}
    />
  );
}
