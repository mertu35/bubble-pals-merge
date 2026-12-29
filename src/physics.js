// Fizik motoru: daireler, dönme, sürtünme, duvarlar ve (hareketli) engeller

import { G, FENCE_R } from './config.js';
import { pegAt } from './data.js';
import { S } from './state.js';

// Fizik: daireler, dönme (açısal hız w), Coulomb sürtünmesi.
// Disk için eylemsizlik I = m r² / 2  ->  temas noktasında etkin ters kütle = 3/m
const MU = 0.3;          // hayvan-hayvan sürtünmesi
const MU_FLOOR = 0.35;   // zemin sürtünmesi
const MU_WALL = 0.1;     // yan duvarlar
const REST = 0.12;       // sekme
function wallFriction(b, vc, jn, mu) {
  // vc: temas noktasının teğetsel hızı (dönme dahil)
  const m = b.r * b.r;
  let jt = -vc / (3 / m);
  const lim = mu * jn;
  if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
  return jt;
}
export function step(h, merges) {
  for (const b of S.bodies) {
    b.vy += G * h;
    b.vx *= 0.9995; b.vy *= 0.9995; b.w *= 0.993;
    b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
  }
  const n = S.bodies.length;
  const solids = [...(S.stage.pegs || []), ...S.cages.filter((c) => !c.done), ...S.rocks.filter((r) => r.hp > 0), ...(S.stage.fences || [])];   // engeller, balonlar, kayalar, çitler
  for (let it = 0; it < 2; it++) {
    const collect = it === 0 ? merges : null;   // birleşmeleri sadece ilk turda topla
    for (let i = 0; i < n; i++) {
      const a = S.bodies[i];
      for (let j = i + 1; j < n; j++) {
        const b = S.bodies[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const rs = a.r + b.r, d2 = dx * dx + dy * dy;
        if (collect && a.L === b.L && d2 < (rs + 2) * (rs + 2)) collect.push([a, b]);
        if (d2 >= rs * rs || d2 === 0) continue;
        if (a.fresh || b.fresh) { if (a.L !== b.L) a.fresh = b.fresh = false; }   // ilk değdiği eşi değil: tam isabet kaçtı
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = rs - d;
        const ma = a.r * a.r, mb = b.r * b.r, inv = 1 / (ma + mb);
        a.x -= nx * ov * mb * inv * 0.8; a.y -= ny * ov * mb * inv * 0.8;
        b.x += nx * ov * ma * inv * 0.8; b.y += ny * ov * ma * inv * 0.8;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          const ia = 1 / ma, ib = 1 / mb;
          const jn = -(1 + REST) * vn / (ia + ib);
          a.vx -= jn * nx * ia; a.vy -= jn * ny * ia;
          b.vx += jn * nx * ib; b.vy += jn * ny * ib;
          // sürtünme: temas noktalarının teğetsel bağıl hızı (dönme dahil)
          const tx = -ny, ty = nx;
          const vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty - b.w * b.r - a.w * a.r;
          let jt = -vt / (3 * (ia + ib));
          const lim = MU * jn;
          if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
          a.vx -= jt * tx * ia; a.vy -= jt * ty * ia; a.w -= 2 * jt * ia / a.r;
          b.vx += jt * tx * ib; b.vy += jt * ty * ib; b.w -= 2 * jt * ib / b.r;
        }
      }
    }
    for (const b of S.bodies) {
      const m = b.r * b.r;
      if (b.x - b.r < S.BOX.l) {
        b.x = S.BOX.l + b.r;
        if (b.vx < 0) {
          const jn = -(1 + 0.2) * b.vx * m; b.vx += jn / m;
          const jt = wallFriction(b, b.vy - b.w * b.r, jn, MU_WALL);   // sol duvar: temas noktası (-r,0)
          b.vy += jt / m; b.w -= 2 * jt / (m * b.r);
        }
      }
      if (b.x + b.r > S.BOX.r) {
        b.x = S.BOX.r - b.r;
        if (b.vx > 0) {
          const jn = (1 + 0.2) * b.vx * m; b.vx -= jn / m;
          const jt = wallFriction(b, b.vy + b.w * b.r, jn, MU_WALL);   // sağ duvar: temas noktası (r,0)
          b.vy += jt / m; b.w += 2 * jt / (m * b.r);
        }
      }
      if (b.y + b.r > S.BOX.b) {
        b.y = S.BOX.b - b.r; b.fresh = false;
        if (b.vy > 0) {
          const jn = (1 + 0.2) * b.vy * m; b.vy -= jn / m;
          const jt = wallFriction(b, b.vx - b.w * b.r, jn, MU_FLOOR);  // zemin: temas noktası (0,r)
          b.vx += jt / m; b.w -= jt * 2 / (m * b.r);
        }
      }
      // engeller (kazıklar): sonsuz kütleli daireler; hareketliyse bağıl hız kullanılır
      for (const peg of solids) {
        // çit: tepesi yuvarlak dik duvar -> hayvana en yakın noktası bir daire gibi davranır
        const p = peg.top ? { x: peg.x, y: Math.max(peg.top, b.y), vx: 0, vy: 0, r: FENCE_R } : pegAt(peg, S.pegT);
        const dx = b.x - p.x, dy = b.y - p.y, rs = b.r + p.r, d2 = dx * dx + dy * dy;
        if (collect && peg.L === b.L && d2 < (rs + 3) * (rs + 3)) collect.push([b, peg]);   // aynı hayvan balona değdi
        if (d2 >= rs * rs || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        b.x += nx * (rs - d); b.y += ny * (rs - d);
        const rvx = b.vx - p.vx, rvy = b.vy - p.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          if (peg.drum && vn < -140) { peg.hitT = S.pegT; S.drumHit = Math.max(S.drumHit, -vn); }   // davul: güçlü zıplatır, ses çalar
          const jn = -(1 + (peg.drum ? 0.75 : 0.25)) * vn * m;
          b.vx += jn * nx / m; b.vy += jn * ny / m;
          const tx = -ny, ty = nx;
          const vc = (b.vx - p.vx) * tx + (b.vy - p.vy) * ty - b.w * b.r;   // temas noktası -n·r
          const jt = wallFriction(b, vc, jn, MU);
          b.vx += jt * tx / m; b.vy += jt * ty / m; b.w -= 2 * jt / (m * b.r);
        }
      }
    }
  }
}
