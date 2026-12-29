// Harita: aşağıdan yukarı kaydırılan yol, dünya bölgeleri, süsler, bölüm düğümleri

import { W, H } from './config.js';
import { STAGES, WORLDS, ENDLESS_AT, worldOf } from './data.js';
import { drawIcon } from './art.js';
import { S, useWorld } from './state.js';
import { ctx, roundRect, drawAnimal, drawStar, drawBubble, countBadge, iconLock, iconEndless, circleBtn } from './render.js';
import { unlockedUpTo, totalStars, allDone, endlessOpen } from './save.js';

// ---------- Harita (aşağıdan yukarı kaydırılan yol) ----------
// İçerik koordinatı: bölüm i'nin yüksekliği -i*STEP. Ekran y = MAP_BASE + içerikY + mapScroll
const STEP = 112, MAP_BASE = H - 120, END_H = 260;   // END_H: son bölümün üstünde kalan boşluk
export const pathX = (t) => W / 2 + Math.sin(t * 0.85) * 105;
export const nodeY = (i) => MAP_BASE - i * STEP + S.mapScroll;
const MAP_MAX = (STAGES.length - 0.5) * STEP + END_H - MAP_BASE;
export const WALK_WAIT = 0.4, WALK_TIME = 1.1;   // kilit açılışı: bekle, sonra yıldız yürüsün (sn)
export const drag = { on: false, y0: 0, s0: 0, moved: false, node: -1, ly: 0, lt: 0 };
export const clampScroll = (s) => Math.max(0, Math.min(MAP_MAX, s));
export const focusScroll = (i) => clampScroll(i * STEP - (MAP_BASE - H * 0.55));

// Dünya bölgelerinin içerik koordinatları: [alt, üst]
const worldSpan = (k) => [k === 0 ? 1e4 : -(k * 10 - 0.5) * STEP,
  k === WORLDS.length - 1 ? -((STAGES.length - 0.5) * STEP + END_H) : -(k * 10 + 9.5) * STEP];

