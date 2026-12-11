// (v1.7.25 / v1.7.26) Mission bail confirmation modal & prison.remand mini-game guard.
// Prevents accidental quits from races, Grand Prix, drone races and Drop Zone,
// and ensures stale prison.remand state never blocks starting mini-games.

let _activeModal = null;

export function clearStaleRemand(G) {
  const P = G?.prison;
  if (!P) return false;
  const me = G.brothers?.me;
  // Only genuinely in custody if custody object exists AND player is inside the custody site (or awaiting placement).
  if (P.custody && P.custody.placed && me && me.inside !== P.custody.site?.id) {
    P.custody = null;
    return true;
  }
  return false;
}

export function isCustodyBlocking(G) {
  clearStaleRemand(G);
  return !!G?.prison?.custody;
}

export function dismissMissionBail() {
  if (_activeModal) {
    _activeModal.remove();
    _activeModal = null;
  }
}

export function confirmMissionBail(G, opts, onConfirm) {
  const cfg = typeof opts === 'string'
    ? { title: opts, body: 'Leave the current activity and return to free roam?', onConfirm }
    : { ...(opts || {}), onConfirm: onConfirm || opts?.onConfirm };
  if (typeof document === 'undefined') {
    cfg.onConfirm?.();
    return true;
  }
  dismissMissionBail();
  const el = document.createElement('div');
  el.id = 'missionBailModal';
  el.className = 'mbOverlay';
  el.dataset.pad = 'menu';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.innerHTML = `
    <div class="mbCard">
      <div class="mbTitle">${String(cfg.title || 'Leave activity?').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]))}</div>
      <div class="mbBody">${String(cfg.body || 'Your current progress in this session will be lost.').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]))}</div>
      <div class="mbActions">
        <button type="button" class="mbBtn mbStay" data-mb="stay">${cfg.stayLabel || 'Keep playing'}</button>
        <button type="button" class="mbBtn mbQuit" data-mb="quit">${cfg.quitLabel || 'Leave'}</button>
      </div>
    </div>`;
  const close = (confirmed) => {
    window.removeEventListener('keydown', onKey, true);
    dismissMissionBail();
    if (confirmed) {
      G?.haptics?.tick?.();
      cfg.onConfirm?.();
    }
  };
  const onKey = (e) => {
    if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); e.stopPropagation(); close(false); }
    else if (e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); close(true); }
  };
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mb]');
    if (!btn) return;
    e.stopPropagation();
    close(btn.dataset.mb === 'quit');
  });
  for (const ev of ['pointerdown', 'touchstart']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  window.addEventListener('keydown', onKey, true);
  (document.getElementById('hud') || document.body).appendChild(el);
  _activeModal = el;
  el.querySelector('.mbStay')?.focus?.();
  return true;
}

export function isMissionBailOpen() {
  return !!_activeModal;
}
