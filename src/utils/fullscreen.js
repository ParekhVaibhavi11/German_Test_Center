export function enterFullscreen() {
  try {
    const el = document.documentElement;
    const request = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    const result = request?.call(el);
    result?.catch?.(() => { });
  } catch {
    /* ignore unsupported/blocked fullscreen */
  }
}

export function exitFullscreen() {
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) return;
    const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
    const result = exit?.call(document);
    result?.catch?.(() => { });
  } catch {
    /* ignore unsupported/blocked fullscreen */
  }
}

export function isDocumentFullscreen() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}
