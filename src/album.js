// Albüm ekranı (her dünya bir sayfa) ve sonsuz modda dünya seçme ekranı

import { W } from './config.js';
import { CHAINS, WORLDS, worldOf } from './data.js';
import { S, useWorld } from './state.js';
import { V } from './view.js';
import { ctx, background, roundRect, drawAnimal, circleBtn, iconHome, iconLock, iconEndless } from './render.js';
import { drawIcon } from './art.js';
import { startEndless, toMenu } from './game.js';
import { unlockedUpTo, writeSave } from './save.js';
import { has, isNew, pageCount, pageDone, pageNew, LAST_AFTER } from './stickers.js';
import { sfx, animalSound, haptic } from './audio.js';

const N = CHAINS.length;
const openWorld = () => worldOf(unlockedUpTo());
const text = (t, x, y, size, color, align = 'center') => {
  ctx.font = `900 ${size}px system-ui,sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(t, x, y);
};
const homeBtn = () => ({ x: 38, y: 45 + V.hud, r: 26, act: toMenu, icon: 'home' });

// ---------- Albüm ----------
// Dokuz hayvan 3x3, sayfanın en büyüğü altta ortada
const spot = (L) => (L < 9 ? { x: 80 + (L % 3) * 120, y: 172 + Math.floor(L / 3) * 112, r: 33 } : { x: 200, y: 506, r: 41 });
export const page = { k: 0, x: 0, drag: null, poke: null };   // x: sayfanın yana kayması, poke: dokunulan hayvan

export function toAlbum() {
  const fresh = S.save.fresh;
  S.state = 'album'; S.particles = [];
  openPage(fresh.length ? Math.floor(fresh[fresh.length - 1] / 10) : openWorld(), 0);
}
// Sayfadaki "yeni" işaretleri bakılınca kaydedilir ama sayfa çevrilene kadar görünür kalır
let marks = [];
function openPage(k, dir) {
  page.k = k; page.x = dir * W; page.poke = null; useWorld(k);
  marks = CHAINS[k].map((_, L) => isNew(k, L));
  if (pageNew(k)) { S.save.fresh = S.save.fresh.filter((id) => Math.floor(id / 10) !== k); writeSave(); }
}
export function turnPage(d) {
  const k = page.k + d;
  if (k < 0 || k >= N) return;
  const x = page.x; openPage(k, 0); page.x = x + d * W; sfx.tap();
}
function poke(L) {
  page.poke = { L, t: 0 };
  if (has(page.k, L)) { useWorld(page.k); animalSound(L, 1); haptic(12); } else sfx.tap();
}
export function albumButtons() {
  const y = 622 + V.foot * 0.5;
  return [homeBtn(),
    ...(page.k > 0 ? [{ x: 60, y, r: 24, act: () => turnPage(-1), icon: 'prev' }] : []),
    ...(page.k < N - 1 ? [{ x: W - 60, y, r: 24, act: () => turnPage(1), icon: 'next' }] : [])];
}
// Parmak: sürükle = sayfa çevir, dokun = hayvan sesini duy
export function albumDown(p) { page.drag = { x0: p.x, y0: p.y, from: page.x, moved: false }; }
export function albumMove(p) {
  const d = page.drag; if (!d) return;
  if (!d.moved && Math.abs(p.x - d.x0) > 22) { d.moved = true; d.x0 = p.x; }
  if (!d.moved) return;
  const x = d.from + p.x - d.x0, edge = (x > 0 && page.k === 0) || (x < 0 && page.k === N - 1);
  page.x = edge ? x * 0.25 : x;                    // son sayfada lastik gibi direnir
}
export function albumUp(p) {
  const d = page.drag; page.drag = null; if (!d) return;
  if (d.moved) { if (Math.abs(page.x) > 60) turnPage(page.x < 0 ? 1 : -1); return; }
  const L = CHAINS[page.k].findIndex((_, i) => { const s = spot(i); return Math.hypot(p.x - s.x, p.y - s.y) < s.r + 16; });
  if (L >= 0) poke(L);
}
export function albumCancel() { page.drag = null; }
export function updateAlbum(dt) {
  if (!page.drag) page.x = Math.abs(page.x) < 0.5 ? 0 : page.x * Math.pow(0.00002, dt);
  if (page.poke && (page.poke.t += dt) > 0.7) page.poke = null;
}

function drawPage(k, dx) {
  useWorld(k);
  const done = pageDone(k), open = k <= openWorld();
  ctx.save(); ctx.translate(dx, 0);
  roundRect(18, 100, W - 36, 482, 34); ctx.fillStyle = 'rgba(255,251,240,0.94)'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = done ? '#FFC93C' : WORLDS[k].rim[0]; ctx.stroke();
  CHAINS[k].forEach((lv, L) => {
    const s = spot(L), own = has(k, L), pk = page.k === k && page.poke && page.poke.L === L ? page.poke.t : -1;
    ctx.beginPath(); ctx.ellipse(s.x, s.y + s.r * 1.02, s.r * 0.8, s.r * 0.16, 0, 0, 7); ctx.fillStyle = 'rgba(80,60,40,0.12)'; ctx.fill();
    if (own) {
      const hop = pk >= 0 ? Math.abs(Math.sin(pk / 0.7 * Math.PI * 2)) * (1 - pk / 0.7) * 26 : 0;
      drawAnimal(L, s.x, s.y - hop, s.r, 1, pk >= 0 ? 'happy' : 'open');
    } else drawAnimal(L, s.x + (pk >= 0 ? Math.sin(pk * 45) * 5 * (1 - pk / 0.7) : 0), s.y, s.r, 1, 'shadow');
    const y = s.y + s.r + 17, last = L === CHAINS[k].length - 1, near = S.save.album[k][L - 1];
    if (own) text('×' + S.save.album[k][L], s.x, y, 15, '#7A6A58');
    else if (last && near) {                       // sona giden ikinci yol: öncekini beş kez yap
      drawAnimal(L - 1, s.x - 18, y, 9); text(`${Math.min(near, LAST_AFTER)}/${LAST_AFTER}`, s.x - 4, y + 1, 15, '#7A6A58', 'left');
    }
    if (own && marks[L] && page.k === k) { ctx.beginPath(); ctx.arc(s.x + s.r * 0.85, s.y - s.r * 0.85, 8 + Math.sin(S.time * 5), 0, 7); ctx.fillStyle = '#FF5A5A'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#FFF'; ctx.stroke(); }
  });
  if (!open) { ctx.beginPath(); ctx.arc(W - 52, 134, 22, 0, 7); ctx.fillStyle = '#E4E7F0'; ctx.fill(); iconLock(W - 52, 132, 26); }
  ctx.restore();
}
export function renderAlbum() {
  background(page.k);
  if (page.x > 0 && page.k > 0) drawPage(page.k - 1, page.x - W);
  if (page.x < 0 && page.k < N - 1) drawPage(page.k + 1, page.x + W);
  drawPage(page.k, page.x);
  useWorld(page.k);
  const y = 45 + V.hud, done = pageDone(page.k);
  roundRect(W / 2 - 80, y - 27, 160, 54, 27); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
  if (done) drawIcon(ctx, 'crown', W / 2 - 46, y, 15); else iconAlbum(W / 2 - 44, y, 30, '#EE8A2E', '#FFF');
  text(`${pageCount(page.k)}/${CHAINS[page.k].length}`, W / 2 - 18, y + 2, 27, '#3A3A5A', 'left');
  const fy = 622 + V.foot * 0.5;
  for (let k = 0; k < N; k++) {                    // sayfa noktaları
    const x = W / 2 + (k - (N - 1) / 2) * 30;
    ctx.beginPath(); ctx.arc(x, fy, k === page.k ? 9 : 6, 0, 7); ctx.fillStyle = pageDone(k) ? '#FFC93C' : k === page.k ? '#FFFFFF' : 'rgba(255,255,255,0.6)'; ctx.fill();
    if (pageNew(k)) { ctx.beginPath(); ctx.arc(x + 7, fy - 8, 5, 0, 7); ctx.fillStyle = '#FF5A5A'; ctx.fill(); }
  }
  albumButtons().forEach(drawNav);
}
function drawNav(b) {
  circleBtn(b.x, b.y, b.r, '#7C8CF8', '#5E6EE0');
  if (b.icon === 'home') { iconHome(b.x, b.y, 24); return; }
  const d = b.icon === 'next' ? 1 : -1;
  ctx.strokeStyle = '#FFF'; ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(b.x - 4 * d, b.y - 9); ctx.lineTo(b.x + 5 * d, b.y); ctx.lineTo(b.x - 4 * d, b.y + 9); ctx.stroke(); ctx.lineCap = 'butt';
}
export function iconAlbum(x, y, s, fill = '#FFF', mark = '#EE8A2E') {   // defter ve üstünde pati
  roundRect(x - s * 0.42, y - s * 0.5, s * 0.84, s, s * 0.14); ctx.fillStyle = fill; ctx.fill();
  ctx.fillStyle = mark; ctx.fillRect(x - s * 0.28, y - s * 0.5, s * 0.07, s);
  ctx.beginPath(); ctx.ellipse(x + s * 0.1, y + s * 0.13, s * 0.15, s * 0.12, 0, 0, 7); ctx.fill();
  for (const [dx, dy] of [[-0.07, -0.05], [0.04, -0.14], [0.16, -0.14], [0.27, -0.05]]) { ctx.beginPath(); ctx.arc(x + s * dx, y + s * dy, s * 0.055, 0, 7); ctx.fill(); }
}

// ---------- Sonsuz: hangi dünya? ----------
export function pickEndless() {                    // tek dünya açıkken sormadan başla
  if (openWorld() === 0) startEndless(0); else { S.state = 'worlds'; S.particles = []; }
}
export function worldButtons() {
  const top = openWorld();
  return [homeBtn(), ...WORLDS.map((_, k) => ({ x: W / 2, y: 152 + k * 122 + V.hud * 0.3, w: 340, h: 106, world: k, main: k === top, act: k <= top ? () => startEndless(k) : () => {} }))];
}
export function renderWorlds() {
  const top = openWorld(); background(top);
  const [home, ...cards] = worldButtons(), y = 45 + V.hud;
  drawNav(home);
  roundRect(W / 2 - 60, y - 27, 120, 54, 27); ctx.fillStyle = '#A56BF0'; ctx.fill(); iconEndless(W / 2, y, 42);
  for (const b of cards) {
    const wd = WORLDS[b.world], open = b.world <= top, l = b.x - b.w / 2, t = b.y - b.h / 2;
    useWorld(b.world);
    roundRect(l, t + 7, b.w, b.h, 28); ctx.fillStyle = open ? wd.rim[1] : '#858DA5'; ctx.fill();
    roundRect(l, t, b.w, b.h, 28); ctx.fillStyle = open ? wd.ground : '#B9BFCE'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = pageDone(b.world) ? '#FFC93C' : '#FFFFFF'; ctx.stroke();
    [0, 2, 4].forEach((L, i) => drawAnimal(L, l + 48 + i * 62, b.y, 25 + i * 3, 1, open ? 'open' : 'shadow'));
    if (!open) { iconLock(b.x + b.w / 2 - 58, b.y, 46); continue; }
    roundRect(b.x + 54, b.y - 21, 102, 42, 21); ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.fill();
    iconAlbum(b.x + 76, b.y, 24, '#EE8A2E', '#FFF'); text(`${pageCount(b.world)}/${CHAINS[b.world].length}`, b.x + 92, b.y + 1, 19, '#3A3A5A', 'left');
  }
  useWorld(top);
}
