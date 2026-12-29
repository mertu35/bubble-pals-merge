// Oyun arka planları: her dünyanın manzarası. Bir kez çizilip saklanır, her karede sadece kopyalanır.

import { W, H } from './config.js';
import { WORLDS } from './data.js';
import { V } from './view.js';

const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const hill = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const tri = (g, a, c) => { g.fillStyle = c; g.beginPath(); a.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const tree = (g, x, y, s, c, trunk = '#B08660') => {
  g.fillStyle = trunk; g.fillRect(x - 4 * s, y - 24 * s, 8 * s, 26 * s);
  for (const [dx, dy, r] of [[-13, -34, 17], [13, -34, 17], [0, -50, 20]]) dot(g, x + dx * s, y + dy * s, r * s, c);
};

// Her sahne 400 birimlik bir parça çizer ve ekranın altına yaslanır. top: ekranın tepesi (tepeden sarkanlar için).
// side: geniş ekranda yanlara eklenen aynalı parça; güneş, ay, ahır gibi tek olması gerekenler orada çizilmez.
const SCENE = [
  (g, top, side) => {                                        // Çiftlik: güneş, tepeler, ahır, yel değirmeni
    if (!side) { dot(g, 330, 112 + top * 0.6, 52, 'rgba(255,240,170,0.35)'); dot(g, 330, 112 + top * 0.6, 36, '#FFE680'); }
    hill(g, 60, 640, 230, 190, '#C4E8A8'); hill(g, 340, 650, 240, 170, '#B7E296');
    tree(g, 40, 480, 0.9, '#9FD488'); tree(g, 78, 490, 0.7, '#A9DA92');
    if (side) { hill(g, 200, 700, 330, 170, '#A3DB80'); return; }
    g.fillStyle = '#E58F80'; g.fillRect(262, 438, 76, 56);                       // ahır
    tri(g, [[252, 442], [300, 402], [348, 442]], '#C9786C');
    g.fillStyle = '#FFF3E6'; g.fillRect(286, 460, 28, 34); g.strokeStyle = '#E58F80'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(286, 460); g.lineTo(314, 494); g.moveTo(314, 460); g.lineTo(286, 494); g.stroke();
    tri(g, [[146, 474], [170, 474], [164, 412], [152, 412]], '#F4E7D2');         // yel değirmeni
    g.strokeStyle = '#D8B78E'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const a = 0.5 + i * Math.PI / 2; g.beginPath(); g.moveTo(158, 414); g.lineTo(158 + Math.cos(a) * 32, 414 + Math.sin(a) * 32); g.stroke(); }
    dot(g, 158, 414, 5, '#C98F5E');
    hill(g, 200, 700, 330, 170, '#A3DB80');
  },
  (g, top, side) => {                                        // Orman: sisli ağaçlar, sarkan yapraklar
    for (const [x, w, c] of [[60, 26, '#C3E3CC'], [150, 18, '#CDE9D4'], [262, 24, '#C3E3CC'], [348, 30, '#B8DDC3']]) {
      g.fillStyle = c; g.fillRect(x - w / 2, 170, w, 440);
      for (const [dx, dy, r] of [[-34, 0, 40], [34, 6, 42], [0, -26, 48]]) dot(g, x + dx, 170 + dy + (w % 5) * 12, r, c);
    }
    hill(g, 70, 660, 230, 150, '#93D09F'); hill(g, 340, 670, 230, 150, '#84C692');
    g.lineCap = 'round'; g.save(); g.translate(0, top);                          // sarmaşıklar
    for (const [x, len] of [[24, 130], [58, 84], [344, 90], [380, 140]]) {
      g.strokeStyle = '#6DB57C'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 10, len / 2, x, len); g.stroke();
      for (let y = 18; y < len; y += 20) { g.fillStyle = '#7CC48A'; g.beginPath(); g.ellipse(x + (y % 40 ? 11 : -4), y, 10, 5, y % 40 ? 0.5 : -0.5, 0, 7); g.fill(); }
    }
    g.restore();
    for (const [x, y] of [[36, 560], [120, 578], [300, 572], [372, 556]]) for (const a of [-0.9, -0.35, 0.35, 0.9]) {
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#6FBB7E'; g.beginPath(); g.ellipse(0, -24, 7, 26, 0, 0, 7); g.fill(); g.restore();
    }
  },
  (g, top, side) => {                                        // Okyanus: ışık huzmeleri, mercan, yosun
    for (const [x, w] of [[40, 50], [150, 34], [250, 60], [350, 36]]) tri(g, [[x, top], [x + w, top], [x + w - 70, 560], [x - 130, 560]], 'rgba(255,255,255,0.16)');
    for (const [x, y, s, d] of [[90, 250, 1, 1], [300, 210, 0.8, -1], [250, 330, 0.7, 1]]) {   // uzaktaki balıklar
      hill(g, x, y, 16 * s, 9 * s, '#9FD3EE'); tri(g, [[x - 13 * s * d, y], [x - 27 * s * d, y - 9 * s], [x - 27 * s * d, y + 9 * s]], '#9FD3EE');
    }
    hill(g, 90, 660, 250, 110, '#EFDDB0'); hill(g, 330, 670, 240, 120, '#F3E4BD');
    g.lineCap = 'round';
    for (const [x, h, c] of [[34, 110, '#8CCFB0'], [52, 80, '#A0DABF'], [366, 120, '#8CCFB0'], [348, 76, '#A0DABF']]) {
      g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.moveTo(x, 590); g.bezierCurveTo(x - 18, 590 - h * 0.35, x + 18, 590 - h * 0.65, x, 590 - h); g.stroke();
    }
    for (const [x, y, c] of [[112, 584, '#F7B3B8'], [288, 580, '#D9B8EE']]) {       // mercan
      g.strokeStyle = c; g.lineWidth = 9;
      for (const [dx, dy] of [[0, -50], [-24, -34], [24, -36]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx, y - 10, x + dx, y + dy); g.stroke(); }
    }
  },
  (g, top, side) => {                                        // Kutup gecesi: yıldızlar, kutup ışıkları, karlı dağlar
    for (let i = 0; i < 70 - top * 0.2; i++) dot(g, (i * 137.5) % W, top + (i * 71.3) % (380 - top), 0.7 + (i % 4) * 0.35, `rgba(255,255,255,${0.35 + (i % 5) * 0.12})`);
    if (!side) { dot(g, 326, 118 + top * 0.6, 26, '#F4F1DC'); dot(g, 337, 111 + top * 0.6, 23, '#22315F'); }                                  // hilal
    for (const [y, c, d] of [[210, '90,240,180', 0], [250, '120,180,255', 60], [185, '190,130,255', 130]]) {   // ışık perdeleri
      const a = g.createLinearGradient(0, y - 110, 0, y + 40); a.addColorStop(0, `rgba(${c},0)`); a.addColorStop(0.8, `rgba(${c},0.5)`); a.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = a; g.beginPath(); g.moveTo(-10, y - 120);
      for (let x = -10; x <= W + 10; x += 10) g.lineTo(x, y - 110 + Math.sin((x + d) / 45) * 22);
      for (let x = W + 10; x >= -10; x -= 10) g.lineTo(x, y + 20 + Math.sin((x + d) / 45) * 22);
      g.fill();
    }
    for (const [x, y, w, c] of [[70, 330, 170, '#4A5C99'], [330, 300, 190, '#4A5C99'], [200, 380, 180, '#6377B5']]) {
      tri(g, [[x - w, 600], [x, y], [x + w, 600]], c);
      tri(g, [[x - w * 0.24, y + (600 - y) * 0.24], [x, y], [x + w * 0.24, y + (600 - y) * 0.24], [x + w * 0.1, y + (600 - y) * 0.19], [x, y + (600 - y) * 0.27], [x - w * 0.1, y + (600 - y) * 0.19]], '#EEF3FC');
    }
    for (const [x, y, s] of [[36, 582, 1.2], [84, 590, 0.9], [318, 588, 1], [366, 580, 1.3]]) for (let i = 0; i < 3; i++) {   // çamlar
      const t = y - 62 * s + i * 17 * s, b = (13 + i * 6) * s; tri(g, [[x, t], [x + b, t + 27 * s], [x - b, t + 27 * s]], '#2C4470'); tri(g, [[x, t], [x + b * 0.4, t + 11 * s], [x - b * 0.4, t + 11 * s]], '#DCE6F7');
    }
  },
  (g, top, side) => {                                        // Safari: batan güneş, düz tepeler, akasyalar
    if (!side) for (const [r, c] of [[118, 'rgba(255,236,170,0.28)'], [92, 'rgba(255,232,150,0.4)'], [68, '#FFE88F']]) dot(g, 200, 352, r, c);
    for (const [x, y, w, c] of [[60, 402, 96, '#E08E55'], [342, 386, 84, '#D98450']]) tri(g, [[x - w, 620], [x - w * 0.62, y], [x + w * 0.5, y], [x + w * 1.05, 620]], c);
    hill(g, 110, 670, 270, 170, '#EDB65E'); hill(g, 330, 680, 260, 160, '#E3A74E');
    for (const [x, y, s] of [[70, 536, 1], [336, 528, 1.2], [196, 526, 0.6]]) {   // akasya: şemsiye gibi yassı tepe
      g.strokeStyle = '#7A4A2C'; g.lineWidth = 7 * s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 46 * s); g.moveTo(x, y - 34 * s); g.lineTo(x - 26 * s, y - 70 * s); g.moveTo(x, y - 38 * s); g.lineTo(x + 24 * s, y - 68 * s); g.stroke();
      hill(g, x, y - 76 * s, 58 * s, 14 * s, '#7F9A45'); hill(g, x - 8 * s, y - 86 * s, 40 * s, 12 * s, '#93AE52');
    }
    g.strokeStyle = '#C98F3C'; g.lineWidth = 3; g.lineCap = 'round';                // kuru otlar
    for (let i = 0; i < 9; i++) for (const a of [-0.4, 0, 0.4]) { const x = 20 + i * 45, y = 572 + (i * 37) % 22; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 18, y - Math.cos(a) * 18); g.stroke(); }
    if (!side) { g.strokeStyle = '#8A4A35'; g.lineWidth = 2.5; for (const [x, y, s] of [[92, 250, 1], [122, 236, 0.8], [290, 214, 0.9]]) { g.beginPath(); g.moveTo(x - 12 * s, y - 5 * s); g.quadraticCurveTo(x - 5 * s, y - 9 * s, x, y); g.quadraticCurveTo(x + 5 * s, y - 9 * s, x + 12 * s, y - 5 * s); g.stroke(); } }
  },
  (g, top, side) => {                                        // Dinozorlar: yanardağ, lav, kaya sütunları, eğrelti otları
    for (let i = 0; i < 26; i++) dot(g, (i * 137.5) % W, top + (i * 47.3) % (230 - top), 0.8 + (i % 3) * 0.4, 'rgba(255,240,220,0.5)');
    if (!side) {
      for (const [x, y, r] of [[214, 246, 20], [238, 222, 26], [272, 204, 32], [314, 196, 38]]) dot(g, x, y, r, 'rgba(98,74,120,0.55)');   // duman
      dot(g, 200, 288, 54, 'rgba(255,150,80,0.35)');
      tri(g, [[8, 620], [160, 284], [240, 284], [392, 620]], '#7A4E78');
      tri(g, [[240, 284], [392, 620], [270, 620], [214, 284]], '#653E67');
      hill(g, 200, 284, 40, 9, '#FF8A3D'); hill(g, 200, 283, 28, 5, '#FFD35C');
      g.lineCap = g.lineJoin = 'round';
      for (const [w, c] of [[13, '#F0562E'], [6, '#FFB347']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(184, 288); g.quadraticCurveTo(172, 340, 186, 380); g.quadraticCurveTo(196, 420, 170, 470); g.moveTo(218, 288); g.quadraticCurveTo(232, 330, 222, 366); g.stroke(); }
    } else tri(g, [[60, 620], [180, 400], [250, 400], [360, 620]], '#7A4E78');
    for (const [x, y, w] of [[36, 420, 46], [368, 396, 52]]) tri(g, [[x - w, 620], [x - w * 0.5, y], [x + w * 0.5, y - 10], [x + w, 620]], '#A06A86');
    hill(g, 90, 670, 250, 140, '#8A9E5C'); hill(g, 330, 680, 250, 140, '#7C9152');
    g.lineCap = 'round';
    for (const [x, y, s] of [[34, 570, 1.1], [366, 566, 1.2], [128, 586, 0.8], [278, 588, 0.8]]) for (const a of [-1.15, -0.6, 0, 0.6, 1.15]) {   // eğrelti
      const ex = x + Math.sin(a) * 52 * s, ey = y - Math.cos(a) * 46 * s + Math.abs(a) * 12;
      g.strokeStyle = '#4C7A4B'; g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(a) * 26 * s, y - 44 * s, ex, ey); g.stroke();
      g.strokeStyle = '#6FA65E'; g.lineWidth = 3 * s; g.stroke();
    }
  },
];

