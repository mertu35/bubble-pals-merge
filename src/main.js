// Giriş noktası: girdiyi bağla, YouTube duraklatma/ses olaylarını dinle, oyun döngüsünü başlat

import { STAGES } from './data.js';
import { S, useWorld } from './state.js';
import { YT } from './sdk.js';
import { unlockAudio, animalSound, setPaused, setAudioOn } from './audio.js';
import { loadSave, writeSave, unlockedUpTo } from './save.js';
import { startStage, startEndless, toMap, toMenu, toEnd, drop, update, win as forceWin } from './game.js';
import { updateMusic } from './music.js';
import { render, tuneQuality } from './render.js';
import { pathX, nodeY, focusScroll } from './map.js';
import { initInput } from './input.js';

initInput();

// ---------- Duraklatma ve ses (sadece YouTube'un bildirimleriyle; Page Visibility kullanmak yasak) ----------
let raf = 0, last = performance.now();
function halt(v) {                                 // duraklatınca döngü tamamen durur
  if (v === S.halted) return;
  S.halted = v; setPaused(v); cancelAnimationFrame(raf);
  if (v) writeSave(); else { last = performance.now(); raf = requestAnimationFrame(frame); }
}
if (YT) {
  try { setAudioOn(YT.system.isAudioEnabled()); } catch (e) {}
  YT.system.onAudioEnabledChange(setAudioOn);
  YT.system.onPause(() => halt(true));
  YT.system.onResume(() => halt(false));
  YT.system.getLanguage().then((l) => { S.lang = String(l).slice(0, 2); }).catch(() => {});
  addEventListener('error', () => YT.health.logError());
} else S.lang = (navigator.language || 'en').slice(0, 2);   // YouTube'da dil sadece SDK'dan okunur

// ---------- Android uygulaması buradan konuşur (android/): geri tuşu ve arka plana geçiş ----------
if (!YT) window.__app = {
  halt,
  back() { if (S.tool) { S.tool = null; return true; } if (!S.ready || S.state === 'intro' || S.state === 'menu') return false; if (['map', 'album', 'worlds'].includes(S.state)) toMenu(); else toMap(); return true; },   // false: uygulama kapansın
};

// ---------- Test kancası: tarayıcı konsolundan oyunu sürmek için; YouTube'da kapalı ----------
if (!YT) window.__game = {
  get state() { return S.state; }, get stage() { return S.stageIdx; }, get made() { return S.made; },
  get movesLeft() { return S.movesLeft; }, get stageMoves() { return S.stageMoves; },
  get bodies() { return S.bodies.length; },
  get list() { return S.bodies.map((b) => ({ x: +b.x.toFixed(1), y: +b.y.toFixed(1), r: b.r, L: b.L, w: +b.w.toFixed(2) })); },
  get stars() { return S.save.stars.slice(); }, get curL() { return S.cur; },
  get starLost() { return S.starLost.slice(); }, get failReason() { return S.failReason; },
  get scroll() { return S.mapScroll; },
  start(i) { S.help = 0; startStage(i); },                 // ek süre yardımı olmadan (bot ölçümü bozulmasın)
  endless(w) { startEndless(w); }, get score() { return S.score; }, get best() { return S.save.best; },
  menu() { toMenu(); },
  retry() { startStage(S.stageIdx); },                    // tekrar düğmesi gibi: yardım korunur
  get combo() { return S.combo; }, get hint() { return S.hint && { x: S.hint.x, y: S.hint.y, L: S.hint.L }; }, toMap() { toMap(); }, end() { toEnd(); }, halt,
  win() { S.prog = S.stage.goals.map((g) => g.n); S.cages.forEach((c) => { c.done = true; }); S.bodies = []; forceWin(); },   // akış testi
  dropAt(x) { S.aimX = x; drop(); },                       // dokunmadan doğrudan bırak (bot için)
  setStars(arr) { S.save.stars = STAGES.map((_, i) => arr[i] | 0); },
  nodeScreen(i) { return { x: pathX(i), y: nodeY(i) }; },
  sound(k, L) { unlockAudio(); const w = S.curW; useWorld(k); animalSound(L); useWorld(w); },
  tick(sec) { for (let t = 0; t < sec; t += 1 / 60) update(1 / 60); render(); },
};

// ---------- Döngü ----------
let firstFrame = true, readySent = false;
function frame(t) {
  const raw = (t - last) / 1000, dt = Math.min(0.033, raw); last = t;
  tuneQuality(raw);
  if (!S.paused) { update(dt); updateMusic(); }
  render();
  if (firstFrame) { firstFrame = false; if (YT) YT.game.firstFrameReady(); }
  if (YT && !readySent && S.ready && S.state !== 'intro') { readySent = true; YT.game.gameReady(); }   // açılış bitti, menü dokunulabilir
  raf = requestAnimationFrame(frame);
}
raf = requestAnimationFrame(frame);
// kayıt okunana kadar açılış logosu bekler
loadSave().then(() => {
  S.mapScroll = focusScroll(unlockedUpTo()); S.ready = true;
});
