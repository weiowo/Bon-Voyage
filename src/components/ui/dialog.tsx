'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export const DialogContent = React.forwardRef<
React.ElementRef<typeof DialogPrimitive.Content>,
React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-[0] z-[2500] bg-overlay backdrop-blur-sm" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        `fixed left-1/2 top-1/2 z-[2600] w-[440px] max-w-[calc(100vw-32px)] max-h-[85vh] overflow-y-auto
        -translate-x-1/2 -translate-y-1/2 rounded-[24px] border-holo p-[26px] text-left
        text-card-foreground shadow-card outline-none`,
        className,
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close
        aria-label="close"
        className="absolute right-[14px] top-[14px] inline-flex h-[32px] w-[32px] items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground cursor-pointer hover:bg-muted hover:text-foreground"
      >
        <X className="size-[16px]" />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
DialogContent.displayName = 'DialogContent';

type TitleProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>;
type DescriptionProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>;

export function DialogTitle({ className, ...props }: TitleProps) {
  return (
    <DialogPrimitive.Title
      className={cn('m-0 pr-[32px] font-display text-[21px] font-bold', className)}
      {...props}
    />
  );
}

export function DialogDescription({ className, ...props }: DescriptionProps) {
  return (
    <DialogPrimitive.Description
      className={cn('m-0 mt-[6px] text-[14px] leading-[1.6] text-muted-foreground', className)}
      {...props}
    />
  );
}
