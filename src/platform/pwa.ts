/**
 * Web-only PWA support: registers the service worker so the web build can be
 * installed ("Add to Home Screen") and opened again offline.
 *
 * No-ops on native and in development, where the Metro dev server serves
 * unhashed, changing bundles — caching those would pin stale code.
 * A production export (`expo export -p web`) gets a real /sw.js from the
 * checked-in `public/sw.js`, whose cache-first runtime for same-origin
 * GETs (JS/CSS/fonts/icons) is refreshed each load by revalidating the
 * app shell. It never caches WebSocket traffic (the online room relay),
 * so live multiplayer always hits the network.
 */
import { Platform } from 'react-native';

export function registerPwaServiceWorker(): void {
  if (Platform.OS !== 'web') return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (process.env.NODE_ENV !== 'production') return;

  const onReady = () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline caching is a nicety; the game still runs without it.
    });
  };
  // The app may already have fired `load` before this module ran.
  if (document.readyState === 'complete') onReady();
  else window.addEventListener('load', onReady);
}
