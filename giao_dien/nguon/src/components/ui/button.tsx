import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xanh)] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        default: 'bg-brand text-white hover:bg-brand-hover',
        outline: 'border border-line bg-surface text-ink hover:bg-surface-subtle hover:border-[var(--xanh)]',
        ghost: 'hover:bg-surface-subtle text-ink',
        destructive: 'bg-[var(--son)] text-white hover:opacity-90',
        link: 'text-[var(--xanh)] underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        default: 'min-h-[40px] px-4 py-2',
        sm: 'min-h-[34px] px-3 py-1.5 text-xs',
        lg: 'min-h-[44px] px-5 py-2.5 text-base',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = 'Button';
