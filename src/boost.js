// Altın, güçlendiriciler ve günlük hediye. Güçlendiriciler sadece macerada var: sonsuz modda rekorlar adil kalsın.

import { W, STAR_AT } from './config.js';
import { S } from './state.js';
import { V } from './view.js';
import { ctx, roundRect, circleBtn, drawAnimal, drawAnimalRot } from './render.js';
import { drawIcon } from './art.js';
import { burst, crackRock } from './game.js';
import { writeSave } from './save.js';
import { sfx, haptic } from './audio.js';

export const FROM_STAGE = 3;                       // 4. bölümden itibaren: önce oyun öğrenilsin
export const STAR_COINS = 10, REPLAY_COINS = 3;    // her yeni yıldız; geçilmiş bölümü yeniden kazanmak
export const GIFT_COINS = 30, ADD_MOVES = 3;
export const PER_STAGE = 2;                        // aynı bölümde her güçlendirici en çok iki kez: altını olan hakkı sonsuza uzatamasın
export const BOOSTS = {                            // price: elde kalmayınca altınla anında alınır
  time: { price: 30, icon: 'moves', label: '+3', fill: '#FF9FB0', edge: '#D0607A' },   // 3 atış hakkı (adı eski kayıtlar için 'time' kaldı)
  hammer: { price: 40, icon: 'hammer', fill: '#FFC861', edge: '#C98A12' },  // seçilen hayvanı kaldırır
  pick: { price: 25, icon: 'hand', fill: '#8FD3FF', edge: '#3F8FC9' },      // eldeki hayvanı seçtirir
  shake: { price: 20, icon: 'shake', fill: '#A5E08C', edge: '#5B9E43' },    // kabı sallar
};
const KEYS = Object.keys(BOOSTS);
const wallet = () => S.save.wallet;

export function addCoins(n) { wallet().coins = Math.min(99999, wallet().coins + n); S.dirty = true; }
export const boostsOn = () => !S.stage.endless && S.stageIdx >= FROM_STAGE;
export const pickOptions = () => [...new Set(S.stage.pool)].sort();
function usable(k) {
  if ((S.used[k] || 0) >= PER_STAGE) return false;
  if (k === 'time') return S.started && S.movesLeft <= S.stageMoves - ADD_MOVES;
  if (k === 'pick') return S.movesLeft > 0 && pickOptions().length > 1;
  if (k === 'hammer' && S.rocks.some((r) => r.hp > 0)) return true;
  return S.bodies.length > (k === 'shake' ? 1 : 0);
}
function pay(k) {
  const w = wallet(); S.used[k] = (S.used[k] || 0) + 1;
  if (w.boost[k] > 0) w.boost[k]--; else w.coins -= BOOSTS[k].price;
  S.dirty = true;
}
export function useBoost(k) {
  if (!usable(k)) return;
  if (!wallet().boost[k] && wallet().coins < BOOSTS[k].price) { S.coinFx = 0.5; return; }   // altın yetmiyor: cüzdan sallanır
  S.pressing = false;
  if (k === 'hammer' || k === 'pick') { S.tool = k; return; }   // seçim bitene kadar oyun durur, seçince ödenir
  pay(k);
  if (k === 'time') {
    S.costFx = { from: S.movesLeft, t: 0, gain: true };
    S.movesLeft = Math.min(S.stageMoves, S.movesLeft + ADD_MOVES);
    STAR_AT.forEach((thr, i) => { if (S.movesLeft / S.stageMoves >= thr) S.starLost[i] = false; });   // düşen yıldız geri gelir
    S.outT = 0; sfx.record();
  } else {
    for (const b of S.bodies) { b.vy -= 380 + Math.random() * 160; b.vx += (Math.random() - 0.5) * 520; b.w += (Math.random() - 0.5) * 8; b.sv -= 4; }
    S.shake = 9; sfx.power('hop'); haptic([20, 30, 20]);
  }
}
const pickSpot = (i, n) => ({ x: W / 2 + (i - (n - 1) / 2) * 82, y: 330, r: 32 });
// Seçim açıkken dokunuş: hayvana değdiyse uygula, boşa değdiyse vazgeç (ödeme yok)
export function toolTap(p) {
  const tool = S.tool; S.tool = null;
  if (tool === 'pick') {
    const o = pickOptions(), i = o.findIndex((_, k) => { const s = pickSpot(k, o.length); return Math.hypot(p.x - s.x, p.y - s.y) < s.r + 9; });
    if (i < 0) { sfx.tap(); return; }
    pay('pick'); S.cur = o[i]; sfx.perfect();
    return;
  }
  const rk = S.rocks.find((r) => r.hp > 0 && Math.hypot(r.x - p.x, r.y - p.y) < r.r + 4);
  if (rk) { pay('hammer'); crackRock(rk, true); return; }   // çekiç fosili tek vuruşta kırar
  let hit = null, d0 = 1e9;
  for (const b of S.bodies) { const d = Math.hypot(b.x - p.x, b.y - p.y) - b.r; if (d < 10 && d < d0) { hit = b; d0 = d; } }
  if (!hit) { sfx.tap(); return; }
  pay('hammer'); S.bodies = S.bodies.filter((b) => b !== hit);
  burst(hit.x, hit.y, S.LEVELS[hit.L].c, 26, 300); S.rings.push({ x: hit.x, y: hit.y, r: hit.r, t: 0 });
  S.shake = 6; sfx.power('hop'); haptic(35);
}

