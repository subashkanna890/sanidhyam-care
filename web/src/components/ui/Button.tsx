import React from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'arrow-link' | 'icon';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  active?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-700 text-white hover:bg-primary-800 active:bg-primary-900 shadow-cn-sm disabled:bg-neutral-300 disabled:text-neutral-500',
  secondary:
    'bg-surface text-text-primary border border-border-strong hover:bg-surface-elevated active:bg-neutral-200 disabled:opacity-50',
  ghost:
    'bg-transparent text-text-primary hover:bg-surface-elevated active:bg-neutral-200 disabled:opacity-50',
  danger:
    'bg-danger-main text-white hover:bg-danger-dark active:bg-danger-dark shadow-cn-sm disabled:bg-neutral-300 disabled:text-neutral-500',
  'arrow-link':
    'bg-transparent text-primary-700 hover:text-primary-800 px-0 underline-offset-4 hover:underline group disabled:opacity-50',
  icon:
    'bg-surface text-text-primary border border-border hover:bg-surface-elevated active:bg-neutral-200 disabled:opacity-50',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      active,
      className,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    const isIcon = variant === 'icon';
    const isArrow = variant === 'arrow-link';

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading}
        aria-pressed={active}
        className={cn(
          'inline-flex items-center justify-center gap-2.5 font-semibold transition-all duration-fast ease-standard select-none',
          'min-h-[48px] min-w-[48px] rounded-none text-body',
          isIcon ? 'w-12 h-12 p-0' : isArrow ? 'px-1 py-2' : size === 'lg' ? 'px-7 py-3.5 text-body-lg' : 'px-5 py-3',
          active && variant !== 'primary' && 'ring-2 ring-primary-700 bg-primary-50 text-primary-800',
          isDisabled && 'cursor-not-allowed',
          variantClasses[variant],
          className,
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children && <span>{children}</span>}
        {!loading && isArrow && (
          <ArrowRight
            className="h-5 w-5 shrink-0 transition-transform duration-fast group-hover:translate-x-1"
            aria-hidden="true"
          />
        )}
        {!loading && !isArrow && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  },
);
Button.displayName = 'Button';
