'use client';

import React from 'react';
import { useTheme } from 'next-themes';
import { Toaster as Sonner } from 'sonner';
import {
  CircleAlert, CircleCheck, Info, Loader2, OctagonX,
} from 'lucide-react';

/** App-wide toasts: theme-aware cards that sit just under the header. */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      position="top-center"
      offset={72}
      mobileOffset={{ top: 68, left: 16, right: 16 }}
      gap={10}
      icons={{
        success: <CircleCheck className="size-[18px] text-[#16a34a] dark:text-[#4ade80]" />,
        info: <Info className="size-[18px] text-brand" />,
        warning: <CircleAlert className="size-[18px] text-[#d97706] dark:text-[#fbbf24]" />,
        error: <OctagonX className="size-[18px] text-[#e5484d]" />,
        loading: <Loader2 className="size-[18px] animate-spin text-brand" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: `group relative flex w-full items-start gap-[10px] overflow-hidden rounded-[16px] border
            border-solid border-border bg-card/95 px-[16px] py-[13px] text-left text-card-foreground
            shadow-card backdrop-blur-xl font-sans
            before:absolute before:inset-y-[0] before:left-[0] before:w-[3px] before:bg-holo before:content-['']`,
          icon: 'mt-[1px] flex shrink-0',
          content: 'flex min-w-0 flex-1 flex-col gap-[2px]',
          title: 'text-[14px] font-semibold leading-[1.45]',
          description: 'text-[13px] leading-[1.6] text-muted-foreground',
          actionButton: 'ml-auto shrink-0 rounded-[10px] border-0 bg-holo px-[10px] py-[5px] text-[12px] font-semibold text-white cursor-pointer',
          closeButton: 'border-border bg-card text-muted-foreground',
        },
      }}
    />
  );
}

export { toast } from 'sonner';
