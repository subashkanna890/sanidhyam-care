'use client';

import React, { useId } from 'react';
import { Check, Star } from 'lucide-react';
import { cn } from './Button';

export interface CheckboxProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  error?: string;
}

export function Checkbox({ label, description, checked, onChange, disabled, error }: CheckboxProps) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label
        htmlFor={id}
        className={cn(
          'flex items-start gap-3 min-h-[48px] py-2 cursor-pointer select-none',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border-2 transition-colors',
            checked
              ? 'bg-primary-700 border-primary-700 text-white'
              : error
                ? 'border-danger-main bg-surface'
                : 'border-border-strong bg-surface',
          )}
        >
          {checked && <Check className="h-4 w-4 stroke-[3]" />}
        </span>
        <span className="space-y-0.5">
          <span className="block text-body font-medium text-text-primary">{label}</span>
          {description && <span className="block text-caption text-text-muted">{description}</span>}
        </span>
      </label>
      {error && <p className="text-caption text-danger-main">{error}</p>}
    </div>
  );
}

export interface RadioOption {
  label: string;
  value: string;
  description?: string;
}

export interface RadioGroupProps {
  name: string;
  label?: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function RadioGroup({ name, label, options, value, onChange, disabled }: RadioGroupProps) {
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      {label && <legend className="text-body font-medium text-text-primary mb-1">{label}</legend>}
      <div className="space-y-2">
        {options.map((opt) => {
          const isSelected = value === opt.value;
          return (
            <label
              key={opt.value}
              className={cn(
                'flex items-start gap-3 min-h-[48px] rounded-md border px-4 py-3 cursor-pointer transition-colors',
                isSelected ? 'border-primary-700 bg-primary-50/60' : 'border-border bg-surface hover:border-border-strong',
                disabled && 'opacity-50 cursor-not-allowed',
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={isSelected}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-pill border-2',
                  isSelected ? 'border-primary-700' : 'border-border-strong',
                )}
              >
                {isSelected && <span className="h-2.5 w-2.5 rounded-pill bg-primary-700" />}
              </span>
              <span>
                <span className="block text-body font-medium text-text-primary">{opt.label}</span>
                {opt.description && <span className="block text-caption text-text-muted">{opt.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export interface SwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Switch({ label, description, checked, onChange, disabled }: SwitchProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 min-h-[48px] py-1">
      <label htmlFor={id} className={cn('cursor-pointer select-none', disabled && 'opacity-50 cursor-not-allowed')}>
        <span className="block text-body font-medium text-text-primary">{label}</span>
        {description && <span className="block text-caption text-text-muted">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-8 w-14 shrink-0 items-center rounded-pill border-2 border-transparent transition-colors duration-fast min-h-[48px] py-2 bg-transparent',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <span
          className={cn(
            'inline-flex h-8 w-14 items-center rounded-pill transition-colors duration-fast px-1',
            checked ? 'bg-primary-700' : 'bg-neutral-300',
          )}
        >
          <span
            className={cn(
              'h-6 w-6 rounded-pill bg-white shadow-cn-sm transition-transform duration-fast',
              checked ? 'translate-x-6' : 'translate-x-0',
            )}
          />
        </span>
      </button>
    </div>
  );
}

export interface RatingStarsProps {
  value: number;
  onChange?: (rating: number) => void;
  max?: number;
  showValue?: boolean;
  reviewCount?: number;
  size?: 'sm' | 'md';
}

export function RatingStars({
  value,
  onChange,
  max = 5,
  showValue = true,
  reviewCount,
  size = 'md',
}: RatingStarsProps) {
  const interactive = Boolean(onChange);
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex items-center gap-0.5" role={interactive ? 'radiogroup' : undefined} aria-label="Rating">
        {Array.from({ length: max }, (_, idx) => {
          const starNum = idx + 1;
          const filled = starNum <= Math.round(value);
          if (!interactive) {
            return (
              <Star
                key={starNum}
                className={cn(iconSize, filled ? 'fill-secondary-500 text-secondary-500' : 'text-neutral-300')}
                aria-hidden="true"
              />
            );
          }
          return (
            <button
              key={starNum}
              type="button"
              onClick={() => onChange?.(starNum)}
              aria-label={`Rate ${starNum} out of ${max}`}
              className="min-h-[48px] min-w-[40px] flex items-center justify-center rounded-sm hover:scale-110 transition-transform"
            >
              <Star
                className={cn('h-6 w-6', filled ? 'fill-secondary-500 text-secondary-500' : 'text-neutral-300')}
              />
            </button>
          );
        })}
      </div>
      {showValue && (
        <span className="text-caption font-semibold text-text-primary">
          {value.toFixed(1)}
          {reviewCount !== undefined && <span className="font-normal text-text-muted"> ({reviewCount})</span>}
        </span>
      )}
    </div>
  );
}
