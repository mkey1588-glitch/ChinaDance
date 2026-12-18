import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'subtle' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-vermilion text-white shadow-xs hover:brightness-110 active:brightness-95 disabled:opacity-50',
  secondary:
    'bg-indigo text-white shadow-xs hover:brightness-110 active:brightness-95 disabled:opacity-50',
  outline:
    'border border-border bg-paper-elevated text-ink hover:border-ink/30 hover:bg-paper-subtle/70 active:bg-paper-subtle disabled:opacity-50',
  ghost:
    'bg-transparent text-ink-muted hover:bg-paper-subtle hover:text-ink active:bg-paper-subtle/80 disabled:opacity-50',
  subtle:
    'bg-vermilion-soft text-vermilion hover:bg-vermilion/15 active:bg-vermilion/20 disabled:opacity-50',
  danger:
    'bg-red-700 text-white hover:bg-red-800 active:bg-red-900 disabled:opacity-50',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'min-h-9 rounded-lg px-3 text-xs gap-1.5',
  md: 'min-h-11 rounded-xl px-4 text-sm gap-2',
  lg: 'min-h-12 rounded-xl px-6 text-base gap-2',
  icon: 'h-11 w-11 rounded-xl p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    className,
    disabled,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 select-none cursor-pointer disabled:cursor-not-allowed',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      {children}
      {!loading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  );
});
