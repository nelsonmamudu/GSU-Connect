import React from 'react';
import { ChevronRight } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { focusRing } from './styles';
import { IconTile, type IconTileTone } from './IconTile';

/**
 * Final §5 inset grouped list (`.group` + `.row` + `.tog`):
 * 22px hairline group, ≥52px rows, hairline starting after the icon tile,
 * 16–17px title, 13px secondary subtitle, trailing value / chevron / switch.
 */

export function ListGroup({
  label,
  plain = false,
  className = '',
  children,
}: {
  label?: string;
  /** Hairline starts at 16px instead of after a 30px icon tile. */
  plain?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role={label ? 'group' : undefined}
      aria-label={label}
      className={`gx-list-group ${plain ? 'gx-list-plain' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}

/** iOS 51×31 switch inside a 44px hit box; `--tint-2` track, 27px white knob. */
export function Toggle({ checked, onChange, label, disabled, className = '' }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        haptic('light');
        onChange(!checked);
      }}
      className={`grid h-11 w-[54px] shrink-0 place-items-center rounded-full disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`relative block h-[31px] w-[51px] rounded-full transition-colors duration-200 ${
          checked ? 'bg-tint-2' : 'bg-fill-2'
        }`}
      >
        <span
          className="absolute left-[2px] top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_5px_rgba(0,0,0,0.25)] transition-transform duration-200 [transition-timing-function:cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none"
          style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}
        />
      </span>
    </button>
  );
}

export interface ListRowProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  tone?: IconTileTone;
  /** 30px (default settings row) or 44px (rich media/person row). */
  rich?: boolean;
  /** Custom leading node (avatar, file badge) instead of an IconTile. */
  leading?: React.ReactNode;
  value?: React.ReactNode;
  trailing?: React.ReactNode;
  chevron?: boolean;
  onClick?: () => void;
  destructive?: boolean;
  disabled?: boolean;
  label?: string;
  /** Allow multi-line title/subtitle instead of single-line truncation. */
  wrap?: boolean;
  /** Opens a static policy sheet via index.html delegation without pushing a #hash history entry. */
  dataSheet?: 'terms' | 'privacy';
  className?: string;
}

export function ListRow({
  title,
  subtitle,
  icon,
  tone = 'green',
  rich = false,
  leading,
  value,
  trailing,
  chevron = false,
  onClick,
  destructive = false,
  disabled = false,
  label,
  wrap = false,
  dataSheet,
  className = '',
}: ListRowProps) {
  const interactive = Boolean(onClick || dataSheet);
  const sepLeft = leading ? '72px' : icon ? (rich ? '72px' : '58px') : '16px';
  const body = (
    <>
      {leading ??
        (icon && (
          // The wrapper, not the tile, takes the full row at large text sizes.
          // On the tile itself that width stretched the coloured square.
          <span className="gx-row-leading shrink-0">
            <IconTile icon={icon} tone={tone} size={rich ? 'lg' : 'sm'} />
          </span>
        ))}
      <span className="min-w-0 flex-1">
        <span
          className={`gx-row-title block ${wrap ? 'whitespace-normal break-words' : 'truncate'} text-[16px] leading-snug ${
            destructive ? 'font-medium text-coral-ink' : 'font-medium text-ink'
          }`}
        >
          {title}
        </span>
        {subtitle && (
          <span className={`mt-0.5 block ${wrap ? 'whitespace-normal break-words' : 'truncate'} text-[13px] leading-snug text-ink-2`}>
            {subtitle}
          </span>
        )}
      </span>
      {value !== undefined && value !== null && (
        <span className="gx-row-value max-w-[45%] shrink-0 text-right text-[15px] tabular-nums text-ink-3">{value}</span>
      )}
      {trailing}
      {chevron && interactive && (
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
      )}
    </>
  );

  const style = { '--row-sep-left': sepLeft } as React.CSSProperties;
  if (!interactive) {
    return (
      <div className={`gx-list-row ${wrap ? 'items-start py-3' : ''} ${className}`} style={style}>
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      data-sheet={dataSheet}
      disabled={disabled}
      onClick={() => {
        haptic('light');
        onClick?.();
      }}
      className={`gx-list-row cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${wrap ? 'items-start py-3' : ''} ${focusRing} ${className}`}
      style={style}
    >
      {body}
    </button>
  );
}
