export const PWA_INSTALL_EVENT = 'mds:installprompt';

let deferredPrompt: Event | null = null;

export function getInstallPrompt(): Event | null {
  return deferredPrompt;
}

export function initPWA(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    window.dispatchEvent(new CustomEvent(PWA_INSTALL_EVENT, { detail: e }));
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
  });

  if ('serviceWorker' in navigator) {
    const base = import.meta.env.BASE_URL || '/';
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => {
        /* service worker is optional; the app still works without it */
      });
    });
  }
}
