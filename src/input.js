// Girdi: dokunma/fare (tek parmak kuralı), harita kaydırma, klavye

import { S } from './state.js';
import { V } from './view.js';
import { cv } from './render.js';
import { drag, clampScroll, mapNodeAt, MENU_NODE } from './map.js';
import { STAGES } from './data.js';
import { unlockedUpTo } from './save.js';
import { buttons, startStage, toMap, toMenu, toEnd, drop, clampX } from './game.js';
import { skipIntro } from './intro.js';
import { albumDown, albumMove, albumUp, albumCancel, turnPage } from './album.js';
import { toolTap } from './boost.js';
import { unlockAudio, sfx } from './audio.js';

function toLocal(e) {
  const r = cv.getBoundingClientRect();
  return { x: V.fl + (e.clientX - r.left) / r.width * (V.fr - V.fl), y: V.t + (e.clientY - r.top) / r.height * (V.b - V.t) };
}
function hitButton(p) {
  for (const b of buttons()) if (b.w ? Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.y - b.y) < b.h / 2 + 6 : b.act && Math.hypot(p.x - b.x, p.y - b.y) < b.r + 12) return b;
  return null;
}
// Tek parmak kuralı: ilk dokunan parmak bitene kadar diğer parmaklar yok sayılır
let activeId = null;
const TAP_SLOP = 22;   // parmak bu kadar kaysa da dokunuş sayılır (çocuk parmağı titrer)
export function initInput() {
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); if (S.halted || !S.ready) return;
  unlockAudio();
  if (activeId !== null && activeId !== e.pointerId) return;
  activeId = e.pointerId;
  const p = toLocal(e);
  if (S.state === 'intro') { skipIntro(); return; }
  if (S.state === 'menu') {                    // kart parmak kalkınca açılır, düğme hemen çalışır
    const b = hitButton(p);
    if (b && b.w) S.menuPress = S.menuSel = b.sel; else if (b) { b.act(); sfx.tap(); }
    return;
  }
  if (S.state === 'map') {                     // harita: sürükle = kaydır, dokun = bölüm seç
    Object.assign(drag, { on: true, y0: p.y, s0: S.mapScroll, moved: false, node: mapNodeAt(p), ly: p.y, lt: performance.now() });
    S.mapGoal = null; S.mapVel = 0;
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    return;
  }
  if (S.state === 'play' && S.tool) { toolTap(p); return; }   // çekiç ya da seçme: hayvana dokun
  const b = hitButton(p);
  if (b) { sfx.tap(); b.act(); return; }
  if (S.state === 'album') { albumDown(p); try { cv.setPointerCapture(e.pointerId); } catch (_) {} return; }
  if (S.state !== 'play') return;
  S.introT = Math.max(S.introT, 1.2 + (S.stage.items.length - 1) * 0.7);   // hedef penceresini dokununca hızla kapat
  S.pressing = true; S.aimX = p.x;
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', (e) => {
  if (activeId !== null && activeId !== e.pointerId) return;
  const p = toLocal(e);
  if (S.state === 'album') { albumMove(p); return; }
  if (S.state === 'map' && drag.on) {
    if (!drag.moved) {
      if (Math.abs(p.y - drag.y0) <= TAP_SLOP) return;
      Object.assign(drag, { moved: true, node: -1, y0: p.y, ly: p.y, lt: performance.now() });   // buradan sonra kaydırma
      return;
    }
    const now = performance.now(), dts = Math.max(1, now - drag.lt) / 1000;
    S.mapVel = S.mapVel * 0.5 + ((p.y - drag.ly) / dts) * 0.5;
    drag.ly = p.y; drag.lt = now;
    S.mapScroll = clampScroll(drag.s0 + (p.y - drag.y0));
    return;
  }
  if (S.state === 'play' && (S.pressing || e.pointerType === 'mouse')) S.aimX = p.x;
});
cv.addEventListener('pointerup', (e) => {
  if (activeId !== null && activeId !== e.pointerId) return;
  activeId = null;
  if (S.state === 'menu') {
    const b = hitButton(toLocal(e)), press = S.menuPress; S.menuPress = -1;
    if (b && b.w && b.sel === press) { sfx.tap(); b.act(); }
    return;
  }
  if (S.state === 'album') { albumUp(toLocal(e)); return; }
  if (S.state === 'map' && drag.on) {
    drag.on = false;
    if (!drag.moved) {
      S.mapVel = 0;
      const i = drag.node; drag.node = -1;       // parmağın ilk bastığı bölüm
      if (i === MENU_NODE) { sfx.tap(); toMenu(); }
      else if (i >= 0) { sfx.tap(); if (i < STAGES.length) startStage(i); else toEnd(); }
    } else if (performance.now() - drag.lt > 80) S.mapVel = 0;   // durup bıraktıysa fırlatma yok
    return;
  }
  if (S.pressing) { S.aimX = toLocal(e).x; drop(); }
  S.pressing = false;
});
cv.addEventListener('pointercancel', () => { S.pressing = false; drag.on = false; drag.node = -1; activeId = null; S.menuPress = -1; albumCancel(); });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('wheel', (e) => {
  if (S.state !== 'map') return;
  e.preventDefault(); S.mapGoal = null; S.mapVel = 0;
  S.mapScroll = clampScroll(S.mapScroll - e.deltaY * 0.6);
}, { passive: false });
// Klavye: ok tuşları nişan/kaydırma, boşluk bırak, Enter ana düğme, Esc harita (Esc'de preventDefault yasak)
addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();   // oyunu saran sayfa (itch.io) kaymasın
  if (S.halted || !S.ready) return;
  const ok = e.key === 'Enter' || e.key === ' ';
  if (S.state === 'intro') { skipIntro(); return; }
  if (S.state === 'menu' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { S.menuSel = Math.max(0, Math.min(2, S.menuSel + (e.key === 'ArrowUp' ? -1 : 1))); return; }
  if (e.key === 'Escape' && ['map', 'menu', 'album', 'worlds'].includes(S.state)) { if (S.state !== 'menu') { sfx.tap(); toMenu(); } return; }
  if (S.state === 'album') { if (e.key === 'ArrowLeft') turnPage(-1); if (e.key === 'ArrowRight') turnPage(1); return; }
  if (S.state === 'map') {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { S.mapGoal = null; S.mapScroll = clampScroll(S.mapScroll + (e.key === 'ArrowUp' ? 60 : -60)); }
    if (ok && !e.repeat) { unlockAudio(); sfx.tap(); startStage(unlockedUpTo()); }
    return;
  }
  if (e.key === 'Escape') { sfx.tap(); if (S.tool) S.tool = null; else toMap(); return; }
  if (S.state !== 'play') {
    const b = ok && !e.repeat && buttons().find((q) => q.main);
    if (b) { unlockAudio(); sfx.tap(); b.act(); }
    return;
  }
  if (e.key === 'ArrowLeft') S.aimX = clampX(S.aimX, S.cur) - 20;
  if (e.key === 'ArrowRight') S.aimX = clampX(S.aimX, S.cur) + 20;
  if (e.key === ' ' || e.key === 'ArrowDown') { unlockAudio(); drop(); }
});
}
