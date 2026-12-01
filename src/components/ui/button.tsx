import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  // `border-0` and `bg-transparent` stand in for Preflight's button reset.
  `inline-flex items-center justify-center gap-[8px] whitespace-nowrap rounded-[12px] border-0
  font-semibold text-[14px] cursor-pointer select-none transition-all duration-150
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
  focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50
  [&_svg]:size-[16px] [&_svg]:shrink-0`,
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:brightness-110 hover:shadow-glow',
        holo: 'bg-holo text-white hover:shadow-glow hover:brightness-105 [text-shadow:0_1px_1px_rgb(0_0_0/0.15)]',
        outline: 'bg-card text-foreground border border-solid border-border hover:bg-muted',
        secondary: 'bg-muted text-foreground hover:bg-border',
        ghost: 'bg-transparent text-foreground hover:bg-muted',
        destructive: 'bg-pink text-white hover:brightness-110',
      },
      size: {
        default: 'h-[40px] px-[18px]',
        sm: 'h-[32px] px-[12px] text-[13px] rounded-[10px]',
        lg: 'h-[48px] px-[24px] text-[15px] rounded-[14px]',
        icon: 'h-[38px] w-[38px] p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a link) with button styles instead of a <button>. */
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className, variant, size, asChild = false, type = 'button', ...props
  }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        // eslint-disable-next-line react/button-has-type
        type={asChild ? undefined : type}
        // eslint-disable-next-line react/jsx-props-no-spreading
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
