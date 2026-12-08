import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', type = 'button', ...props }, ref) => {
    const variantClasses = {
      default: 'bg-[var(--teal,#2b7a62)] text-white hover:opacity-90',
      secondary: 'bg-[var(--bg-card,#ffffff)] text-[var(--ink,#1a2332)] border border-[var(--border,rgba(0,0,0,0.08))]',
      ghost: 'bg-transparent hover:bg-black/5 dark:hover:bg-white/10',
      outline: 'border border-current bg-transparent',
    }[variant];

    const sizeClasses = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2 text-sm',
      icon: 'h-9 w-9 p-0 inline-grid place-items-center',
    }[size];

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
          variantClasses,
          sizeClasses,
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = 'Button';
