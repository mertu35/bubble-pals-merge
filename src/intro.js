// Açılış: yapımcı tanıtımı "81 | GAME STUDIO". Offlineokey'deki IntroScreen.gd ile aynı ölçü, renk ve zamanlama:
// altın çizgi uzar, sola kayarken 81 solundan, GAME STUDIO sağından açılır. ~3 sn sürer, dokununca atlanır.

import { W, H } from './config.js';
import { S } from './state.js';
import { V } from './view.js';
import { sfx, unlockAudio } from './audio.js';

const DURATION = 3.1, T_LINE = 0.15, T_OPEN = 0.5, T_GAME = 0.72, T_STUDIO = 0.86;
export const T_OUT = 2.8;
// Tasarım 1600 x 740 birim; parçaların yeri [x, y, en, boy]
const DW = 1600, DH = 740, MARK = [302.4, 244.8, 376.4, 250.4], GAME = [799.2, 248, 397.2, 98.8], STUDIO = [798.8, 392.4, 490.4, 98.4];
const LINE_X = 750, LINE_W = 8, LINE_H = 248, MARGIN = 26;

const pic = (n) => { const i = new Image(); i.src = new URL(`img/studio_${n}.png`, import.meta.url).href; return i; };
const IMG = { mark: pic('81'), game: pic('game'), studio: pic('studio') };
let t = 0, waited = 0;
const page = (c) => { document.documentElement.style.background = document.body.style.background = c; };   // tuvalin dışında kalan kenarlar
page('#07474F');

const at = (from, len) => Math.max(0, Math.min(1, (t - from) / len));
const out = (x) => 1 - (1 - x) ** 4;
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const lerp = (a, b, k) => a + (b - a) * k;

function finish() { page(''); S.state = 'menu'; S.menuT = 0; }
export function skipIntro() { if (S.ready) finish(); }

export function updateIntro(dt) {
  if (waited < 1.5 && !Object.values(IMG).every((i) => i.complete)) { waited += dt; return; }   // logo inmeden başlama
  if (t === 0) unlockAudio();                                          // tarayıcı izin veriyorsa ses baştan açık
  const before = t;
  t += dt;
  if (!S.ready) t = Math.min(t, T_OUT);                                // kayıt okunana kadar logoda bekle
  if (before < T_OPEN + 0.12 && t >= T_OPEN + 0.12) sfx.studio();
  if (t >= DURATION) finish();
}
export const introFading = () => t > T_OUT;

export function renderIntro(ctx) {
  ctx.save();
  ctx.globalAlpha = 1 - at(T_OUT, DURATION - T_OUT);
  const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(V.b - V.t, V.r - V.l) * 0.65);
  g.addColorStop(0, '#1B8A90'); g.addColorStop(1, '#07474F');
  ctx.fillStyle = g; ctx.fillRect(V.l, V.t, V.r - V.l, V.b - V.t);
  ctx.globalAlpha *= at(0, 0.25);
  const u = Math.min(H / DH, W / 1130) * lerp(0.975, 1.015, t / DURATION);   // logo çok yavaş yaklaşır
  ctx.translate(W / 2 - DW * u / 2, H / 2 - DH * u / 2); ctx.scale(u, u);
  const open = inOut(at(T_OPEN, 0.75)), lx = lerp(DW / 2, LINE_X, open);
  const draw = (img, r, shift) => { if (img.naturalWidth) ctx.drawImage(img, r[0] + shift, r[1], r[2], r[3]); };
  // 81 çizginin arkasından sola, yazılar sağa çıkar: her taraf kendi penceresinde
  ctx.save(); ctx.beginPath(); ctx.rect(-2000, 0, 2000 + lx - MARGIN, DH); ctx.clip();
  draw(IMG.mark, MARK, lx - LINE_X + lerp(LINE_X - MARK[0], 0, open)); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(lx + MARGIN, 0, 4000, DH); ctx.clip();
  draw(IMG.game, GAME, lx - LINE_X - (GAME[0] + GAME[2] - LINE_X) * (1 - out(at(T_GAME, 0.7))));
  draw(IMG.studio, STUDIO, lx - LINE_X - (STUDIO[0] + STUDIO[2] - LINE_X) * (1 - out(at(T_STUDIO, 0.7)))); ctx.restore();
  const tall = LINE_H * out(at(T_LINE, 0.5));
  ctx.fillStyle = '#FFD166'; ctx.fillRect(lx - LINE_W / 2, DH / 2 - tall / 2, LINE_W, tall);
  ctx.restore();
}
// Menünün altındaki küçük imza
export function drawCredit(ctx, cx, y, h) {
  const u = h / MARK[3], x0 = cx - (MARK[0] + STUDIO[0] + STUDIO[2]) / 2 * u, y0 = y - DH / 2 * u;
  for (const [img, r] of [[IMG.mark, MARK], [IMG.game, GAME], [IMG.studio, STUDIO]])
    if (img.naturalWidth) ctx.drawImage(img, x0 + r[0] * u, y0 + r[1] * u, r[2] * u, r[3] * u);
  ctx.fillStyle = '#FFD166'; ctx.fillRect(x0 + (LINE_X - 4) * u, y0 + (DH - LINE_H) / 2 * u, LINE_W * u, LINE_H * u);
}
