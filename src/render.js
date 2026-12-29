// Çizim: tuval, hayvan görselleri, yardımcı şekiller, oyun ve sonuç ekranları

import { W, H, HOVER_Y, STICKER_TIME, LOW_MOVES, STAR_AT, starX, EMOJI_FONT, FENCE_R } from './config.js';
import { CHAINS, STAGES, WORLDS, pegAt, POWERS } from './data.js';
import { S, useWorld } from './state.js';
import { V, measureView } from './view.js';
import { PULL_R } from './powers.js';
import { renderAlbum, renderWorlds } from './album.js';
import { pageDone } from './stickers.js';
import { drawBoosts, drawTool, hidesStrip } from './boost.js';
import { ART, PAD, drawArt, drawIcon } from './art.js';
import { sceneImage } from './scenery.js';
import { buttons, clampX } from './game.js';
import { renderMap } from './map.js';
import { renderMenu } from './menu.js';
import { renderIntro, introFading } from './intro.js';

export const cv = document.getElementById('c');
export const ctx = cv.getContext('2d');
// Manzara ayrı bir alt katmanda durur ve sadece değişince çizilir (her karede tam ekran kopya çok pahalı)
const bgCv = document.createElement('canvas'), bgCtx = bgCv.getContext('2d');
cv.before(bgCv);
let bgWorld = -1;
let px = 1;                                       // bir oyun biriminin ekrandaki piksel karşılığı
let column = false;                               // yavaş cihaz: hareketli katman sadece orta sütun, yanlar sabit manzara
let maxPixels = 3.2e6;                            // tuvalin en çok piksel sayısı; yavaş cihazda kısılır
function resize() {
  const { clientWidth: iw, clientHeight: ih } = document.documentElement;   // innerWidth telefon dönünce eski tuvalin genişliğinde kalabiliyor
  measureView(iw, ih, column);
  const scale = V.scale, area = iw * ih;
  const DPR = Math.min(window.devicePixelRatio || 1, 3 / scale, Math.sqrt(maxPixels / area) || 1);   // 4K ekranda da akıcı
  if (px !== scale * DPR) { px = scale * DPR; SPRITES.clear(); spritePx = 0; }
  for (const c of [bgCv, cv]) {
    const l = c === cv ? V.fl : V.l, w = (W - 2 * l) * scale;
    c.style.cssText = `position:absolute;left:${(l - V.l) * scale}px;top:0;transform:none;width:${w}px;height:${ih}px`;
    c.width = Math.round(w * DPR); c.height = Math.round(ih * DPR);
  }
  bgWorld = -1;
  ctx.setTransform(px, 0, 0, px, -V.fl * px, -V.t * px);
}

