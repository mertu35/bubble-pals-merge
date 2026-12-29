// Ana menü: Sonsuz ve Macera kartları, ses/müzik/titreşim düğmeleri

import { W, H } from './config.js';
import { STAGES, worldOf } from './data.js';
import { S, useWorld } from './state.js';
import { V } from './view.js';
import { ctx, background, roundRect, drawAnimal, drawStar, circleBtn, iconEndless } from './render.js';
import { drawIcon } from './art.js';
import { drawCredit } from './intro.js';
import { toMap } from './game.js';
import { pickEndless, toAlbum, iconAlbum } from './album.js';
import { albumCount, TOTAL } from './stickers.js';
import { giftButton, drawWalletMenu } from './boost.js';
import { unlockedUpTo, totalStars, writeSave } from './save.js';
import { applyVolume, canVibrate, haptic } from './audio.js';

const TEXT = { en: ['Endless', 'Adventure', 'Album'], tr: ['Sonsuz', 'Macera', 'Albüm'] };
const toggle = (k) => () => { S.save.opt[k] = !S.save.opt[k]; applyVolume(); if (k === 'vib') haptic(30); writeSave(); };

export function menuButtons() {
  const opts = ['music', 'sfx', ...(canVibrate ? ['vib'] : [])];
  return [
    { x: W / 2, y: 324 + V.hud * 0.15, w: 320, h: 88, act: pickEndless, sel: 0, main: S.menuSel === 0 },
    { x: W / 2, y: 424 + V.foot * 0.05, w: 320, h: 88, act: () => { S.stageIdx = unlockedUpTo(); toMap(); }, sel: 1, main: S.menuSel === 1 },
    { x: W / 2, y: 512 + V.foot * 0.2, w: 320, h: 58, act: toAlbum, sel: 2, main: S.menuSel === 2 },
    ...opts.map((k, i) => ({ x: W / 2 + (i - (opts.length - 1) / 2) * 66, y: 573 + V.foot * 0.45, r: 21, act: toggle(k), opt: k })),
    ...giftButton(),
  ];
}
function title(text, y, size, colors, phase) {
  ctx.font = `900 ${size}px system-ui,sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const widths = [...text].map((c) => ctx.measureText(c).width), total = widths.reduce((a, b) => a + b, 0), k = Math.min(1, 350 / total);
  ctx.save(); ctx.translate(W / 2 - total * k / 2, y); ctx.scale(k, k);
  for (const pass of [0, 1, 2]) {                 // önce tüm gölgeler, sonra kenarlar, sonra harfler
    let x = 0;
    [...text].forEach((c, i) => {
      const dy = Math.sin(S.time * 2.4 + i * 0.5 + phase) * 3;
      if (pass === 0) { ctx.lineWidth = size * 0.26; ctx.strokeStyle = 'rgba(38,49,90,0.35)'; ctx.strokeText(c, x, dy + size * 0.08); }
      if (pass === 1) { ctx.lineWidth = size * 0.22; ctx.strokeStyle = '#FFFFFF'; ctx.strokeText(c, x, dy); }
      if (pass === 2) { ctx.fillStyle = colors[i % colors.length]; ctx.fillText(c, x, dy); }
      x += widths[i];
    });
  }
  ctx.restore();
}
function iconRoute(x, y, s) {                      // yolda ilerleyen duraklar ve sonunda yıldız
  ctx.setLineDash([1, s * 0.26]); ctx.lineCap = 'round'; ctx.lineWidth = s * 0.13; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.moveTo(x - s * 0.75, y + s * 0.6); ctx.bezierCurveTo(x + s * 0.5, y + s * 0.8, x - s * 0.7, y - s * 0.3, x + s * 0.4, y - s * 0.35); ctx.stroke();
  ctx.setLineDash([]); ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.arc(x - s * 0.75, y + s * 0.6, s * 0.18, 0, 7); ctx.fillStyle = '#FFF'; ctx.fill();
  drawStar(x + s * 0.5, y - s * 0.42, s * 0.48, true);
}
function card(b, fill, edge, icon, label, info) {
  const p = b.main ? 1 + Math.sin(S.time * 4) * 0.012 : 1, down = S.menuPress === b.sel ? 4 : 0;
  ctx.save(); ctx.translate(b.x, b.y + down); ctx.scale(p, p);
  roundRect(-b.w / 2, -b.h / 2 + 8 - down, b.w, b.h, 30); ctx.fillStyle = edge; ctx.fill();
  roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 30); ctx.fillStyle = fill; ctx.fill();
  roundRect(-b.w / 2 + 14, -b.h / 2 + 7, b.w - 28, 20, 10); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  if (b.main) { roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 30); ctx.lineWidth = 4; ctx.strokeStyle = '#FFFFFF'; ctx.stroke(); }
  icon(-b.w / 2 + 60, 0, 36);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF';
  if (b.h < 70) { ctx.font = '900 26px system-ui,sans-serif'; ctx.fillText(label, -42, 1); info(76, 0); }   // ince kart: tek satır
  else { ctx.font = '900 34px system-ui,sans-serif'; ctx.fillText(label, -42, -14); info(-32, 22); }
  ctx.restore();
}
function optButton(b) {
  const on = S.save.opt[b.opt];
  circleBtn(b.x, b.y, b.r, on ? '#7C8CF8' : '#A9B0C4', on ? '#5E6EE0' : '#858DA5');
  ctx.save(); ctx.translate(b.x, b.y); ctx.strokeStyle = ctx.fillStyle = '#FFF'; ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = 'round';
  if (b.opt === 'music') {                         // nota
    ctx.beginPath(); ctx.moveTo(-5, 7); ctx.lineTo(-5, -8); ctx.lineTo(8, -11); ctx.lineTo(8, 4); ctx.stroke();
    for (const [x, y] of [[-8, 7], [5, 4]]) { ctx.beginPath(); ctx.ellipse(x, y, 4.5, 3.5, -0.3, 0, 7); ctx.fill(); }
  } else if (b.opt === 'sfx') {                    // hoparlör
    ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-6, -4); ctx.lineTo(0, -10); ctx.lineTo(0, 10); ctx.lineTo(-6, 4); ctx.lineTo(-11, 4); ctx.closePath(); ctx.fill();
    for (const r of [6, 11]) { ctx.beginPath(); ctx.arc(1, 0, r, -0.75, 0.75); ctx.stroke(); }
  } else {                                         // titreyen telefon
    roundRect(-5, -10, 10, 20, 3); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 11, -5); ctx.lineTo(s * 11, 5); ctx.stroke(); }
  }
  if (!on) { ctx.strokeStyle = '#FF5A5A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-13, 13); ctx.lineTo(13, -13); ctx.stroke(); }
  ctx.restore();
}
export function renderMenu() {
  const wi = worldOf(unlockedUpTo()); useWorld(wi); background(wi);
  title('Bubble Pals', 84 + V.hud * 0.55, 62, ['#FF6B6B', '#FF9F1C', '#F2B705', '#35B957', '#2F8FE0', '#A56BF0'], 0);
  title('Merge', 146 + V.hud * 0.55, 46, ['#2F8FE0', '#A56BF0', '#FF6B6B', '#FF9F1C', '#35B957'], 3);
  for (let i = 0; i < 5; i++) {                    // son açılan dünyanın hayvanları sırayla zıplar
    const hop = Math.max(0, Math.sin(S.time * 3 - i * 0.9));
    drawAnimal(i * 2, 56 + i * 72, 240 + V.hud * 0.35 - hop * 16, [24, 28, 32, 28, 24][i], 1, hop > 0.3 ? 'happy' : 'open');
  }
  const [endless, adventure, album] = TEXT[S.lang] || TEXT.en, [a, b, c, ...opts] = menuButtons();
  const small = (t, x, y) => { ctx.font = 'bold 20px system-ui,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.fillText(t, x + 18, y + 1); };
  card(a, '#A56BF0', '#7B45C4', (x, y, s) => iconEndless(x, y, s * 1.15), endless, (x, y) => { drawIcon(ctx, 'crown', x, y, 11); small(String(S.save.best), x, y); });
  card(b, '#3FBF63', '#27914A', iconRoute, adventure, (x, y) => { drawStar(x, y, 12, true); small(`${totalStars()}/${STAGES.length * 3}`, x, y); });
  card(c, '#F49A3C', '#C46F17', (x, y) => iconAlbum(x, y, 38), album, (x, y) => small(`${albumCount()}/${TOTAL}`, x - 18, y));
  if (S.save.fresh.length) { ctx.beginPath(); ctx.arc(c.x + c.w / 2 - 8, c.y - c.h / 2 + 6, 10 + Math.sin(S.time * 5), 0, 7); ctx.fillStyle = '#FF4D4D'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#FFF'; ctx.stroke(); }   // bakılmamış yeni hayvan
  opts.filter((o) => o.opt).forEach(optButton);
  const cy = 626 + V.foot * 0.75;
  roundRect(W / 2 - 62, cy - 18, 124, 36, 18); ctx.fillStyle = 'rgba(7,71,79,0.88)'; ctx.fill();   // yapımcı imzası
  drawCredit(ctx, W / 2, cy, 20);
  drawWalletMenu();
}
