import { Platform } from 'react-native';

/**
 * Web-only "install to home screen" helper. The browser fires
 * `beforeinstallprompt` when the app can be installed; we hold that event
 * and show our own button after the first finished round.
 */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: InstallEvent | null = null;
let started = false;

export function initInstallPrompt(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || started) return;
  started = true;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as InstallEvent;
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
  });
}

export function isStandalone(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone) return true;
  return typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
}

export function canPromptInstall(): boolean {
  return Platform.OS === 'web' && deferred !== null;
}

export function isIosSafari(): boolean {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent ?? '';
  return /iPad|iPhone|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua);
}

export async function promptInstall(): Promise<'prompted' | 'unavailable'> {
  if (!deferred) return 'unavailable';
  const event = deferred;
  deferred = null;
  try {
    await event.prompt();
    await event.userChoice;
    return 'prompted';
  } catch {
    return 'unavailable';
  }
}

const DISMISS_KEY = 'oddly:install-dismissed';

export function installDismissed(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInstall(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // Storage can be blocked; the nudge just shows again next time.
  }
}