// size: resmin piksel kenarı. Ekrandaki boyuna yakın üretilir; her karede dev resim küçültmek oyunu kasar.
const makeSprite = (lv, mood, size, gold) => {
  const s = size, SPR_K = s / (lv.r * 2 * PAD);
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  if (ART[lv.e]) {                               // kendi çizimimiz
    g.translate(s / 2, s / 2); g.scale(lv.r * SPR_K, lv.r * SPR_K);
    if (gold) for (const [w, c] of [[0.3, '#C98A12'], [0.2, '#FFD34D']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.stroke(); }   // sayfası tamam: altın çerçeve
    drawArt(g, lv.e, mood === 'shadow' ? 'open' : mood);
    if (mood === 'shadow') { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#A9A6B8'; g.fillRect(-2, -2, 4, 4); }   // albümde henüz yapılmamış
    return c;
  }
  const R = lv.r * SPR_K, lw = 3 * SPR_K;        // çizimi henüz olmayanlar: emoji
  g.translate(s / 2 - R, s / 2 - R);
  g.beginPath(); g.arc(R, R, R - lw / 2, 0, Math.PI * 2);
  g.fillStyle = lv.c; g.fill();
  g.lineWidth = lw; g.strokeStyle = 'rgba(0,0,0,0.18)'; g.stroke();
  g.beginPath(); g.arc(R * 0.68, R * 0.62, R * 0.22, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill();
  g.font = `${Math.round(R * 1.15)}px ${EMOJI_FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(lv.e, R, R * 1.06);
  return c;
};
// Görseller ilk gerektiğinde, çizilecekleri boyda üretilir ve saklanır (boylar %19'luk basamaklarla yuvarlanır)
const SPRITES = new Map();
let spritePx = 0;                                 // saklanan toplam piksel
function sprite(L, r, mood = 'open') {
  const gold = mood !== 'shadow' && pageDone(S.curW);
  const step = Math.ceil(Math.log2(Math.max(8, r * 2 * PAD * px)) * 4), key = `${S.curW}/${L}/${mood}/${step}/${gold}`;
  let c = SPRITES.get(key);
  if (!c) {
    if (spritePx > 2e7) { SPRITES.clear(); spritePx = 0; }   // en çok ~80 MB
    c = makeSprite(CHAINS[S.curW][L], mood, Math.ceil(2 ** (step / 4)), gold);
    spritePx += c.width * c.height; SPRITES.set(key, c);
  }
  return c;
}
addEventListener('resize', resize);
resize();

// Yavaş cihazda çözünürlüğü kademe kademe kısar (en çok iki kez). Kısmak hızlandırmadıysa (ör. ekran zaten 30 Hz) geri alır.
const tune = { n: 0, sum: 0, warm: 40, cuts: 0, before: 0, done: false };
export function tuneQuality(dt) {
  if (tune.done || dt > 0.15) return;               // uzun ara: sekme uyumuştur, sayma
  if (tune.warm > 0) { tune.warm--; return; }
  tune.sum += dt;
  if (++tune.n < 60) return;
  const avg = tune.sum / tune.n; tune.n = tune.sum = 0;
  if (tune.before && avg > tune.before * 0.88) { maxPixels = tune.old; tune.done = true; resize(); return; }   // sütun kalır, çözünürlük geri gelir
  tune.before = 0;
  if (avg < 0.0205) return;
  if (!column && V.l < -30) { column = true; tune.warm = 20; resize(); return; }   // geniş pencere: önce yanları sabitle
  if (cv.width * cv.height < 7e5) return;
  if (tune.cuts++ >= 2) { tune.done = true; return; }
  tune.before = avg; tune.old = maxPixels; tune.warm = 20;
  maxPixels = Math.min(maxPixels, (V.r - V.l) * (V.b - V.t) * px * px) * 0.5; resize();
}
// ara sıra göz kırpma; ph: her hayvan farklı anda kırpsın
const blinkMood = (ph) => ((S.time + ph) % 3.4 < 0.14 ? 'blink' : 'open');
// sq: ezilme (+ yassı, - uzun); alt kenar yerinde kalır
export function drawAnimalRot(L, x, y, r, ang, sq = 0, mood = 'open') {
  ctx.save(); ctx.translate(x, y + r * sq); ctx.scale(1 + sq, 1 - sq); ctx.rotate(ang);
  const q = r * PAD;
  ctx.drawImage(sprite(L, r, mood), -q, -q, q * 2, q * 2);
  ctx.restore();
}
export function drawAnimal(L, x, y, r, alpha = 1, mood = 'open') {
  if (alpha !== 1) ctx.globalAlpha = alpha;
  const q = r * PAD;
  ctx.drawImage(sprite(L, r, mood), x - q, y - q, q * 2, q * 2);
  if (alpha !== 1) ctx.globalAlpha = 1;
}

export function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function starPath(x, y, R) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? R * 0.45 : R, a = -Math.PI / 2 + i * Math.PI / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
export function drawStar(x, y, R, filled) {
  starPath(x, y, R);
  ctx.fillStyle = filled ? '#FFD23F' : 'rgba(0,0,0,0.12)'; ctx.fill();
  ctx.lineJoin = 'round'; ctx.lineWidth = R * 0.14;
  ctx.strokeStyle = filled ? '#F2A900' : 'rgba(0,0,0,0.08)'; ctx.stroke();
}
export function countBadge(x, y, n, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#FF6B6B'; ctx.fill();
  ctx.fillStyle = '#FFF'; ctx.font = `bold ${Math.round(r)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('×' + n, x, y + 1);
}
export function circleBtn(x, y, r, fill, edge) {
  ctx.beginPath(); ctx.arc(x, y + r * 0.13, r * 1.04, 0, 7); ctx.fillStyle = edge; ctx.fill();   // alt kenar: kabarık düğme
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = r * 0.07; ctx.strokeStyle = edge; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y - r * 0.52, r * 0.62, r * 0.28, 0, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
}
function iconPlay(x, y, s) {
  ctx.fillStyle = '#FFF'; ctx.beginPath();
  ctx.moveTo(x - s * 0.35, y - s * 0.5); ctx.lineTo(x + s * 0.55, y); ctx.lineTo(x - s * 0.35, y + s * 0.5);
  ctx.closePath(); ctx.fill();
}
function iconRetry(x, y, s) {
  ctx.strokeStyle = '#FFF'; ctx.lineWidth = s * 0.18; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, s * 0.45, -Math.PI * 0.3, Math.PI * 1.35); ctx.stroke();
  const a = -Math.PI * 0.3, ax = x + Math.cos(a) * s * 0.45, ay = y + Math.sin(a) * s * 0.45;
  ctx.fillStyle = '#FFF'; ctx.beginPath();
  ctx.moveTo(ax + s * 0.25, ay - s * 0.05); ctx.lineTo(ax - s * 0.12, ay - s * 0.28); ctx.lineTo(ax - s * 0.05, ay + s * 0.2);
  ctx.closePath(); ctx.fill(); ctx.lineCap = 'butt';
}
export function iconHome(x, y, s) {
  ctx.fillStyle = '#FFF'; ctx.beginPath();
  ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x + s * 0.5, y - s * 0.02); ctx.lineTo(x + s * 0.34, y - s * 0.02);
  ctx.lineTo(x + s * 0.34, y + s * 0.45); ctx.lineTo(x - s * 0.34, y + s * 0.45); ctx.lineTo(x - s * 0.34, y - s * 0.02);
  ctx.lineTo(x - s * 0.5, y - s * 0.02); ctx.closePath(); ctx.fill();
}
export function iconEndless(x, y, s, color = '#FFF') {   // yatık sekiz
  ctx.strokeStyle = color; ctx.lineWidth = s * 0.17; ctx.beginPath();
  for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, d = 1 + Math.sin(a) ** 2; ctx.lineTo(x + s * 0.68 * Math.cos(a) / d, y + s * 0.8 * Math.sin(a) * Math.cos(a) / d); }
  ctx.closePath(); ctx.stroke();
}
export function iconLock(x, y, s) {
  ctx.strokeStyle = '#8A8FA8'; ctx.lineWidth = s * 0.14;
  ctx.beginPath(); ctx.arc(x, y - s * 0.1, s * 0.26, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#8A8FA8'; roundRect(x - s * 0.38, y - s * 0.1, s * 0.76, s * 0.55, s * 0.1); ctx.fill();
}
export function background(wi = 0) {
  const wd = WORLDS[wi];
  if (bgWorld !== wi) { bgWorld = wi; bgCtx.drawImage(sceneImage(wi, px), 0, 0); }
  const vw = V.r - V.l, vh = V.b - V.t, dense = Math.min(3, vw * vh / (W * H));   // geniş ekranda daha çok kar/baloncuk
  if (wd.bubbles) {                                    // su altı: yükselen baloncuklar
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    for (let i = 0; i < 12 * dense; i++) {
      const y = V.b - ((S.time * (18 + i % 4 * 7) + i * 97) % (vh + 40)), x = V.l + (i * 83 + 25) % vw + Math.sin(S.time + i) * 8;
      ctx.beginPath(); ctx.arc(x, y, 4 + i % 3 * 3, 0, 7); ctx.stroke();
    }
    return;
  }
  if (wd.snow) {                                       // ağır ağır yağan kar
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 26 * dense; i++) {
      const y = V.t + (S.time * (16 + i % 5 * 6) + i * 53) % (vh + 10), x = V.l + (i * 67 + 13) % vw + Math.sin(S.time * 0.7 + i) * 12;
      ctx.beginPath(); ctx.arc(x, y, 1.4 + i % 3 * 0.8, 0, 7); ctx.fill();
    }
    return;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [cx, cy, s] of [[70, 70, 1], [320, 95, 0.8], [200, 50, 0.6]]) {
    const x = V.l + (cx - V.l + S.time * 6 * s) % (vw + 80) - 40, y = cy + V.hud;
    ctx.beginPath();
    ctx.arc(x, y, 16 * s, 0, 7); ctx.arc(x + 18 * s, y - 8 * s, 20 * s, 0, 7); ctx.arc(x + 38 * s, y, 15 * s, 0, 7);
    ctx.fill();
  }
}

function drawPegTrack(peg) {
  // hareketli engelin yolu noktalı çizgiyle görünür: çocuk nereye gideceğini önceden görsün
  if (!peg.move) return;
  ctx.setLineDash([3, 9]); ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  if (peg.move.type === 'slide') { ctx.moveTo(peg.x - peg.move.ax, peg.y); ctx.lineTo(peg.x + peg.move.ax, peg.y); }
  else if (peg.move.type === 'bob') { ctx.moveTo(peg.x, peg.y - peg.move.ay); ctx.lineTo(peg.x, peg.y + peg.move.ay); }
  else ctx.arc(peg.x, peg.y, peg.move.rad, 0, 7);
  ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
  if (peg.move.type === 'orbit') { ctx.beginPath(); ctx.arc(peg.x, peg.y, 4, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill(); }
}
// Fosil kaya: içindeki hayvan soluk bir iz gibi görünür, darbe alınca çatlar
function drawRock(k) {
  if (k.hp <= 0) return;
  const q = k.t < 0.3 ? Math.sin(k.t * 60) * 3 * (1 - k.t / 0.3) : 0;
  ctx.save(); ctx.translate(k.x + q, k.y); ctx.scale(k.r, k.r);
  const path = () => { ctx.beginPath(); [[-0.5, -0.92], [0.3, -1], [0.92, -0.5], [1.02, 0.25], [0.6, 0.92], [-0.3, 1.0], [-0.95, 0.6], [-1, -0.25]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  path(); ctx.fillStyle = '#B9A48C'; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = 0.11; ctx.strokeStyle = '#6E5B49'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-0.5, -0.86); ctx.lineTo(0.28, -0.93); ctx.lineTo(0.8, -0.48); ctx.lineTo(-0.2, -0.5); ctx.lineTo(-0.9, -0.2); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
  ctx.restore();
  drawAnimal(k.L0, k.x + q, k.y + 1, k.r * 0.6, 0.6, 'blink');
  if (k.hp > 1) return;
  ctx.save(); ctx.translate(k.x + q, k.y); ctx.scale(k.r, k.r); ctx.strokeStyle = '#4A3B2E'; ctx.lineWidth = 0.09; ctx.lineCap = 'round'; ctx.beginPath();
  for (const l of [[[0.1, -0.95], [-0.08, -0.5], [0.2, -0.15], [0, 0.3]], [[0.2, -0.15], [0.62, 0.05], [0.95, 0.3]], [[-0.08, -0.5], [-0.55, -0.3], [-0.9, 0.1]]]) l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke(); ctx.restore();
}
// Safari davulu (üstten): vurulunca derisi zıplar, halka yayılır
function drawDrum(p, t) {
  const k = t >= 0 && t < 0.35 ? 1 - t / 0.35 : 0, r = p.r * (1 + 0.16 * k * Math.sin(t * 40));
  if (k) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 26 * (1 - k), 0, 7); ctx.strokeStyle = `rgba(255,244,214,${k})`; ctx.lineWidth = 5; ctx.stroke(); }
  ctx.beginPath(); ctx.arc(p.x, p.y + 3, r, 0, 7); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fill();
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = '#C8452F'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#7E2416'; ctx.stroke();
  ctx.fillStyle = '#FFD25A';
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r * 0.85, p.y + Math.sin(a) * r * 0.85, r * 0.085, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.7, 0, 7); ctx.fillStyle = '#FFEFD2'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#B98A55'; ctx.stroke();
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.28, 0, 7); ctx.fillStyle = '#E9A25A'; ctx.fill();
}
function drawPeg(peg) {
  const p = pegAt(peg, S.pegT), moving = !!peg.move;
  if (peg.drum) { drawDrum(p, S.pegT - (peg.hitT ?? -9)); return; }
  ctx.beginPath(); ctx.arc(p.x, p.y + 2, p.r, 0, 7); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fill();
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fillStyle = moving ? '#E07A5F' : '#B57D4B'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = moving ? '#B0533A' : '#7E5230'; ctx.stroke();
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.55, 0, 7); ctx.strokeStyle = moving ? '#F4B09C' : '#D8A673'; ctx.lineWidth = 2; ctx.stroke();
}
// Kabı bölen çit: dünyanın çerçeve renginde, tepesi yuvarlak direk
function drawFence(f) {
  const rim = WORLDS[S.curW].rim;
  ctx.lineCap = 'round';
  for (const [w, c] of [[FENCE_R * 2, rim[1]], [FENCE_R * 2 - 5, rim[0]], [2, 'rgba(255,255,255,0.6)']]) {
    ctx.lineWidth = w; ctx.strokeStyle = c;
    ctx.beginPath(); ctx.moveTo(f.x, f.top); ctx.lineTo(f.x, S.BOX.b - 2); ctx.stroke();
  }
  ctx.lineCap = 'butt';
}
// Hayvan güçleri: kimin ne yaptığı görünsün
const POWER_COLOR = { hop: '255,190,60', fetch: '255,140,60', grow: '90,200,110', pull: '110,150,255', dig: '190,130,70', bring: '244,110,150' };
function drawPowers() {
  for (const p of S.powers) {
    const rgb = POWER_COLOR[p.type], { x, y, r } = p.b, k = Math.min(1, p.t / 0.75), fade = 1 - k;
    if (S.state === 'play') {
      ctx.lineWidth = 6; ctx.strokeStyle = `rgba(${rgb},${0.9 * fade})`;
      if (p.type === 'hop') for (const d of [1, 0.6]) {         // yere vuran dalga
        ctx.beginPath(); ctx.ellipse(x, y + r * 0.8, r + 170 * k * d, (r + 170 * k * d) * 0.28, 0, 0, 7); ctx.stroke();
      }
      else if (p.type === 'pull') for (let i = 0; i < 3; i++) {  // içeri doğru daralan halkalar
        const q = (p.t * 1.3 + i / 3) % 1;
        ctx.strokeStyle = `rgba(${rgb},${0.75 * q * Math.min(1, (1.3 - p.t) * 3)})`;
        ctx.beginPath(); ctx.arc(x, y, r + PULL_R * (1 - q), 0, 7); ctx.stroke();
      }
      else { ctx.beginPath(); ctx.arc(x, y, r + 26 * k, 0, 7); ctx.stroke(); }
      if (p.type === 'grow' && p.to) {                           // yengeçten büyüyen hayvana
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(p.to.x, p.to.y); ctx.stroke();
        ctx.beginPath(); ctx.arc(p.to.x, p.to.y, p.to.r + 20 * k, 0, 7); ctx.stroke();
      }
    }
    if (p.fly) drawAnimal(p.b.L, p.fly.x, p.fly.y, p.fly.r, 0.85, 'happy');   // ele uçan pterodaktil
    if (p.item) {                                                // maymunun taşıdığı hayvan
      ctx.setLineDash([4, 10]); ctx.lineWidth = 5; ctx.strokeStyle = `rgba(${rgb},0.9)`;
      ctx.beginPath(); ctx.moveTo(p.from.x, p.from.y); ctx.lineTo(p.item.x, p.item.y); ctx.stroke(); ctx.setLineDash([]);
      drawAnimal(p.item.L, p.item.x, p.item.y, p.item.r, 1, 'happy');
    }
  }
}
// Bekleyen oyuncuya ipucu: eşi olan hayvan parlar, el onu gösterir
function drawHint(b) {
  const p = Math.abs(Math.sin(S.time * 4));
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4 + p * 5, 0, 7);
  ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,210,63,${0.6 + 0.4 * p})`; ctx.stroke();
  drawIcon(ctx, 'hand', b.x, b.y - b.r - 34 - p * 10, 24, Math.PI);
}
function drawFloats() {
  for (const f of S.floats) {
    if (f.points) {                                   // sonsuz mod: kazanılan puan (yeşil: tam isabet, iki kat)
      ctx.globalAlpha = Math.min(1, (1 - f.t) / 0.35);
      ctx.font = `900 ${Math.min(34, 17 + Math.sqrt(f.points) * 0.6)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = f.perfect ? '#1F7A3A' : '#3A3A5A'; ctx.strokeText('+' + f.points, f.x, f.y);
      ctx.fillStyle = '#FFFFFF'; ctx.fillText('+' + f.points, f.x, f.y);
      continue;
    }
    if (f.perfect) {                                  // tam isabet: +1 atış hakkı
      ctx.globalAlpha = Math.min(1, (1 - f.t) / 0.35);
      roundRect(f.x - 34, f.y - 17, 68, 34, 17); ctx.fillStyle = '#35B957'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
      ctx.font = '900 28px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 22px system-ui,sans-serif'; ctx.fillText('+1', f.x - 11, f.y + 1);
      drawIcon(ctx, 'moves', f.x + 17, f.y, 11);
      continue;
    }
    const pop = Math.min(1, f.t / 0.15), size = Math.min(64, 30 + f.n * 6) * (0.5 + 0.5 * pop);
    ctx.globalAlpha = Math.min(1, (1 - f.t) / 0.35);
    ctx.font = `900 ${Math.round(size)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = '#FFFFFF'; ctx.strokeText('×' + f.n, f.x, f.y);
    ctx.fillStyle = ['#FF9F1C', '#FF6B6B', '#C77DFF'][Math.min(2, f.n - 2)]; ctx.fillText('×' + f.n, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
// Albüme yeni hayvan: çıkartma doğduğu yerde belirir, sonra alttaki şeritte kendi yerine uçar
function drawSticker() {
  const q = S.stickers[0]; if (!q || !q.t) return;
  const k = q.t / STICKER_TIME, fly = Math.max(0, (k - 0.6) / 0.4), e = fly * fly, st = (W - 20) / S.LEVELS.length;
  const x0 = Math.max(70, Math.min(W - 70, q.x)), y0 = Math.max(200, q.y - 58), x = x0 + (10 + st * (q.L + 0.5) - x0) * e, y = y0 + (630 + V.foot - y0) * e;
  const pop = Math.min(1, q.t / 0.18), s = (pop + Math.sin(pop * Math.PI) * 0.25) * (1 - 0.65 * e);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.08 + fly * 0.5); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(0, 0, 35, 0, 7); ctx.fillStyle = q.done ? '#FFC93C' : '#FFFFFF'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(60,50,80,0.25)'; ctx.stroke();
  drawAnimal(q.L, 0, 0, 23, 1, 'happy');
  if (!fly) {
    const t = S.lang === 'tr' ? 'Yeni!' : 'New!';
    ctx.font = '900 18px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    roundRect(-31, 25, 62, 26, 13); ctx.fillStyle = '#FF5A5A'; ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.fillText(t, 0, 39);
  }
  ctx.restore();
}
// Balon: içinde kurtarılacak hayvan
export function drawBubble(x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = 'rgba(190,232,255,0.12)'; ctx.fill();   // çok hafif: hayvanın rengi bozulmasın
  ctx.lineWidth = Math.max(2, r * 0.1); ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.04); ctx.strokeStyle = '#5BB6EE'; ctx.beginPath(); ctx.arc(x, y, r * 1.05, 0, 7); ctx.stroke();
  ctx.lineCap = 'round'; ctx.lineWidth = r * 0.13; ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(x, y, r * 0.76, Math.PI * 1.08, Math.PI * 1.36); ctx.stroke(); ctx.lineCap = 'butt';
}
function drawCage(c) {
  const p = pegAt(c, S.pegT), mine = S.state === 'play' && c.L === S.cur;   // eldekiyle eşse nabız gibi atar
  drawAnimal(c.L, p.x, p.y, (c.r - 6) * 0.86, 1, blinkMood(c.x * 0.013 + c.y * 0.007));
  drawBubble(p.x, p.y, c.r * (mine ? 1 + 0.06 * Math.abs(Math.sin(S.time * 5)) : 1));
}
// Süre çubuğu ve üstündeki yıldızlar
function drawMovesBar() {
  // atış hakkı çubuğu: her bölme bir atış
  const ratio = Math.max(0, S.movesLeft / S.stageMoves);
  const low = S.movesLeft <= LOW_MOVES && S.started && S.state === 'play';
  roundRect(14, 10, W - 28, 18, 9); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
  if (ratio > 0) {
    roundRect(17, 13, Math.max(12, (W - 34) * ratio), 12, 6);
    ctx.fillStyle = ratio > STAR_AT[0] ? '#4CD964' : ratio > STAR_AT[1] ? '#FFC93C' : `rgba(255,70,70,${low ? 0.6 + 0.4 * Math.sin(S.time * 12) : 1})`;
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 1; i < S.stageMoves; i++) if (i / S.stageMoves < ratio) ctx.fillRect(starX(i / S.stageMoves) - 1, 13, 2, 12);
  if (S.costFx) {                                     // atışın yediği parça: kırmızı söner
    const x0 = starX(ratio), x1 = starX(Math.min(1, S.costFx.from / S.stageMoves));
    ctx.globalAlpha = 1 - S.costFx.t / 0.5; ctx.fillStyle = S.costFx.gain ? '#FFFFFF' : '#FF4646';   // geri kazanılan hak beyaz parlar
    ctx.fillRect(Math.min(x0, x1), 11, Math.max(3, Math.abs(x1 - x0)), 16); ctx.globalAlpha = 1;
  }
  // çubuk üstündeki yıldızlar: en soldaki hiç kaybolmaz, diğerleri çubuk geçince düşer
  drawStar(26, 19, 12, true);
  STAR_AT.forEach((thr, k) => {
    const x = starX(thr);
    if (S.starLost[k]) { drawStar(x, 19, 11, false); return; }
    const left = (ratio - thr) * S.stageMoves;          // bu yıldızın kaybolmasına kalan atış
    const warn = S.started && S.state === 'play' && left >= 0 && left < 1;
    const sz = warn ? 13 * (1 + 0.22 * Math.abs(Math.sin(S.time * 9))) : 12;
    if (warn) {                                       // uyarı: parlayan hale
      ctx.beginPath(); ctx.arc(x, 19, sz + 6, 0, 7);
      ctx.fillStyle = `rgba(255,210,63,${0.25 + 0.25 * Math.sin(S.time * 9)})`; ctx.fill();
    }
    drawStar(x, 19, sz, true);
  });
  for (const f of S.starFx) {                           // düşen yıldızlar
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.t / 1.2);
    ctx.translate(f.x, f.y); ctx.rotate(f.rot); drawStar(0, 0, 12, true); ctx.restore();
  }
}
// Üstteki hedef kutucukları
function drawGoalPanel() {
  // hedef paneli: yapılacak hayvanlar, yapılanlara tik
  const units = [];                         // her hedef birimi ayrı bir kutucuk
  S.stage.goals.forEach((g, gi) => { for (let k = 0; k < g.n; k++) units.push({ L: g.L, done: k < S.prog[gi] }); });
  for (const c of S.cages) units.push({ L: c.L, done: c.done, cage: true });
  const slot = units.length > 3 ? 44 : 50, pw = 20 + units.length * slot;
  roundRect(62, 33, pw, 46, 23); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
  for (let k = 0; k < units.length; k++) {
    const x = 62 + 10 + slot / 2 + k * slot, done = units[k].done;
    drawAnimal(units[k].L, x, 56, units[k].cage && !done ? 14 : 16);
    if (units[k].cage && !done) drawBubble(x, 56, 18);
    if (done) {
      ctx.beginPath(); ctx.arc(x + 14, 66, 9, 0, 7); ctx.fillStyle = '#4CD964'; ctx.fill();
      ctx.strokeStyle = '#FFF'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(x + 9, 66); ctx.lineTo(x + 13, 70); ctx.lineTo(x + 19, 62); ctx.stroke();
    }
  }
}
// Bölüm başındaki hedef penceresi
function drawIntro() {
  // bölüm başı: hedefi büyük göster
  const hold = 1.2 + (S.stage.items.length - 1) * 0.7;   // karışık hedefte biraz daha uzun göster
  if (S.state === 'play' && S.introT < hold + 0.4) {
    const a = S.introT < hold ? 1 : 1 - (S.introT - hold) / 0.4;
    const m = S.stage.items.length, cw = m > 3 ? 84 : m > 2 ? 100 : 120, pw2 = (m > 3 ? 36 : 60) + m * cw;
    ctx.globalAlpha = a;
    roundRect(W / 2 - pw2 / 2, 260, pw2, 150, 30); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    S.stage.items.forEach((g, k) => {
      const s = Math.min(1, Math.max(0, (S.introT - k * 0.7) / 0.25));   // sesle birlikte sırayla belirir
      const cx = W / 2 + (k - (m - 1) / 2) * cw - (g.n > 1 ? 16 : 0);
      const R = m > 3 ? 27 : m > 2 ? 32 : m > 1 ? 38 : 50;
      if (s > 0) drawAnimal(g.L, cx, 335, (g.cage ? R * 0.78 : R) * s);
      if (s > 0 && g.cage) {                  // nasıl yapılır: aynısı üstüne düşer, balon parlar
        drawBubble(cx, 335, R * s);
        const q = (S.introT * 1.1) % 1;
        drawAnimal(g.L, cx, 282 + 24 * q * q, R * 0.42, q > 0.85 ? (1 - q) / 0.15 : 1);
      }
      if (g.n > 1 && s >= 1) {
        ctx.fillStyle = '#FF6B6B'; ctx.font = 'bold 30px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('×' + g.n, cx + (m > 2 ? 44 : m > 1 ? 52 : 66), 337);
      }
    });
    if (m > 1) {                              // aradaki artı işareti
      ctx.fillStyle = '#8A8FA8'; ctx.font = 'bold 30px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let k = 1; k < m; k++) ctx.fillText('+', W / 2 + (k - m / 2) * cw + 8, 337);
    }
    if (S.help > 0) {                         // tekrar deneyene hediye hak: (her kayıpta bir tane)
      const w = 70 + S.help * 26;
      roundRect(W / 2 - w / 2, 420, w, 46, 23); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
      drawIcon(ctx, 'moves', W / 2 - w / 2 + 30, 443, 15);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 30px system-ui,sans-serif'; ctx.fillStyle = '#4CD964';
      for (let k = 0; k < S.help; k++) ctx.fillText('+', W / 2 - w / 2 + 64 + k * 26, 442);
    }
    ctx.globalAlpha = 1;
  }
}
// Sonsuz mod: üstte puan ve rekor
function drawScorePanel() {
  roundRect(62, 27, W - 62 - 76, 54, 27); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
  const cx = 62 + (W - 138) / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3A3A5A';
  ctx.font = 'bold 27px system-ui,sans-serif'; ctx.fillText(S.score, cx, 46);
  ctx.font = 'bold 14px system-ui,sans-serif'; ctx.fillStyle = S.record ? '#D98A00' : '#7A7F98';
  const t = String(S.save.best), w = ctx.measureText(t).width;
  drawIcon(ctx, 'crown', cx - w / 2 - 4, 68, 8); ctx.textAlign = 'left'; ctx.fillText(t, cx - w / 2 + 9, 69);
}
function drawEndlessIntro() {
  if (S.state !== 'play' || S.introT > 1.6) return;
  ctx.globalAlpha = Math.min(1, (1.6 - S.introT) / 0.4);
  roundRect(W / 2 - 75, 270, 150, 120, 30); ctx.fillStyle = '#FFFFFF'; ctx.fill();
  iconEndless(W / 2, 330, 64 * Math.min(1, S.introT / 0.25), '#8E55DB');
  ctx.globalAlpha = 1;
}
function renderPlay() {
  background(S.curW);

  // kap
  roundRect(S.BOX.l - 6, S.BOX.t - 10, S.BOX.r - S.BOX.l + 12, S.BOX.b - S.BOX.t + 16, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.58)'; ctx.fill();
  const rim = WORLDS[S.curW].rim;         // dünya renginde çerçeve
  ctx.lineWidth = 13; ctx.strokeStyle = rim[1]; ctx.stroke();
  ctx.lineWidth = 9; ctx.strokeStyle = rim[0]; ctx.stroke();
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke();

  // tehlike çizgisi
  ctx.setLineDash([10, 8]); ctx.lineWidth = 3;
  ctx.strokeStyle = S.dangerT > 0 ? `rgba(255,70,70,${0.5 + 0.5 * Math.sin(S.time * 14)})` : 'rgba(255,120,120,0.55)';
  ctx.beginPath(); ctx.moveTo(S.BOX.l, S.BOX.t); ctx.lineTo(S.BOX.r, S.BOX.t); ctx.stroke();
  ctx.setLineDash([]);

  // nişan çizgisi + bekleyen hayvan
  if (S.state === 'play' && S.movesLeft > 0) {
    const x = clampX(S.aimX, S.cur);
    ctx.setLineDash([4, 10]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.moveTo(x, HOVER_Y + S.LEVELS[S.cur].r); ctx.lineTo(x, S.BOX.b); ctx.stroke();
    ctx.setLineDash([]);
    drawAnimal(S.cur, x, HOVER_Y + Math.sin(S.time * 4) * 3, S.LEVELS[S.cur].r, S.cooldown > 0 ? 0.45 : 1, blinkMood(0.8));
  }

  if (S.stage.pegs) { S.stage.pegs.forEach(drawPegTrack); S.stage.pegs.forEach(drawPeg); }
  S.rocks.forEach(drawRock);
  if (S.stage.fences) S.stage.fences.forEach(drawFence);
  const cages = S.cages.filter((c) => !c.done);
  cages.forEach(drawPegTrack); cages.forEach(drawCage);
  for (const b of S.bodies) drawAnimalRot(b.L, b.x, b.y, b.r, b.a, b.sq, b.grow !== undefined && b.age < 1.4 ? 'happy' : blinkMood(b.ph));
  for (const q of S.rings) {                          // birleşme halkası
    const k = q.t / 0.35;
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 + k * 0.7), 0, 7);
    ctx.lineWidth = 7 * (1 - k); ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - k)})`; ctx.stroke();
  }
  drawPowers();
  if (S.state === 'play' && S.hint) drawHint(S.hint);

  ctx.save(); ctx.translate(0, V.hud);                 // üst panel ekranın tepesine yaslanır
  if (!S.stage.endless) drawMovesBar();

  // ev butonu
  circleBtn(30, 54, 22, '#7C8CF8', '#5E6EE0'); iconHome(30, 54, 24);

  if (S.stage.endless) drawScorePanel(); else drawGoalPanel();

  // sıradaki (sağ üst), macerada solunda kalan atış hakkı
  const mv = !S.stage.endless, low = mv && S.started && S.movesLeft <= LOW_MOVES;
  roundRect(W - (mv ? 116 : 66), 33, mv ? 102 : 52, 46, 23); ctx.fillStyle = low ? '#FFE3E3' : 'rgba(255,255,255,0.9)'; ctx.fill();
  if (mv) {
    ctx.save(); ctx.translate(W - 88, 57); const p = low ? 1 + Math.abs(Math.sin(S.time * 5)) * 0.15 : 1; ctx.scale(p, p);
    ctx.font = '900 30px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = low ? '#F04848' : '#3A3A5A'; ctx.fillText(S.movesLeft, 0, 1); ctx.restore();
  }
  if (S.movesLeft > 1) drawAnimal(S.next, W - 40, 56, 18);   // son atıştan sonrası gelmez
  ctx.restore();

  // dönüşüm şeridi (alt)
  const cnt = S.LEVELS.length, st = (W - 20) / cnt;
  drawBoosts();
  if (!hidesStrip()) for (let i = 0; i < cnt; i++) {
    const x = 10 + st * i + st / 2, y = 630 + V.foot;
    drawAnimal(i, x, y, st / 2 - 2, i <= S.save.seen[S.curW] ? 1 : 0.22);
    if (i === POWERS[S.curW].L) drawStar(x + st / 2 - 6, y - st / 2 + 4, 8, true);   // güçlü hayvan
    if (S.stage.goals.some((g) => g.L === i)) { ctx.beginPath(); ctx.arc(x, y, st / 2, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = '#FF6B6B'; ctx.stroke(); }
  }

  if (S.stage.endless) drawEndlessIntro(); else drawIntro();

  // el ipucu (ilk bölümde, ilk bırakıştan önce)
  if (S.state === 'play' && S.dropCount === 0 && S.introT > 1.2 && S.stageIdx === 0) {
    const hx = W / 2 + Math.sin(S.time * 2) * 90;
    if (!S.pressing) S.aimX = hx;
    drawIcon(ctx, 'hand', hx, 350 + Math.abs(Math.sin(S.time * 4)) * 10, 28);
  }
}

