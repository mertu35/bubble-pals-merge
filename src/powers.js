// Hayvan güçleri: her dünyada bir hayvan birleşerek doğunca kendi numarasını yapar.
//   hop  (tavşan): yere vurur, bütün hayvanlar zıplar
//   fetch(maymun): eşleşen iki hayvandan birini kapıp öbürünün yanına götürür
//   grow (yengeç): en yakındaki küçük hayvanı bir boy büyütür
//   pull (kurt)  : ulur, küçük hayvanları yanına çeker
//   bring(pterodaktil): uçup sıradaki atış için eline bir pterodaktil getirir
//   dig  (mirket): yeri kazar, çıkardığı en küçük hayvanı varsa eşinin yanına atar

import { S } from './state.js';
import { POWERS } from './data.js';
import { HOVER_Y } from './config.js';
import { sfx } from './audio.js';

const WAIT = 0.3;                                 // doğuş ile numara arası: oyuncu kimin yaptığını görsün
const LEN = { hop: 0.75, fetch: 0.85, grow: 0.75, pull: 1.3, dig: 0.85, bring: 0.95 };
export const PULL_R = 190;                        // kurdun sesinin ulaştığı uzaklık
const CARRY = 0.45;                               // maymunun taşıma süresi

export function bornPower(b) {
  const p = POWERS[S.curW];
  if (p && b.L === p.L) S.powers.push({ type: p.type, b, t: 0, fired: false });
}

// Aynı türden en büyük çift: en çok işe yarayan. Sonsuz modda sadece maymundan küçükler (yoksa Orman puanı ikiye katlanıyor)
function bestPair(self) {
  let best = null;
  for (const a of S.bodies) for (const b of S.bodies) {
    if (a === b || a === self || b === self || a.L !== b.L || a.y > b.y || a.L >= S.MAX || (S.stage.endless && a.L >= self.L)) continue;   // a: üstteki, kolay alınır
    if (!best || a.L > best[0].L) best = [a, b];
  }
  return best;
}

// onGrow(b): büyüyen hayvan hedefe sayılsın diye oyun kurallarına haber verir; onDig(x, y): toprak saçılır
export function updatePowers(dt, onGrow, onDig) {
  for (const p of S.powers) {
    p.t += dt;
    if (!p.fired && p.t >= WAIT) {
      p.fired = true; sfx.power(p.type);
      if (p.type === 'hop') S.shake = 7;
      if (p.type === 'hop') for (const b of S.bodies) { b.vy -= 300 + Math.random() * 90; b.vx += (Math.random() - 0.5) * 150; b.sv -= 4; }
      if (p.type === 'fetch') {
        const pair = bestPair(p.b);
        if (pair) { [p.item, p.to] = pair; p.from = { x: p.item.x, y: p.item.y }; S.bodies = S.bodies.filter((b) => b !== p.item); }
      }
      if (p.type === 'dig') {
        const r = S.LEVELS[0].r, side = p.b.x > (S.BOX.l + S.BOX.r) / 2 ? -1 : 1;
        p.from = { x: p.b.x + side * (p.b.r + r), y: S.BOX.b - r }; p.to = p.b;
        let d0 = 1e9;
        for (const b of S.bodies) { const d = Math.hypot(b.x - p.b.x, b.y - p.b.y); if (b.L === 0 && d < d0) { p.to = b; d0 = d; } }
        p.item = { ...p.from, vx: 0, vy: 0, a: 0, w: 0, L: 0, r, age: 0, dead: false, sq: 0, sv: 0, ph: 1 };
        onDig(p.from.x, S.BOX.b - 4);
      }
      if (p.type === 'grow') {
        let near = null, d0 = 1e9;
        for (const b of S.bodies) {
          const d = Math.hypot(b.x - p.b.x, b.y - p.b.y);
          if (b !== p.b && b.L < p.b.L && d < d0) { near = b; d0 = d; }
        }
        if (near) { near.L++; near.grow = 0; near.age = Math.min(near.age, 0.5); near.sv = 6; p.to = near; onGrow(near); }
      }
    }
    if (p.type === 'bring' && p.fired && !p.gave) {  // uçan kopya ele konar
      const k = Math.min(1, (p.t - WAIT) / 0.6), e = k * k * (3 - 2 * k);
      p.fly = { x: p.b.x + (S.aimX - p.b.x) * e, y: p.b.y + (HOVER_Y - p.b.y) * e - Math.sin(Math.PI * k) * 40, r: p.b.r };
      if (k >= 1) {
        p.gave = true; p.fly = null;
        if (S.cages.some((c) => !c.done && c.L === S.cur)) S.next = p.b.L; else S.cur = p.b.L;   // balon için gereken hayvanı elinden alma
      }
    }
    if (p.item) {                                  // taşınan hayvan yay çizerek gider, sonra fiziğe geri döner
      const k = Math.min(1, (p.t - WAIT) / CARRY), e = k * k * (3 - 2 * k);
      const X = p.to.x, Y = p.to.y - (p.to.r + p.item.r) * 0.9;
      p.item.x = p.from.x + (X - p.from.x) * e;
      p.item.y = p.from.y + (Y - p.from.y) * e - Math.sin(Math.PI * k) * 60;
      if (k >= 1) { const b = p.item; b.vx = 0; b.vy = 120; b.w = 0; b.age = Math.min(b.age, 0.5); S.bodies.push(b); p.item = null; }
    }
    if (p.type === 'pull' && p.fired && p.t < WAIT + 0.9) for (const b of S.bodies) {
      if (b === p.b || b.L >= p.b.L) continue;
      const dx = p.b.x - b.x, dy = p.b.y - b.y, d = Math.hypot(dx, dy) || 1;
      if (d < PULL_R + b.r) { b.vx += dx / d * 1500 * dt; b.vy += dy / d * 1500 * dt; }
    }
  }
  S.powers = S.powers.filter((p) => p.t < LEN[p.type] || p.item);
}
