// Görünen alan. Oyunun çekirdeği hep 400x660 birimdir (kap ve fizik her cihazda aynı); ekran daha uzun ya da
// genişse fazlası bu dikdörtgenle anlatılır: l<=0, t<=0, r>=W, b>=H.

import { W, H } from './config.js';

export const V = {
  l: 0, t: 0, r: W, b: H, scale: 1,
  fl: 0, fr: W,                                    // hareketli katmanın yatay sınırı (normalde tüm genişlik)
  hud: 0,                                          // üst panelin yukarı kayması (<=0)
  foot: 0,                                         // alttaki hayvan şeridinin aşağı kayması (>=0)
};
const REACH = 150;                                 // paneller kaptan en çok bu kadar uzaklaşır

// Kamera çentiği ve alttaki kaydırma çubuğu (px)
let probe = null;
function safeArea() {
  try {
    if (!probe) {
      probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
      document.body.appendChild(probe);
    }
    const s = getComputedStyle(probe);
    return [parseFloat(s.paddingTop) || 0, parseFloat(s.paddingBottom) || 0];
  } catch (e) { return [0, 0]; }
}
export function measureView(iw, ih, column) {    // column: yavaş cihazda hareketli katman sadece orta sütun
  const k = Math.min(iw / W, ih / H) || 1, [top, bottom] = safeArea();
  V.scale = k;
  V.l = W / 2 - iw / k / 2; V.r = W - V.l; V.t = H / 2 - ih / k / 2; V.b = H - V.t;
  V.fl = column ? Math.max(V.l, 0) : V.l; V.fr = W - V.fl;
  V.hud = Math.max(-REACH, Math.min(0, V.t + top / k));
  V.foot = Math.min(REACH, Math.max(0, V.b - H - bottom / k));
}
