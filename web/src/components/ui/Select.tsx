'use client';

import React, { useId } from 'react';
import { AlertCircle, Check, ChevronDown } from 'lucide-react';
import { cn } from './Button';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, helperText, error, options, placeholder, className, id, disabled, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={selectId} className="block text-body font-medium text-text-primary">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            className={cn(
              'w-full min-h-[48px] appearance-none rounded-none border bg-surface px-4 pr-11 py-2.5 text-body text-text-primary transition-colors duration-fast',
              'hover:border-border-strong focus:border-primary-700',
              error ? 'border-danger-main bg-danger-light/30' : 'border-border',
              disabled && 'bg-surface-elevated text-text-muted cursor-not-allowed opacity-75',
              className,
            )}
            {...props}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-text-muted"
            aria-hidden="true"
          />
        </div>
        {error ? (
          <p className="flex items-center gap-1.5 text-caption text-danger-main" role="alert">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : (
          helperText && <p className="text-caption text-text-muted">{helperText}</p>
        )}
      </div>
    );
  },
);
Select.displayName = 'Select';

export interface MultiSelectChipsProps {
  label?: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  error?: string;
}

export function MultiSelectChips({
  label,
  options,
  selected,
  onChange,
  disabled,
  error,
}: MultiSelectChipsProps) {
  const toggle = (item: string) => {
    if (disabled) return;
    if (selected.includes(item)) {
      onChange(selected.filter((x) => x !== item));
    } else {
      onChange([...selected, item]);
    }
  };

  return (
    <div className="space-y-2">
      {label && <span className="block text-body font-medium text-text-primary">{label}</span>}
      <div className="flex flex-wrap gap-2.5" role="group" aria-label={label}>
        {options.map((item) => {
          const isSelected = selected.includes(item);
          return (
            <button
              key={item}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => toggle(item)}
              className={cn(
                'inline-flex items-center gap-2 min-h-[48px] px-4 py-2 rounded-pill border text-body font-medium transition-all duration-fast',
                isSelected
                  ? 'bg-primary-700 text-white border-primary-700 shadow-cn-sm'
                  : 'bg-surface text-text-primary border-border hover:border-primary-600 hover:bg-primary-50/60',
                disabled && 'opacity-50 cursor-not-allowed',
              )}
            >
              {isSelected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
              <span>{item}</span>
            </button>
          );
        })}
      </div>
      {error && (
        <p className="flex items-center gap-1.5 text-caption text-danger-main" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