// ---------- Yerleşim: geniş ekranda kabın solunda, uzun telefonda kabın altında, kısa telefonda hayvan şeridinin yerinde ----------
const mode = () => (V.fl <= -80 ? 'side' : V.foot >= 50 ? 'below' : 'strip');
export const hidesStrip = () => boostsOn() && mode() === 'strip';
export function boostButtons() {
  if (!boostsOn()) return [];
  const m = mode(), r = m === 'side' ? 28 : m === 'below' ? Math.min(27, 18 + V.foot * 0.08) : 20, y = m === 'below' ? (606 + 613 + V.foot) / 2 - 3 : 627;
  return KEYS.map((k, i) => ({ boost: k, r, act: () => useBoost(k), x: m === 'side' ? -46 : 134 + i * 76, y: m === 'side' ? 262 + i * 90 : y }));
}
export function drawCoins(x, y, k = 1) {           // cüzdan
  const t = String(wallet().coins), dx = S.coinFx > 0 ? Math.sin(S.coinFx * 60) * 5 : 0;
  ctx.save(); ctx.translate(x + dx, y); ctx.scale(k, k);
  ctx.font = '900 17px system-ui,sans-serif'; const w = Math.max(64, ctx.measureText(t).width + 42);
  roundRect(-w / 2, -16, w, 32, 16); ctx.fillStyle = S.coinFx > 0 ? '#FFD0D0' : 'rgba(255,255,255,0.93)'; ctx.fill();
  drawIcon(ctx, 'coin', -w / 2 + 17, 0, 11);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#6B4A12'; ctx.fillText(t, -w / 2 + 33, 1);
  ctx.restore();
}
export function drawBoosts() {
  const list = boostButtons(); if (!list.length) return;
  const side = list[0].x < 0; drawCoins(side ? -46 : 50, side ? 196 : list[0].y);
  for (const b of list) {
    const B = BOOSTS[b.boost], n = wallet().boost[b.boost], ok = usable(b.boost) && (n > 0 || wallet().coins >= B.price);
    ctx.globalAlpha = ok ? 1 : 0.5;
    circleBtn(b.x, b.y, b.r, B.fill, B.edge);
    const wig = b.boost === 'shake' && ok ? Math.sin(S.time * 14) * 0.1 * Math.max(0, Math.sin(S.time * 1.7)) : 0;
    drawIcon(ctx, B.icon, b.x - (B.label ? b.r * 0.4 : 0), b.y - 1, b.r * (B.label ? 0.46 : 0.62), wig);
    if (B.label) { ctx.font = `900 ${Math.round(b.r * 0.72)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFF'; ctx.fillText(B.label, b.x + b.r * 0.38, b.y); }
    ctx.font = '900 13px system-ui,sans-serif'; ctx.textBaseline = 'middle';
    if (n > 0) {                                   // elde kaç tane var
      ctx.beginPath(); ctx.arc(b.x + b.r * 0.8, b.y - b.r * 0.72, 10, 0, 7); ctx.fillStyle = '#35B957'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#FFF'; ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = '#FFF'; ctx.fillText(n, b.x + b.r * 0.8, b.y - b.r * 0.72 + 1);
    } else {                                       // yoksa fiyatı
      roundRect(b.x - 22, b.y + b.r * 0.62, 44, 18, 9); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      drawIcon(ctx, 'coin', b.x - 12, b.y + b.r * 0.62 + 9, 7); ctx.textAlign = 'left'; ctx.fillStyle = '#6B4A12'; ctx.fillText(B.price, b.x - 2, b.y + b.r * 0.62 + 10);
    }
    ctx.globalAlpha = 1;
  }
}
export function drawTool() {
  if (!S.tool || S.state !== 'play') return;
  ctx.fillStyle = 'rgba(30,30,70,0.5)'; ctx.fillRect(V.l, V.t, V.r - V.l, V.b - V.t);
  const y = 105 + V.hud * 0.4;
  if (S.tool === 'hammer') {
    for (const b of S.bodies) {
      const p = 1 + Math.sin(S.toolT * 6 + b.x) * 0.03;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, 7); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke();
      drawAnimalRot(b.L, b.x, b.y, b.r * p, b.a);
    }
  } else {
    const o = pickOptions(), w = o.length * 82 + 36;
    roundRect(W / 2 - w / 2, 272, w, 116, 32); ctx.fillStyle = '#FFFBF0'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#8FD3FF'; ctx.stroke();
    o.forEach((L, i) => { const s = pickSpot(i, o.length); drawAnimal(L, s.x, s.y + Math.sin(S.toolT * 5 + i) * 3, s.r, 1, 'happy'); });
  }
  const B = BOOSTS[S.tool]; circleBtn(W / 2, y, 34, B.fill, B.edge); drawIcon(ctx, B.icon, W / 2, y, 22, Math.sin(S.toolT * 7) * 0.2);
}

// ---------- Günlük hediye (ana menüde) ----------
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
export const giftReady = () => today() > wallet().gift;
export function claimGift() {
  if (!giftReady()) return;
  const k = KEYS[today() % KEYS.length];
  wallet().gift = today(); wallet().boost[k]++; addCoins(GIFT_COINS); writeSave();
  S.gift = { k, t: 0 }; sfx.record(); burst(40, 34 + V.hud, '#FFD93D', 30, 260); haptic([15, 30, 15]);
}
export const giftButton = () => (giftReady() ? [{ x: 40, y: 32 + V.hud, r: 22, act: claimGift, gift: true }] : []);
export function drawWalletMenu() {
  drawCoins(W - 54, 32 + V.hud);
  for (const b of giftButton()) {
    const p = 1 + Math.abs(Math.sin(S.time * 3)) * 0.08;
    circleBtn(b.x, b.y, b.r * p, '#FF8FB1', '#D0557C'); drawIcon(ctx, 'gift', b.x, b.y, 14 * p, Math.sin(S.time * 9) * 0.12 * Math.max(0, Math.sin(S.time * 2)));
  }
  if (!S.gift) return;                             // hediyeden ne çıktı
  const a = Math.min(1, S.gift.t / 0.2, (2.4 - S.gift.t) / 0.3), y = 236 + V.hud * 0.3;
  ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(W / 2, y); ctx.scale(0.7 + 0.3 * a, 0.7 + 0.3 * a);
  roundRect(-130, -48, 260, 96, 30); ctx.fillStyle = '#FFFBF0'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#FFC93C'; ctx.stroke();
  ctx.font = '900 28px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#6B4A12';
  drawIcon(ctx, 'coin', -88, 0, 20); ctx.fillText('+' + GIFT_COINS, -60, 2);
  const B = BOOSTS[S.gift.k]; circleBtn(38, 0, 26, B.fill, B.edge); drawIcon(ctx, B.icon, 38, 0, 16); ctx.fillStyle = '#6B4A12'; ctx.fillText('+1', 72, 2);
  ctx.restore();
}
export function updateBoost(dt) {
  if (S.coinFx > 0) S.coinFx -= dt;
  if (S.gift && (S.gift.t += dt) > 2.4) S.gift = null;
}
