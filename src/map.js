// Harita: aşağıdan yukarı kaydırılan yol, dünya bölgeleri, süsler, bölüm düğümleri

import { W, H } from './config.js';
import { STAGES, WORLDS, worldOf, firstOf } from './data.js';
import { drawIcon } from './art.js';
import { S, useWorld } from './state.js';
import { V } from './view.js';
import { ctx, roundRect, drawAnimal, drawStar, drawBubble, countBadge, iconLock, iconHome, circleBtn } from './render.js';
import { unlockedUpTo, totalStars, allDone } from './save.js';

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
const worldSpan = (k) => [k === 0 ? 1e4 : -(firstOf(k) - 0.5) * STEP,
  k === WORLDS.length - 1 ? -1e5 : -(firstOf(k + 1) - 0.5) * STEP];

// Sabit tohumlu rastgele süsler (her açılışta aynı yerde dursun)
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const DECOR = [];
for (let k = 0; k < WORLDS.length; k++) {
  const [bot, top] = worldSpan(k);
  const lo = Math.min(bot, 420), hi = Math.max(top, -((STAGES.length - 0.5) * STEP + END_H + 160));
  const types = k === 0 ? ['fence', 'hay', 'tuft', 'tuft'] : k === 1 ? ['palm', 'bush', 'flower', 'palm'] : k === 2 ? ['wave', 'wave', 'bubble'] : k === 3 ? ['pine', 'pine', 'drift'] : k === 4 ? ['acacia', 'acacia', 'dry', 'rock'] : ['fern', 'fern', 'bone', 'egg'];
  for (let n = 0, tries = 0; n < 200 && tries < 2500; tries++) {
    const y = hi + rnd() * (lo - hi), x = -420 + rnd() * (W + 840);                  // yanlar: geniş ekranda görünür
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
    case 'fern':
      ctx.strokeStyle = '#5E9450'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round'; ctx.beginPath();
      for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) { ctx.moveTo(x, sy); ctx.quadraticCurveTo(x + Math.sin(a) * 10 * s, sy - 18 * s, x + Math.sin(a) * 22 * s, sy - Math.cos(a) * 20 * s + Math.abs(a) * 6 * s); }
      ctx.stroke(); ctx.lineCap = 'butt'; break;
    case 'bone':
      ctx.strokeStyle = '#F3E6CF'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 10 * s, sy + 4 * s); ctx.lineTo(x + 10 * s, sy - 4 * s); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#F3E6CF'; for (const [dx, dy] of [[-12, 1], [-10, 8], [12, -1], [10, -8]]) { ctx.beginPath(); ctx.arc(x + dx * s, sy + dy * s, 4 * s, 0, 7); ctx.fill(); } break;
    case 'egg':
      ctx.fillStyle = '#FFF1D8'; ctx.beginPath(); ctx.ellipse(x, sy, 9 * s, 12 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#E79A7C';
      for (const [dx, dy, r] of [[-3, -4, 2.4], [4, 1, 2.8], [-2, 5, 2]]) { ctx.beginPath(); ctx.arc(x + dx * s, sy + dy * s, r * s, 0, 7); ctx.fill(); } break;
    case 'acacia':
      ctx.strokeStyle = '#7A4A2C'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, sy + 14 * s); ctx.lineTo(x, sy - 8 * s); ctx.moveTo(x, sy - 2 * s); ctx.lineTo(x - 10 * s, sy - 15 * s); ctx.moveTo(x, sy - 4 * s); ctx.lineTo(x + 10 * s, sy - 15 * s); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#6F8F3C'; ctx.beginPath(); ctx.ellipse(x, sy - 17 * s, 24 * s, 7 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#87A84A'; ctx.beginPath(); ctx.ellipse(x - 3 * s, sy - 21 * s, 16 * s, 6 * s, 0, 0, 7); ctx.fill(); break;
    case 'dry':                            // kuru ot
      ctx.strokeStyle = '#A9762B'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath();
      for (const a of [-0.6, -0.2, 0.2, 0.6]) { ctx.moveTo(x, sy); ctx.lineTo(x + Math.sin(a) * 14 * s, sy - Math.cos(a) * 14 * s); }
      ctx.stroke(); ctx.lineCap = 'butt'; break;
    case 'rock':
      ctx.fillStyle = '#B07A45'; ctx.beginPath(); ctx.ellipse(x, sy, 15 * s, 10 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#C9935A'; ctx.beginPath(); ctx.ellipse(x - 3 * s, sy - 3 * s, 9 * s, 5 * s, 0, 0, 7); ctx.fill(); break;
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
    const y1 = Math.min(V.b, MAP_BASE + bot + S.mapScroll), y0 = Math.max(V.t, MAP_BASE + top + S.mapScroll);
    if (y1 <= V.t || y0 >= V.b) continue;
    ctx.fillStyle = WORLDS[k].ground; ctx.fillRect(V.l, y0, V.r - V.l, y1 - y0);
  }
  // yumuşak geçişler
  for (let k = 1; k < WORLDS.length; k++) {
    const yb = MAP_BASE + worldSpan(k)[0] + S.mapScroll;
    if (yb < V.t - 40 || yb > V.b + 40) continue;
    const g = ctx.createLinearGradient(0, yb - 30, 0, yb + 30);
    g.addColorStop(0, WORLDS[k].ground); g.addColorStop(1, WORLDS[k - 1].ground);
    ctx.fillStyle = g; ctx.fillRect(V.l, yb - 30, V.r - V.l, 60);
  }
  // süsler
  for (const d of DECOR) {
    const sy = MAP_BASE + d.y + S.mapScroll;
    if (sy > V.t - 40 && sy < V.b + 40 && d.x > V.l - 40 && d.x < V.r + 40) drawDecor(d, sy);
  }

  // yol
  const tMax = STAGES.length + 0.01;
  const roadPts = [];
  for (let t = Math.max(-4, (MAP_BASE + S.mapScroll - V.b) / STEP - 0.4); t <= tMax; t += 0.1) {   // sadece ekrandaki parça
    const y = MAP_BASE - t * STEP + S.mapScroll;
    roadPts.push([pathX(t), y]);
    if (y < V.t - 40) break;
  }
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
    drawWorldSign(k, MAP_BASE + worldSpan(k)[0] + S.mapScroll, top < firstOf(k), pathX(firstOf(k) - 0.5) > W / 2 ? 105 : W - 105);

  // bölüm düğümleri
  for (let i = 0; i < STAGES.length; i++) {
    const x = pathX(i), y = nodeY(i);
    if (y < V.t - 70 || y > V.b + 70) continue;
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
  if (ey > V.t - 80 && ey < V.b + 80) {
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

  // üst bilgi: toplam yıldız (kaymaz)
  const y0 = V.hud, fadeH = y0 - V.t + 90;
  const fade = ctx.createLinearGradient(0, V.t, 0, V.t + fadeH);
  fade.addColorStop(0, 'rgba(255,255,255,0.55)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade; ctx.fillRect(V.l, V.t, V.r - V.l, fadeH);
  circleBtn(MB.x, MB.y + y0, MB.r * (drag.on && drag.node === MENU_NODE ? 1.12 : 1), '#7C8CF8', '#5E6EE0'); iconHome(MB.x, MB.y + y0, 24);
  roundRect(W / 2 - 92, 18 + y0, 184, 54, 27); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
  drawStar(W / 2 - 40, 45 + y0, 18, true);
  ctx.font = 'bold 28px system-ui,sans-serif'; ctx.fillStyle = '#3A3A5A';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${totalStars()}/${STAGES.length * 3}`, W / 2 - 14, 47 + y0);
}
// Ana menüye dönüş düğmesi: sol üstte durur, kaymaz
const MB = { x: 38, y: 45, r: 22 };
export const MENU_NODE = -2;
export function mapNodeAt(p) {
  if (Math.hypot(p.x - MB.x, p.y - MB.y - V.hud) < MB.r + 12) return MENU_NODE;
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