// Sabit tohumlu rastgele süsler (her açılışta aynı yerde dursun)
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const DECOR = [];
for (let k = 0; k < WORLDS.length; k++) {
  const [bot, top] = worldSpan(k);
  const lo = Math.min(bot, 200), hi = top;
  const types = k === 0 ? ['fence', 'hay', 'tuft', 'tuft'] : k === 1 ? ['palm', 'bush', 'flower', 'palm'] : k === 2 ? ['wave', 'wave', 'bubble'] : ['pine', 'pine', 'drift'];
  for (let n = 0, tries = 0; n < 34 && tries < 500; tries++) {
    const y = hi + rnd() * (lo - hi), x = 20 + rnd() * (W - 40);
    if (Math.abs(x - pathX(-y / STEP)) < 75) continue;   // yolun üstüne koyma
    DECOR.push({ k, x, y, t: types[Math.floor(rnd() * types.length)], s: 0.8 + rnd() * 0.5 }); n++;
  }
}
function drawDecor(d, sy) {
  const x = d.x, s = d.s;
  switch (d.t) {
    case 'fence':
      ctx.fillStyle = '#C8935E';
      for (let i = 0; i < 3; i++) { roundRect(x - 22 * s + i * 20 * s, sy - 14 * s, 5 * s, 22 * s, 2); ctx.fill(); }
      ctx.fillRect(x - 24 * s, sy - 9 * s, 50 * s, 4 * s); ctx.fillRect(x - 24 * s, sy, 50 * s, 4 * s); break;
    case 'hay':
      roundRect(x - 16 * s, sy - 11 * s, 32 * s, 22 * s, 6 * s); ctx.fillStyle = '#F2CF5B'; ctx.fill();
      ctx.strokeStyle = '#D9AE35'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(x - 6 * s, sy - 11 * s); ctx.lineTo(x - 6 * s, sy + 11 * s); ctx.moveTo(x + 6 * s, sy - 11 * s); ctx.lineTo(x + 6 * s, sy + 11 * s); ctx.stroke(); break;
    case 'tuft':
      ctx.strokeStyle = 'rgba(40,110,40,0.45)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath();
      for (const a of [-0.5, 0, 0.5]) { ctx.moveTo(x, sy); ctx.lineTo(x + Math.sin(a) * 9 * s, sy - Math.cos(a) * 10 * s); }
      ctx.stroke(); ctx.lineCap = 'butt'; break;
    case 'flower': {
      const c = ['#FF8FB1', '#FFD93D', '#FFFFFF', '#C59BFF'][Math.floor(d.s * 37) % 4];
      ctx.fillStyle = c;
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 6 * s, sy + Math.sin(a) * 6 * s, 4.5 * s, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#F5A623'; ctx.beginPath(); ctx.arc(x, sy, 3.5 * s, 0, 7); ctx.fill(); break;
    }
    case 'bush':
      ctx.fillStyle = '#4FA84F';
      ctx.beginPath(); ctx.arc(x - 9 * s, sy, 11 * s, 0, 7); ctx.arc(x + 9 * s, sy, 11 * s, 0, 7); ctx.arc(x, sy - 8 * s, 12 * s, 0, 7); ctx.fill(); break;
    case 'palm':
      ctx.strokeStyle = '#8B5E34'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, sy + 14 * s); ctx.quadraticCurveTo(x + 6 * s, sy, x + 2 * s, sy - 16 * s); ctx.stroke();
      ctx.fillStyle = '#2E9E4F';
      for (const a of [-2.6, -1.9, -1.2, -0.5, 0.2]) {
        ctx.beginPath(); ctx.ellipse(x + 2 * s + Math.cos(a) * 11 * s, sy - 16 * s + Math.sin(a) * 6 * s, 12 * s, 4 * s, a, 0, 7); ctx.fill();
      }
      ctx.lineCap = 'butt'; break;
    case 'wave':
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 3; i++) ctx.arc(x - 16 * s + i * 16 * s, sy, 8 * s, Math.PI, 0);
      ctx.stroke(); break;
    case 'bubble':
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      for (const [dx, dy, rr] of [[0, 0, 6], [10, -10, 4], [4, -20, 3]]) { ctx.beginPath(); ctx.arc(x + dx * s, sy + dy * s, rr * s, 0, 7); ctx.stroke(); }
      break;
    case 'drift':                          // kar yığını
      ctx.fillStyle = 'rgba(235,242,252,0.85)'; ctx.beginPath(); ctx.ellipse(x, sy, 20 * s, 7 * s, 0, 0, 7); ctx.ellipse(x + 8 * s, sy - 4 * s, 11 * s, 7 * s, 0, 0, 7); ctx.fill(); break;
    case 'pine':
      ctx.fillStyle = '#4A3A3A'; ctx.fillRect(x - 3 * s, sy + 4 * s, 6 * s, 10 * s);
      ctx.fillStyle = '#2C4470';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x, sy - 30 * s + i * 10 * s); ctx.lineTo(x + (16 - i * 2) * s, sy - 6 * s + i * 8 * s); ctx.lineTo(x - (16 - i * 2) * s, sy - 6 * s + i * 8 * s); ctx.fill(); }
      break;
  }
}
function drawWorldSign(k, sy, locked, cx = W / 2) {
  useWorld(k);
  const icons = WORLDS[k].animals, w = 30 + icons.length * 40;
  roundRect(cx - w / 2, sy - 26, w, 52, 26);
  ctx.fillStyle = locked ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.92)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = locked ? 'rgba(0,0,0,0.1)' : '#F2A900'; ctx.stroke();
  icons.forEach((L, i) => drawAnimal(L, cx - (icons.length - 1) * 20 + i * 40, sy, 17, locked ? 0.4 : 1));
}
export function renderMap() {
  // dünya bölgeleri
  for (let k = 0; k < WORLDS.length; k++) {
    const [bot, top] = worldSpan(k);
    const y1 = Math.min(H, MAP_BASE + bot + S.mapScroll), y0 = Math.max(0, MAP_BASE + top + S.mapScroll);
    if (y1 <= 0 || y0 >= H) continue;
    ctx.fillStyle = WORLDS[k].ground; ctx.fillRect(0, y0, W, y1 - y0);
  }
  // yumuşak geçişler
  for (let k = 1; k < WORLDS.length; k++) {
    const yb = MAP_BASE + worldSpan(k)[0] + S.mapScroll;
    if (yb < -40 || yb > H + 40) continue;
    const g = ctx.createLinearGradient(0, yb - 30, 0, yb + 30);
    g.addColorStop(0, WORLDS[k].ground); g.addColorStop(1, WORLDS[k - 1].ground);
    ctx.fillStyle = g; ctx.fillRect(0, yb - 30, W, 60);
  }
  // süsler
  for (const d of DECOR) {
    const sy = MAP_BASE + d.y + S.mapScroll;
    if (sy > -40 && sy < H + 40) drawDecor(d, sy);
  }

  // yol
  const tMax = STAGES.length + 0.01;
  const roadPts = [];
  for (let t = -1.5; t <= tMax; t += 0.1) roadPts.push([pathX(t), MAP_BASE - t * STEP + S.mapScroll]);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [wdt, col] of [[34, '#D9BD7E'], [26, '#F5E6B8']]) {
    ctx.lineWidth = wdt; ctx.strokeStyle = col; ctx.beginPath();
    roadPts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  }
  ctx.setLineDash([2, 16]); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath();
  roadPts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.setLineDash([]); ctx.lineCap = 'butt';

  // dünya tabelaları (hangi hayvanlar o dünyada)
  const top = S.walk ? Math.min(S.walk.from, unlockedUpTo()) : unlockedUpTo();   // yıldız varana dek kilitli görünür
  drawWorldSign(0, MAP_BASE + 92 + S.mapScroll, false);
  for (let k = 1; k < WORLDS.length; k++)                 // yolun boş tarafına
    drawWorldSign(k, MAP_BASE + worldSpan(k)[0] + S.mapScroll, top < k * 10, pathX(k * 10 - 0.5) > W / 2 ? 105 : W - 105);

  // bölüm düğümleri
  for (let i = 0; i < STAGES.length; i++) {
    const x = pathX(i), y = nodeY(i);
    if (y < -70 || y > H + 70) continue;
    useWorld(worldOf(i));
    const s = STAGES[i], open = i <= top, isNext = i === top;
    const r = 38 * (drag.on && drag.node === i ? 1.15 : isNext ? 1 + Math.sin(S.time * 5) * 0.06 : 1);   // basılan bölüm şişer
    ctx.beginPath(); ctx.arc(x, y + 4, r + 6, 0, 7); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 7);
    ctx.fillStyle = open ? (isNext ? '#4CD964' : '#FFFFFF') : '#DDE3E8'; ctx.fill();
    if (open) {
      if (s.items.length === 1) {
        const g0 = s.items[0];
        drawAnimal(g0.L, x, y, g0.cage ? r - 12 : r - 5);
        if (g0.cage) drawBubble(x, y, r - 4);
        if (g0.n > 1) countBadge(x + r * 0.75, y - r * 0.75, g0.n, 15);
      } else {                               // karışık hedef: hayvanlar yan yana
        const m = s.items.length, rr = (r - 3) / (m === 2 ? 1.75 : m === 3 ? 2.2 : 2.1);   // 4 hedef: 2x2
        s.items.forEach((g, k) => {
          const gx = m > 3 ? x + (k % 2 - 0.5) * rr * 1.9 : x + (k - (m - 1) / 2) * rr * 1.75;
          const gy = m > 3 ? y + ((k >> 1) - 0.5) * rr * 1.9 : y;
          drawAnimal(g.L, gx, gy, g.cage ? rr * 0.75 : rr * 0.95);
          if (g.cage) drawBubble(gx, gy, rr * 0.95);
          if (g.n > 1) countBadge(gx + rr * 0.6, gy - rr * 0.8, g.n, 11);
        });
      }
      if (!isNext || S.save.stars[i]) {
        roundRect(x - 40, y + r - 2, 80, 24, 12); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
        for (let k = 0; k < 3; k++) drawStar(x - 24 + k * 24, y + r + 10, 9, k < S.save.stars[i]);
      }
    } else {
      iconLock(x, y, 38);
    }
  }

  // yolun sonu: tüm bölümler geçilince altına dönen büyük yıldız
  const ey = nodeY(STAGES.length);
  if (ey > -80 && ey < H + 80) {
    const all = allDone(), x = pathX(STAGES.length);
    ctx.beginPath(); ctx.arc(x, ey, 50, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
    drawStar(x, ey + 2, all ? 36 * (1 + Math.sin(S.time * 4) * 0.06) : 36, all);
  }

  if (S.walk) {                                // yoldan yürüyen yıldız
    const u = Math.max(0, Math.min(1, (S.walk.t - WALK_WAIT) / WALK_TIME)), e = u * u * (3 - 2 * u), t = S.walk.from + e;
    drawStar(pathX(t), nodeY(t) - 14 * Math.abs(Math.sin(e * Math.PI * 3)), 24, true);
  }

  // ilk açılışta el ipucu
  if (totalStars() === 0) {
    const d = 62 + Math.abs(Math.sin(S.time * 4)) * 10;      // el sağ alttan bölümü gösterir
    drawIcon(ctx, 'hand', pathX(0) + d * 0.8, nodeY(0) + d * 0.45, 26, -1.06);
  }

  drawEndlessButton();

  // üst bilgi: toplam yıldız (kaymaz)
  const fade = ctx.createLinearGradient(0, 0, 0, 90);
  fade.addColorStop(0, 'rgba(255,255,255,0.55)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade; ctx.fillRect(0, 0, W, 90);
  roundRect(W / 2 - 92, 18, 184, 54, 27); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
  drawStar(W / 2 - 40, 45, 18, true);
  ctx.font = 'bold 28px system-ui,sans-serif'; ctx.fillStyle = '#3A3A5A';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${totalStars()}/${STAGES.length * 3}`, W / 2 - 14, 47);
}
// Sonsuz mod düğmesi: haritanın sağ altında durur, kaymaz
const EB = { x: W - 48, y: H - 62, r: 32 };
export const ENDLESS_NODE = -2;
function drawEndlessButton() {
  if (endlessOpen()) {
    const r = EB.r * (drag.on && drag.node === ENDLESS_NODE ? 1.12 : S.save.best ? 1 : 1 + Math.sin(S.time * 5) * 0.06);   // hiç oynanmadıysa nabız atar
    circleBtn(EB.x, EB.y, r, '#A56BF0', '#7B45C4'); iconEndless(EB.x, EB.y, r * 0.95);
    if (!S.save.best) return;
    ctx.font = 'bold 15px system-ui,sans-serif';
    const t = String(S.save.best), w = ctx.measureText(t).width + 34, x = Math.min(EB.x - w / 2, W - w - 6);
    roundRect(x, EB.y + 32, w, 24, 12); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
    drawIcon(ctx, 'crown', x + 14, EB.y + 44, 8);
    ctx.fillStyle = '#3A3A5A'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + 26, EB.y + 45);
  } else {                                       // kilitli: kaçıncı bölümden sonra açılacağı yazar
    circleBtn(EB.x, EB.y, EB.r, '#C3C9D6', '#A3AABC'); iconEndless(EB.x, EB.y, EB.r * 0.95);
    roundRect(EB.x - 27, EB.y + 24, 54, 24, 12); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
    iconLock(EB.x - 12, EB.y + 34, 20);
    ctx.font = 'bold 15px system-ui,sans-serif'; ctx.fillStyle = '#5B6078'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(ENDLESS_AT, EB.x + 5, EB.y + 37);
  }
}
export function mapNodeAt(p) {
  if (Math.hypot(p.x - EB.x, p.y - EB.y) < EB.r + 8) return endlessOpen() ? ENDLESS_NODE : -1;
  const top = unlockedUpTo();
  for (let i = 0; i <= top; i++) if (Math.hypot(p.x - pathX(i), p.y - nodeY(i)) < 50) return i;
  if (allDone() && Math.hypot(p.x - pathX(STAGES.length), p.y - nodeY(STAGES.length)) < 55) return STAGES.length;   // son yıldız: bitiş ekranı
  return -1;
}

// Harita kaydırma: sıradaki bölüme yumuşak kayma ve parmakla fırlatma ataleti
export function updateMap(dt) {
  if (drag.on) return;
  if (S.mapGoal !== null) {
    S.mapScroll += (S.mapGoal - S.mapScroll) * Math.min(1, dt * 4);
    if (Math.abs(S.mapGoal - S.mapScroll) < 0.5) { S.mapScroll = S.mapGoal; S.mapGoal = null; }
  } else if (S.mapVel) {
    S.mapScroll = clampScroll(S.mapScroll + S.mapVel * dt);
    S.mapVel *= Math.pow(0.03, dt);
    if (Math.abs(S.mapVel) < 5) S.mapVel = 0;
  }
}

