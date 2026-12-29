// Albüm kaydı: hangi hayvan kaç kez yapıldı, hangi sayfa tamam. Ekranı album.js çizer.

import { S } from './state.js';
import { CHAINS, STAGES, worldOf } from './data.js';

export const LAST_AFTER = 5;                       // sondan bir önceki hayvanı toplam bu kadar yapan son hayvanı da kazanır (son hayvan ellerin ~%5'inde çıkıyor)
export const TOTAL = CHAINS.reduce((n, c) => n + c.length, 0);

export const has = (k, L) => S.save.album[k][L] > 0;
export const pageCount = (k) => S.save.album[k].filter((n) => n > 0).length;
export const pageDone = (k) => pageCount(k) === CHAINS[k].length;   // tamam: o dünyanın hayvanları altın çerçeveli
export const albumCount = () => CHAINS.reduce((n, _, k) => n + pageCount(k), 0);
export const isNew = (k, L) => S.save.fresh.includes(k * 10 + L);
export const pageNew = (k) => S.save.fresh.some((id) => Math.floor(id / 10) === k);

// Bir hayvan yapıldı. İlk kez ise "Yeni!" çıkartması bulunduğu yerden alttaki şeride uçar.
export function collect(L, x, y) {
  const k = S.curW, a = S.save.album[k];
  a[L] = Math.min(9999, a[L] + 1); S.albumDirty = true;
  if (a[L] === 1) {
    S.save.fresh.push(k * 10 + L);
    S.stickers.push({ L, x, y, t: 0, done: pageDone(k) });
  }
  const last = a.length - 1;
  if (L === last - 1 && a[L] >= LAST_AFTER && !a[last]) collect(last, x, y);
}

// Albümden önceki kayıtlar: geçilen bölümlerin hedefleri ve ulaşılan en büyük hayvan sayfaya yapışık gelir
export function fillFromProgress() {
  const own = (k, L) => { for (let i = 0; i <= L; i++) S.save.album[k][i] = Math.max(1, S.save.album[k][i]); };
  S.save.seen.forEach((L, k) => { if (L > 1) own(k, L); });
  STAGES.forEach((s, i) => { if (S.save.stars[i]) own(worldOf(i), Math.max(0, ...s.goals.map((g) => g.L))); });
}
