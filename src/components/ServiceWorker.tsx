'use client';
import { useEffect } from 'react';

/** Registers /sw.js, which only shows an offline notice when there is no connection (needed for the Android app). */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => { /* unsupported or blocked */ });
  }, []);
  return null;
}
