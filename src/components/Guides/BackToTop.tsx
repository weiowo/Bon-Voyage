'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';

const SHOW_AFTER = 600;

/** Floating "back to top" button; appears once the page has been scrolled down a bit. */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      aria-label="回到頂端"
      title="回到頂端"
      onClick={toTop}
      className={cn(
        `fixed bottom-[24px] right-[24px] z-[1500] inline-flex size-[46px] items-center
        justify-center rounded-full border-0 bg-holo text-white shadow-glow cursor-pointer
        transition-all hover:-translate-y-[2px] max-mobile-lg:bottom-[16px] max-mobile-lg:right-[16px]`,
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[12px] opacity-0',
      )}
    >
      <ArrowUp className="size-[20px]" />
    </button>
  );
}