function renderOverlay() {
  const a = Math.min(1, S.overT / 0.4);
  ctx.fillStyle = `rgba(40,40,80,${0.45 * a})`; ctx.fillRect(V.l, V.t, V.r - V.l, V.b - V.t);
  if (S.state === 'win') {                             // arkada dönen ışık huzmeleri
    ctx.save(); ctx.translate(W / 2, 295); ctx.rotate(S.time * 0.35); ctx.fillStyle = `rgba(255,226,120,${0.3 * a})`;
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-48, -420); ctx.lineTo(48, -420); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(W / 2, 300); const s = 0.6 + 0.4 * a; ctx.scale(s, s);
  roundRect(-150, -120, 300, 230, 34); ctx.fillStyle = '#FFFBF0'; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = S.state === 'win' ? '#FFC93C' : '#B9C2F5'; ctx.stroke();
  ctx.restore();
  if (a < 1) return;

  if (S.state === 'win') {
    const m = S.stage.items.length;
    S.stage.items.forEach((g, k) => drawAnimal(g.L, W / 2 + (k - (m - 1) / 2) * (m > 3 ? 64 : m > 2 ? 78 : 90),
      244 - Math.abs(Math.sin(S.time * 5 + k * 0.9)) * 12, m > 3 ? 24 : m > 2 ? 29 : m > 1 ? 34 : 42, 1, 'happy'));   // sevinçle zıplarlar
    for (let i = 0; i < 3; i++) {
      const at = 0.5 + i * 0.35, got = i < S.wonStars && S.overT >= at;
      const pop = got ? Math.min(1, (S.overT - at) / 0.2) : 1;
      const sz = 26 * (got ? 0.6 + 0.4 * pop + (pop < 1 ? 0.3 : 0) : 1);
      drawStar(W / 2 - 70 + i * 70, 330 - (i === 1 ? 10 : 0), sz, got);
    }
    if (S.overT > 0.9) {                                // kazanılan altın
      ctx.font = '900 24px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#6B4A12';
      const t = '+' + S.wonCoins, w = ctx.measureText(t).width; drawIcon(ctx, 'coin', W / 2 - w / 2 - 8, 381, 13); ctx.fillText(t, W / 2 - w / 2 + 12, 383);
    }
  } else if (S.stage.endless) {                        // sonsuz mod sonucu: puan büyük, altında rekor
    drawIcon(ctx, S.record ? 'crown' : 'full', W / 2, 232, S.record ? 34 * (1 + Math.sin(S.time * 5) * 0.06) : 30);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3A3A5A';
    ctx.font = 'bold 54px system-ui,sans-serif'; ctx.fillText(Math.round(S.score * Math.min(1, (S.overT - 0.4) / 0.6)), W / 2, 306);
    ctx.font = 'bold 24px system-ui,sans-serif'; ctx.fillStyle = S.record ? '#D98A00' : '#7A7F98';
    const t = String(S.save.best), w = ctx.measureText(t).width;
    drawIcon(ctx, 'crown', W / 2 - w / 2 - 6, 361, 13); ctx.textAlign = 'left'; ctx.fillText(t, W / 2 - w / 2 + 14, 363);
  } else {
    const out = S.failReason === 'moves';
    drawIcon(ctx, out ? 'moves' : 'full', W / 2, out ? 268 : 294, out ? 46 : 62, out ? Math.sin(S.overT * 22) * 0.12 * Math.max(0, 1.6 - S.overT) : 0);
    if (out) { ctx.font = '900 44px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FF5A5A'; ctx.fillText('0', W / 2, 358); }
  }
}
function renderButtons() {
  for (const b of buttons()) {
    if (!b.icon) continue;
    const p = b.main ? 1 + Math.sin(S.time * 5) * 0.05 : 1;
    if (b.main) circleBtn(b.x, b.y, b.r * p, '#4CD964', '#2EB24A');
    else circleBtn(b.x, b.y, b.r, '#7C8CF8', '#5E6EE0');
    const sz = b.r * (b.main ? 0.9 : 1.0);
    if (b.icon === 'play') iconPlay(b.x, b.y, sz);
    else if (b.icon === 'retry') iconRetry(b.x, b.y, sz);
    else iconHome(b.x, b.y, sz);
  }
}
const TEXT = {
  en: ['You did it!', (n) => `All ${n} levels complete`],
  tr: ['Başardın!', (n) => `${n} bölümün hepsi bitti`],
};
function renderEnd() {                             // oyun sonu: başka bölüm kalmadığı açıkça yazar
  background(WORLDS.length - 1);
  ctx.save(); ctx.translate(W / 2, 330); ctx.rotate(S.time * 0.25); ctx.fillStyle = 'rgba(255,240,160,0.45)';
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, -520); ctx.lineTo(60, -520); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  roundRect(24, 60, W - 48, 420, 34); ctx.fillStyle = '#FFFBF0'; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = '#FFC93C'; ctx.stroke();
  const [big, small] = TEXT[S.lang] || TEXT.en;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3A3A5A';
  ctx.font = 'bold 42px system-ui,sans-serif'; ctx.fillText(big, W / 2, 112);
  ctx.font = 'bold 21px system-ui,sans-serif'; ctx.fillText(small(STAGES.length), W / 2, 152);
  const was = S.curW;
  for (let k = 0; k < WORLDS.length; k++) {        // her dünyadan beş hayvan, sırayla zıplar
    useWorld(k);
    for (let i = 0; i < 5; i++) drawAnimal(i * 2, 72 + i * 64, 192 + k * 40 - Math.abs(Math.sin(S.time * 4 + i * 0.7 + k)) * 6, 17, 1, 'happy');
  }
  useWorld(was);
  drawStar(W / 2 - 52, 430, 22, true);
  ctx.textAlign = 'left'; ctx.fillStyle = '#3A3A5A'; ctx.font = 'bold 32px system-ui,sans-serif';
  const st = S.save.stars; ctx.fillText(`${st.reduce((a, b) => a + b, 0)}/${st.length * 3}`, W / 2 - 20, 433);
  renderButtons();
}
export function render() {
  ctx.clearRect(V.l, V.t, V.r - V.l, V.b - V.t);
  if (S.state === 'intro') { if (introFading()) renderMenu(); renderIntro(ctx); return; }   // sonunda menüye söner
  if (S.state === 'menu') renderMenu();
  else if (S.state === 'map') renderMap();
  else if (S.state === 'album') renderAlbum();
  else if (S.state === 'worlds') renderWorlds();
  else if (S.state === 'end') renderEnd();
  else {
    ctx.save();                                       // büyük birleşmede kap hafifçe sarsılır
    if (S.shake) ctx.translate(Math.sin(S.time * 71) * S.shake, Math.cos(S.time * 89) * S.shake);
    renderPlay();
    ctx.restore();
    if (S.state === 'win' || S.state === 'fail') { renderOverlay(); renderButtons(); }
  }
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (S.state === 'play' || S.state === 'win') drawSticker();
  if (S.state === 'play') { drawFloats(); drawTool(); }   // parçacıkların üstünde, okunaklı
}
