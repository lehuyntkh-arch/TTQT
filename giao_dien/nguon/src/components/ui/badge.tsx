import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-surface-subtle text-ink border border-line',
        brand: 'bg-brand text-white',
        gold: 'bg-[var(--vang)] text-[#10262c] font-semibold',
        danger: 'bg-red-50 text-[var(--son)] border border-red-200 dark:bg-red-950/50 dark:border-red-900',
        success: 'bg-teal-50 text-[var(--xanh-la)] border border-teal-200 dark:bg-teal-950/50 dark:border-teal-900',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
