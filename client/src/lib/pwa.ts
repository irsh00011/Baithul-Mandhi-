export const PWA_MANIFEST_PATH = "/manifest.webmanifest";
export const PWA_SERVICE_WORKER_PATH = "/sw.js";

export function registerPwaServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  void navigator.serviceWorker.register(PWA_SERVICE_WORKER_PATH).catch(() => undefined);
}
