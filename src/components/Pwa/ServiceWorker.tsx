'use client';

import { useEffect, useRef } from 'react';
import { toast } from '@/components/ui/sonner';
import { useI18n } from '@/lib/i18n';

/**
 * Registers /sw.js in production builds (in dev it would cache stale code)
 * and offers a reload when a new version has been downloaded, instead of
 * swapping code under someone mid-edit.
 */
export default function ServiceWorker() {
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return undefined;
    let reloading = false;
    const onControllerChange = () => {
      // Only reload when the user asked for the update; the very first
      // install also changes controller and must not reload the page.
      if (reloading) window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const offerUpdate = (worker: ServiceWorker) => {
      toast(tRef.current('pwa.updateReady'), {
        id: 'sw-update',
        duration: Infinity,
        action: {
          label: tRef.current('pwa.reload'),
          onClick: () => {
            reloading = true;
            worker.postMessage('SKIP_WAITING');
          },
        },
      });
    };

    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(worker);
        });
      });
    }).catch(() => { /* the site still works without it */ });

    return () => navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  }, []);

  return null;
}
