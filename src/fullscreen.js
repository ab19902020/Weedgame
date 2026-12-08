// (v1.7.5) Full screen, for the game in a browser (the Netlify site): a button in the top bar and one on the title
// screen. Not in the Android app (GCNative: it's full screen already), and not where the browser can't do it (an
// iPhone's Safari has no full screen for a page): there the buttons aren't shown. On a phone it also asks for
// landscape once it's full screen (Chrome on Android allows that only in full screen).
const doc = () => globalThis.document;
export const fullscreenSupported = () => {
  const d = doc(); if (!d || globalThis.GCNative) return false;
  const el = d.documentElement;
  return !!((d.fullscreenEnabled || d.webkitFullscreenEnabled) && (el.requestFullscreen || el.webkitRequestFullscreen));
};
export const isFullscreen = () => { const d = doc(); return !!(d?.fullscreenElement || d?.webkitFullscreenElement); };
export async function toggleFullscreen() {
  const d = doc(), el = d.documentElement;
  try {
    if (isFullscreen()) await (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else {
      await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
      if (matchMedia?.('(pointer: coarse)').matches) await screen.orientation?.lock?.('landscape').catch(() => {});
    }
  } catch (e) { console.warn('full screen', e); }
}
const ENTER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const EXIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
// a button that toggles it (fired on the press itself: a browser only allows full screen straight from a tap or click)
export function fullscreenButton(btn, style = 'icon') {
  if (!btn) return;
  if (!fullscreenSupported()) { btn.hidden = true; btn.style.display = 'none'; return; }
  let last = 0;
  const go = e => { e.preventDefault?.(); e.stopPropagation?.(); const t = performance.now(); if (t - last < 400) return; last = t; toggleFullscreen(); };
  btn.addEventListener('pointerup', go); btn.addEventListener('click', go);
  const show = () => { const on = isFullscreen(); btn.innerHTML = style === 'text' ? (on ? 'Exit full screen' : 'Full screen') : (on ? EXIT : ENTER) + `<b>${on ? 'Exit full' : 'Full screen'}</b>`; btn.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); };
  doc().addEventListener('fullscreenchange', show); doc().addEventListener('webkitfullscreenchange', show);
  show();
}
