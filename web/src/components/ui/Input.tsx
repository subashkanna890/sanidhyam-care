'use client';

import React, { useId, useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { cn } from './Button';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, helperText, error, loading, leftIcon, rightIcon, className, id, disabled, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-body font-medium text-text-primary">
            {label}
            {props.required && <span className="text-danger-main ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3.5 text-text-muted pointer-events-none" aria-hidden="true">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled || loading}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            className={cn(
              'w-full min-h-[48px] rounded-none border bg-surface px-4 py-2.5 text-body text-text-primary placeholder:text-text-muted transition-colors duration-fast',
              'hover:border-border-strong focus:border-primary-700',
              Boolean(leftIcon) && 'pl-11',
              (Boolean(rightIcon) || loading) && 'pr-11',
              error ? 'border-danger-main bg-danger-light/30 focus:border-danger-main' : 'border-border',
              (disabled || loading) && 'bg-surface-elevated text-text-muted cursor-not-allowed opacity-75',
              className,
            )}
            {...props}
          />
          {loading ? (
            <Loader2 className="absolute right-3.5 h-5 w-5 animate-spin text-primary-700" aria-hidden="true" />
          ) : (
            rightIcon && (
              <span className="absolute right-3.5 text-text-muted" aria-hidden="true">
                {rightIcon}
              </span>
            )
          )}
        </div>
        {error ? (
          <p id={`${inputId}-error`} className="flex items-center gap-1.5 text-caption text-danger-main" role="alert">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : (
          helperText && (
            <p id={`${inputId}-helper`} className="text-caption text-text-muted">
              {helperText}
            </p>
          )
        )}
      </div>
    );
  },
);
Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, helperText, error, className, id, disabled, ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={textareaId} className="block text-body font-medium text-text-primary">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full min-h-[112px] rounded-none border bg-surface px-4 py-3 text-body text-text-primary placeholder:text-text-muted transition-colors duration-fast',
            'hover:border-border-strong focus:border-primary-700',
            error ? 'border-danger-main bg-danger-light/30' : 'border-border',
            disabled && 'bg-surface-elevated text-text-muted cursor-not-allowed opacity-75',
            className,
          )}
          {...props}
        />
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
Textarea.displayName = 'Textarea';

export interface PhoneInputProps extends Omit<InputProps, 'type'> {
  countryCode?: string;
}

export const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ countryCode = '+91', label = 'Mobile Number', className, ...props }, ref) => {
    return (
      <Input
        ref={ref}
        type="tel"
        inputMode="numeric"
        label={label}
        placeholder="98470 11223"
        leftIcon={<span className="text-body font-semibold text-text-primary">{countryCode}</span>}
        className={cn('pl-14', className)}
        {...props}
      />
    );
  },
);
PhoneInput.displayName = 'PhoneInput';

export type PasswordInputProps = Omit<InputProps, 'type' | 'rightIcon'>;

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ label = 'Password', helperText, error, className, id, disabled, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const [visible, setVisible] = useState(false);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-body font-medium text-text-primary">
            {label}
            {props.required && <span className="text-danger-main ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            type={visible ? 'text' : 'password'}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            className={cn(
              'w-full min-h-[48px] rounded-none border bg-surface px-4 py-2.5 pr-12 text-body text-text-primary placeholder:text-text-muted transition-colors duration-fast',
              'hover:border-border-strong focus:border-primary-700',
              error ? 'border-danger-main bg-danger-light/30 focus:border-danger-main' : 'border-border',
              disabled && 'bg-surface-elevated text-text-muted cursor-not-allowed opacity-75',
              className,
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            disabled={disabled}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            title={visible ? 'Hide password' : 'Show password'}
            className="absolute right-1.5 inline-flex h-10 w-10 items-center justify-center rounded-none text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-700 disabled:pointer-events-none disabled:opacity-50"
          >
            {visible ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
        {error ? (
          <p id={`${inputId}-error`} className="flex items-center gap-1.5 text-caption text-danger-main" role="alert">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : (
          helperText && (
            <p id={`${inputId}-helper`} className="text-caption text-text-muted">
              {helperText}
            </p>
          )
        )}
      </div>
    );
  },
);
PasswordInput.displayName = 'PasswordInput';

export interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
  disabled?: boolean;
}

export function OtpInput({ length = 6, value, onChange, label = 'Verification Code', error, disabled }: OtpInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  const handleChange = (idx: number, raw: string) => {
    const char = raw.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = char;
    onChange(next.join(''));
    if (char && idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (pasted) {
      onChange(pasted);
      inputsRef.current[Math.min(pasted.length, length - 1)]?.focus();
    }
  };

  return (
    <div className="space-y-2">
      {label && <span className="block text-body font-medium text-text-primary">{label}</span>}
      <div className="flex flex-wrap gap-2.5" role="group" aria-label={label}>
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            disabled={disabled}
            value={digit}
            aria-label={`OTP digit ${idx + 1}`}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className={cn(
              'w-12 h-14 text-center text-h4 font-semibold rounded-md border bg-surface text-text-primary transition-colors',
              'hover:border-border-strong focus:border-primary-700',
              error ? 'border-danger-main bg-danger-light/30' : 'border-border',
              disabled && 'bg-surface-elevated text-text-muted cursor-not-allowed',
            )}
          />
        ))}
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