let cache = { key: '' };                           // sadece ekrandaki dünya saklanır (bellek)
export function sceneImage(k, K) {                // K: çözünürlük katı
  const key = [k, K, V.l, V.t].join('/');
  if (cache.key === key) return cache.c;
  const c = document.createElement('canvas'), wd = WORLDS[k], vw = V.r - V.l, vh = V.b - V.t;
  c.width = Math.round(vw * K); c.height = Math.round(vh * K);
  const g = c.getContext('2d'); g.scale(K, K); g.translate(-V.l, -V.t);
  const sky = g.createLinearGradient(0, V.t, 0, V.b);
  sky.addColorStop(0, wd.sky[0]); sky.addColorStop(1, wd.sky[1]);
  g.fillStyle = sky; g.fillRect(V.l, V.t, vw, vh);
  const down = V.b - H, n = Math.ceil(-V.l / W);
  for (let i = -n; i <= n; i++) {                  // ortadaki asıl parça, yanlarda aynadaki hâli (kenarlar tam oturur)
    g.save();
    if (n) {                                       // tam piksele yuvarlı kesim: birleşme yerinde çizgi kalmaz
      const x0 = Math.round((i * W - V.l) * K), x1 = Math.round(((i + 1) * W - V.l) * K);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(x0, 0, x1 - x0, c.height); g.restore(); g.clip();
    }
    g.translate(i * W, down);
    if (i % 2) { g.translate(W, 0); g.scale(-1, 1); }
    SCENE[k](g, V.t - down, i !== 0);
    hill(g, 90, H + 30, 200, 90, wd.hills ? wd.hills[0] : wd.dark);
    hill(g, 330, H + 40, 220, 100, wd.hills ? wd.hills[1] : wd.ground);
    g.restore();
  }
  if (wd.tint) {
    const t = g.createLinearGradient(0, V.t, 0, V.b); t.addColorStop(0, wd.tint[0]); t.addColorStop(1, wd.tint[1]);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = t; g.fillRect(V.l, V.t, vw, vh); g.globalCompositeOperation = 'source-over';
  }
  cache = { key, c };
  return c;
}
