// Kayıt: YouTube'da bulut kaydı, dışarıda localStorage

import { S } from './state.js';
import { STAGES, CHAINS } from './data.js';
import { YT } from './sdk.js';
import { fillFromProgress } from './stickers.js';

const KEY = 'hb_save2';
let loaded = false;                                // bulut kaydı okunmadan yazmak yasak: eskisini ezer
let loading = null;

// Cüzdan harcanınca azalır, "yüksek olan kalsın" olmaz: kayıttakine bu oturumdaki değişim eklenir
const START = JSON.parse(JSON.stringify(S.save.wallet));
function mergeWallet(d) {
  const w = S.save.wallet, num = (v, or) => (Number.isFinite(v) ? Math.max(0, Math.min(99999, Math.floor(v))) : or);
  const old = (Array.isArray(d.stars) ? d.stars : []).slice(0, STAGES.length).reduce((a, s) => a + Math.max(0, Math.min(3, s | 0)), 0) * 10;   // cüzdandan önceki yıldızların altını
  const from = d.wallet || { coins: old, gift: 0, boost: START.boost };
  w.coins = Math.max(0, num(from.coins, 0) + w.coins - START.coins); w.gift = Math.max(w.gift, Math.floor(+from.gift) || 0);
  for (const k of Object.keys(w.boost)) w.boost[k] = Math.max(0, num((from.boost || {})[k], START.boost[k]) + w.boost[k] - START.boost[k]);
}
// Gelen kaydı eldekiyle birleştirir (yüksek olan kalır): geç gelen kayıt yeni ilerlemeyi silmez
function merge(s) {
  try {
    const d = JSON.parse(s || '{}') || {};
    if (Array.isArray(d.stars)) S.save.stars = STAGES.map((s, i) => Math.max(S.save.stars[i], Math.min(3, d.stars[s.id] | 0)));   // kayıtta yıldızlar bölüm kimliğine göre dizili
    const seen = Array.isArray(d.seen) ? d.seen : d.seen ? [d.seen] : [];   // sayı: eski kayıt biçimi
    S.save.seen = CHAINS.map((_, k) => Math.max(1, S.save.seen[k], seen[k] | 0));
    S.save.best = Math.max(S.save.best, Math.floor(+d.best) || 0);   // sonsuz mod rekoru
    const al = Array.isArray(d.album) ? d.album : [];
    S.save.album = S.save.album.map((a, k) => a.map((n, L) => Math.max(n, Math.min(9999, Math.floor(+(al[k] || [])[L]) || 0))));
    const fr = Array.isArray(d.fresh) ? d.fresh : [];
    S.save.fresh = [...new Set([...S.save.fresh, ...fr])].filter((id) => Number.isInteger(id) && id >= 0 && S.save.album[Math.floor(id / 10)]?.[id % 10] > 0);
    fillFromProgress();
    mergeWallet(d);
    for (const k of Object.keys(S.save.opt)) if (typeof (d.opt || {})[k] === 'boolean') S.save.opt[k] = d.opt[k];
  } catch (e) {}
}
const load = () => loading || (loading = YT.game.loadData()
  .then((s) => { merge(s); loaded = true; })
  .catch(() => {})
  .then(() => { loading = null; return loaded; }));

// Kaydedilecek metin: yıldızlar kimlik sırasında (bölümlerin yeri değişse de eski kayıtlar geçerli kalır)
function pack() {
  const stars = []; STAGES.forEach((s, i) => { stars[s.id] = S.save.stars[i]; });
  return JSON.stringify({ ...S.save, stars });
}
export async function writeSave() {
  S.dirty = false;
  if (!YT) { try { localStorage.setItem(KEY, pack()); } catch (e) {} return; }
  try { if (loaded || await load()) await YT.game.saveData(pack()); } catch (e) {}
}

export async function loadSave() {
  if (!YT) { try { merge(localStorage.getItem(KEY)); } catch (e) {} return; }
  // olmadıysa iki kez daha dene; yine olmazsa oyun açılsın, writeSave sonra tekrar okur
  for (let n = 0; n < 3 && !(await load()); n++) await new Promise((r) => setTimeout(r, 400));
}

// Açık olan son bölüm: yıldız alınmış en ileri bölümden sonraki. Araya sonradan giren bölümler de açık sayılır, kimsenin yolu kapanmaz
export const unlockedUpTo = () => { let i = STAGES.length - 1; if (S.save.stars[i]) return i; while (i > 0 && !S.save.stars[i - 1]) i--; return i; };
export const totalStars = () => S.save.stars.reduce((a, b) => a + b, 0);
export const allDone = () => S.save.stars.every((n) => n > 0);
