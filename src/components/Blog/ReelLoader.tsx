'use client';

import { useEffect } from 'react';

/**
 * Makes the `@reel` cards in an article work: tapping one swaps its button for
 * the Instagram player. Nothing is requested from Instagram before the tap.
 */
export default function ReelLoader() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element | null)?.closest<HTMLButtonElement>('button[data-reel]');
      const src = button?.dataset.reel;
      if (!button || !src?.startsWith('https://www.instagram.com/')) return;
      const frame = document.createElement('iframe');
      frame.src = src;
      frame.title = button.dataset.title || 'Instagram Reel';
      frame.className = 'post-reel-frame';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.tabIndex = 0;
      button.replaceWith(frame);
      frame.focus();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
