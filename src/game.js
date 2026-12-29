// Oyun kuralları: bölüm başlatma, bırakma, birleşme, kazanma/kaybetme, zaman akışı, butonlar

import { W, FULL_W, HOVER_Y, STICKER_TIME, SUBSTEPS, DANGER_TIME, COMBO_TIME, HINT_AFTER, HINT_LATE, DROP_GAP, HELP_STEP, HELP_MAX, STAR_AT, PERFECT, LOW_MOVES, starX } from './config.js';
import { STAGES, ENDLESS, worldOf, firstOf, pegAt } from './data.js';
import { S, useWorld } from './state.js';
import { V } from './view.js';
import { step } from './physics.js';
import { bornPower, updatePowers } from './powers.js';
import { sfx, animalSound, haptic } from './audio.js';
import { writeSave, totalStars, allDone, unlockedUpTo } from './save.js';
import { focusScroll, updateMap, pathX, nodeY, WALK_WAIT, WALK_TIME } from './map.js';
import { menuButtons } from './menu.js';
import { albumButtons, worldButtons, updateAlbum } from './album.js';
import { collect } from './stickers.js';
import { boostButtons, updateBoost, addCoins, STAR_COINS, REPLAY_COINS } from './boost.js';
import { updateIntro } from './intro.js';
import { YT } from './sdk.js';

function randLevel() {
  const s = S.stage;
  const p = s.pools ? s.pools.filter(([n]) => S.dropCount >= n).pop()[1] : s.pool;
  return p[Math.floor(Math.random() * p.length)];
}
// Sonsuz mod: oyuncunun seçtiği dünyada; seçilmediyse en son açılan dünya
export function startEndless(world = worldOf(unlockedUpTo())) {
  S.score = 0; S.bestAtStart = S.save.best; S.record = false;
  startStage(-1, ENDLESS, world);
}
function addScore(x, y, L, direct) {           // büyük hayvan çok puan; kombo ve tam isabet katlar
  const n = L * (L + 1) * 5 * Math.min(5, S.combo) * (direct ? 2 : 1);
  S.score += n;
  S.floats.push({ x: Math.max(50, Math.min(W - 50, x)), y: y + 6, points: n, perfect: direct, t: 0 });
  if (direct) sfx.perfect();
  if (S.score <= S.save.best) return;
  S.save.best = S.score;                       // anında: oyun yarıda kapansa da rekor kaybolmaz
  if (!S.record && S.bestAtStart > 0) { sfx.record(); burst(W / 2, 56 + V.hud, '#FFD93D', 30, 260); }
  S.record = true;
}
export function startStage(i, stage = STAGES[i], world = worldOf(i)) {
  S.walk = null; S.opened = -1;
  S.stageIdx = i; S.stage = stage; useWorld(world);
  const k = S.stage.k || 1;                    // hayvan büyüklüğü: büyüdükçe kap daha çabuk dolar
  if (k !== 1) S.LEVELS = S.LEVELS.map((l) => ({ ...l, r: l.r * k }));
  const w = S.stage.w || FULL_W;
  S.BOX = { l: W / 2 - w / 2, r: W / 2 + w / 2, t: 160, b: 600 };
  S.particles = []; S.powers = []; S.rings = []; S.shake = 0; S.stickers = []; S.tool = null; S.used = {};
  // köşelerde hazır bekleyen hayvanlar: [x, seviye]
  S.bodies = (S.stage.start || []).map(([x, L]) => ({ x, y: S.BOX.b - S.LEVELS[L].r, vx: 0, vy: 0, a: 0, w: 0, L, r: S.LEVELS[L].r, age: 0, dead: false, sq: 0, sv: 0, ph: Math.random() * 3.4 }));
  S.prog = S.stage.goals.map(() => 0); S.heard = new Set(S.stage.items.map((g) => g.L));
  S.cages = (S.stage.cages || []).map((c) => ({ ...c, r: S.LEVELS[c.L].r + 6, done: false }));
  S.rocks = (S.stage.rocks || []).map((r) => ({ ...r, hp: 2, t: 9 }));
  S.stage.items.forEach((g, k) => setTimeout(() => { if (S.state === 'play' && S.stageIdx === i) animalSound(g.L, 0.8); }, 250 + k * 700));  // hedefi sesle de tanıt
  S.dropCount = 0; S.made = 0; S.started = false; S.dangerT = 0; S.cooldown = 0.3;
  if (S.helpStage !== i) { S.helpStage = i; S.help = 0; }
  S.stageMoves = Math.ceil(S.stage.moves * (1 + HELP_STEP * S.help));   // kaybedip tekrar deneyene ek hak
  S.combo = 0; S.comboT = 0; S.floats = []; S.idleT = 0; S.hint = null; S.costFx = null;
  S.movesLeft = S.stageMoves; S.outT = 0; S.introT = 0; S.starLost = [false, false]; S.starFx = []; S.pegT = 0;
  S.cur = randLevel(); S.next = randLevel(); S.aimX = W / 2;
  S.state = 'play';
}
export function toMap() {
  if (S.dirty) writeSave();
  if (S.stage.endless && S.state !== 'menu') { toMenu(); return; }   // sonsuz moddan çıkan menüye döner
  S.state = 'map'; S.overT = 0; S.particles = []; S.floats = []; S.mapVel = 0;
  S.mapScroll = focusScroll(S.stageIdx);
  S.mapGoal = null;      // az önce oynanan bölümün yanında aç
  if (S.opened >= 0) { S.walk = { from: S.opened, t: 0 }; S.mapGoal = focusScroll(S.opened + 1); }
  S.opened = -1;
}

export function toMenu() {
  if (S.dirty || (S.stage.endless && S.record)) writeSave();
  S.state = 'menu'; S.menuPress = -1; S.particles = []; S.floats = []; S.walk = null;
}

// Son bölüm de geçildi: oyunun bittiğini açıkça söyleyen kutlama ekranı
export function toEnd() { S.state = 'end'; S.overT = 0; S.particles = []; S.floats = []; confetti(); sfx.goal(); }

export function clampX(x, L) {
  const r = S.LEVELS[L].r;
  return Math.max(S.BOX.l + r, Math.min(S.BOX.r - r, x));
}
export function drop() {
  if (S.state !== 'play' || S.cooldown > 0 || S.tool || S.movesLeft <= 0) return;
  // gözle görülmeyen minik sapma: kusursuz üst üste dizilmeyi engeller
  const jitter = (Math.random() - 0.5) * 1.5;
  S.bodies.push({ x: clampX(S.aimX, S.cur) + jitter, y: HOVER_Y, vx: 0, vy: 0, a: 0, w: 0, L: S.cur, r: S.LEVELS[S.cur].r, age: 0, fresh: true, dead: false, sq: 0, sv: 0, ph: Math.random() * 3.4 });
  if (S.stage.endless) S.combo = S.comboT = 0;   // puan katlayan kombo tek atışın zinciridir, hızlı yağdırmak sayılmaz
  if (S.cur === 0) collect(0, clampX(S.aimX, 0), HOVER_Y);   // en küçük hayvan birleşerek doğmaz, bırakılınca sayılır
  S.dropCount++; S.started = true; S.introT = 99; S.idleT = 0; S.hint = null;
  if (!S.stage.endless) { S.costFx = { from: S.movesLeft, t: 0 }; S.movesLeft--; if (S.movesLeft <= LOW_MOVES) sfx.tick(); }
  S.cur = S.next; S.next = randLevel();
  S.cooldown = DROP_GAP;
  sfx.drop();
}
export function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.8);
    S.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0.7 + Math.random() * 0.4,
      t: 0, c: Math.random() < 0.4 ? '#FFFFFF' : color, s: 3 + Math.random() * 4 });
  }
}
function confetti() {
  const cols = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF'];
  const wide = Math.min(2.5, (V.r - V.l) / W);
  for (let i = 0; i < 90 * wide; i++) {
    S.particles.push({ x: V.l + Math.random() * (V.r - V.l), y: V.t - 10 - Math.random() * 80, vx: (Math.random() - 0.5) * 120,
      vy: 100 + Math.random() * 150, life: 2.2 + Math.random(), t: 0,
      c: cols[i % cols.length], s: 4 + Math.random() * 4 });
  }
}

// Art arda birleşmeler: sadece kutlama, süreye ya da yıldıza etkisi yok
function addCombo(x, y) {
  S.combo = S.comboT > 0 ? S.combo + 1 : 1;
  S.comboT = COMBO_TIME;
  if (S.combo < 2) return;
  sfx.combo(S.combo);
  S.floats.push({ x: Math.max(50, Math.min(W - 50, x)), y: y - 20, n: S.combo, t: 0 });
  burst(x, y, '#FFD93D', 8 + S.combo * 4, 220 + S.combo * 30);
}

// Çocuk beklerse: elindekiyle aynı olan ve üstü açık duran hayvanı bul
export function findHint() {
  const r = S.LEVELS[S.cur].r;
  // önce balondaki hayvan: hedef o
  for (const c of S.cages) {
    if (c.done || c.L !== S.cur) continue;
    const p = pegAt(c, S.pegT);
    const free = (o, m) => o.y >= p.y || Math.abs(o.x - p.x) > o.r + r * m;
    if (S.bodies.every((o) => free(o, 0.6)) && S.cages.every((o) => o === c || o.done || free(pegAt(o, S.pegT), 1))) return p;
  }
  let best = null;
  for (const b of S.bodies) {
    if (b.L !== S.cur || (best && b.y >= best.y)) continue;
    const x = clampX(b.x, S.cur);
    const blocked = S.bodies.some((o) => o !== b && o.y < b.y && Math.abs(o.x - x) < o.r + r * 0.6);
    const pegged = (S.stage.pegs || []).some((p) => p.y < b.y && Math.abs(p.x - x) < p.r + r + (p.move ? p.move.ax || p.move.rad || 0 : 0));
    const rocked = S.rocks.some((k) => k.hp > 0 && k.y < b.y && Math.abs(k.x - x) < k.r + r);
    const caged = S.cages.some((c) => !c.done && c.y < b.y && Math.abs(c.x - x) < c.r + r + (c.move ? c.move.ax || 0 : 0));
    if (!blocked && !pegged && !caged && !rocked) best = b;
  }
  return best;
}

// Yumuşak hayvan hissi: yaylı ezilme (sadece çizim, fiziği değiştirmez)
function updateSquash(dt) {
  for (const b of S.bodies) {
    b.sv += (-600 * b.sq - 14 * b.sv) * dt;
    b.sq = Math.max(-0.25, Math.min(0.25, b.sq + b.sv * dt));
  }
}

// Tam isabet: bırakılan hayvan ilk eşine değdi -> atışın hakkı geri gelir
function perfect(x, y) {
  if (S.stage.endless) return;
  S.costFx = { from: S.movesLeft, t: 0, gain: true };
  S.movesLeft = Math.min(S.stageMoves, S.movesLeft + PERFECT);
  S.floats.push({ x: Math.max(50, Math.min(W - 50, x)), y: y - 48, perfect: true, t: 0 });
  burst(x, y, '#7BE38B', 10, 220); sfx.perfect();
}

// Yeni bir hayvan ortaya çıktı (birleşme ya da büyütme): hedefe say, sesini çıkar
function born(x, y, L) {
  collect(L, x, y);
  if (L > S.save.seen[S.curW]) S.save.seen[S.curW] = L;
  burst(x, y, S.LEVELS[L].c, 10 + L * 2, 160 + L * 15);
  S.rings.push({ x, y, r: S.LEVELS[L].r, t: 0 });
  S.shake = Math.max(S.shake, Math.min(6, (L - 2) * 1.2));                 // büyük hayvan yeri sarsar
  for (const b of S.bodies) if (Math.hypot(b.x - x, b.y - y) < S.LEVELS[L].r + b.r + 45) b.sv -= 2.2;   // komşular irkilir
  haptic(L < 3 ? 8 : 10 + L * 4);
  const gi = S.stage.goals.findIndex((g, k) => g.L === L && S.prog[k] < g.n);
  if (gi >= 0) {                             // hedef hayvan: büyük ses + kutlama
    S.prog[gi]++; S.made++;
    sfx.goal(); setTimeout(() => animalSound(L, 1.3), 220);
    burst(x, y, '#FFD93D', 30, 300);
  } else if (!S.heard.has(L)) {              // bu bölümde ilk kez: kısık hayvan sesi
    S.heard.add(L); sfx.merge(L); setTimeout(() => animalSound(L, 0.6), 120);
  } else sfx.merge(L);
}

// Fosil kaya darbe alır; ikincide kırılır ve içindeki hayvan serbest kalır
export function crackRock(k, all = false) {
  k.hp = all ? 0 : k.hp - 1; k.t = 0; S.shake = Math.max(S.shake, 4); sfx.crack(!k.hp); haptic(k.hp ? 15 : 35);
  burst(k.x, k.y, '#B9A48C', k.hp ? 10 : 28, k.hp ? 180 : 300);
  if (k.hp) return;
  S.bodies.push({ x: k.x, y: k.y, vx: 0, vy: -120, a: 0, w: 0, L: k.L0, r: S.LEVELS[k.L0].r, age: 0.5, dead: false, sq: 0, sv: 6, ph: Math.random() * 3.4 });
  S.rings.push({ x: k.x, y: k.y, r: k.r, t: 0 }); collect(k.L0, k.x, k.y); setTimeout(() => animalSound(k.L0, 0.8), 150);
}
function doMerges(list) {
  let changed = false;
  for (const [a, b] of list) {
    if (a.dead || b.dead || b.done) continue;
    a.dead = b.dead = true; changed = true;
    let x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    if (b.done === false) {                    // balondaki hayvan kurtuldu
      b.done = true; S.made++;
      ({ x, y } = pegAt(b, S.pegT)); b.vx = b.vy = b.w = 0;
      sfx.goal(); burst(x, y, '#FFFFFF', 26, 320); burst(x, y, '#9BE3FF', 14, 200);
      const L0 = b.L; setTimeout(() => animalSound(L0, 1.3), 220);
    }
    const direct = !!(a.fresh || b.fresh) && S.state === 'play';
    if (direct) perfect(x, y);
    addCombo(x, y);
    const R = S.LEVELS[Math.min(S.MAX, a.L + 1)].r;
    for (const k of S.rocks) if (k.hp > 0 && k.t > 0.25 && Math.hypot(k.x - x, k.y - y) < k.r + R + 34) crackRock(k);
    if (S.stage.endless) addScore(x, y, a.L + 1, direct);
    if (a.L < S.MAX) {
      const L = a.L + 1;
      const nb = { x, y, vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2 - 60, a: 0, w: (a.w + b.w) / 2, L, r: S.LEVELS[a.L].r,
        age: 0.5, dead: false, grow: 0, sq: 0, sv: 6, ph: Math.random() * 3.4 };
      S.bodies.push(nb); bornPower(nb);
      born(x, y, L);
    } else {
      burst(x, y, '#FFD24D', 60, 400);
      sfx.goal();
    }
  }
  if (changed) S.bodies = S.bodies.filter((b) => !b.dead);
  checkWin();
}
function checkWin() {
  if (S.stage.endless) return;
  if (S.state === 'play' && S.stage.goals.every((g, k) => S.prog[k] >= g.n) && S.cages.every((c) => c.done)) win();
}

export function win() {
  S.state = 'win'; S.overT = 0;
  const ratio = S.movesLeft / S.stageMoves;
  S.help = 0;
  S.wonStars = ratio >= STAR_AT[0] ? 3 : ratio >= STAR_AT[1] ? 2 : 1;
  const first = !S.save.stars[S.stageIdx];
  S.opened = first && S.stageIdx === unlockedUpTo() ? S.stageIdx : -1;   // sadece yolun ucunda kilit açılır
  const extra = Math.max(0, S.wonStars - S.save.stars[S.stageIdx]);
  S.wonCoins = extra ? extra * STAR_COINS : REPLAY_COINS; addCoins(S.wonCoins);
  if (S.wonStars > S.save.stars[S.stageIdx]) S.save.stars[S.stageIdx] = S.wonStars;
  S.finished = first && allDone();
  writeSave();
  if (YT) { YT.engagement.sendScore({ value: totalStars() }).catch(() => {}); }
  confetti(); haptic([25, 50, 25, 50, 60]);
}
function fail(reason) {
  haptic(90);
  S.state = 'fail'; S.overT = 0; S.failReason = reason;
  if (!S.stage.endless) S.help = Math.min(HELP_MAX, S.help + 1);
  writeSave();
  if (S.stage.endless && S.record) { sfx.record(); confetti(); } else sfx.fail();
}

export function update(dt) {
  S.time += dt; updateBoost(dt);
  if (S.tool && S.state === 'play') { S.toolT += dt; return; }   // hayvan seçilirken oyun durur
  if (S.cooldown > 0) S.cooldown -= dt;
  S.introT += dt;

  if (S.state === 'intro') updateIntro(dt);
  if (S.state === 'album') updateAlbum(dt);
  if (S.state === 'map') updateMap(dt);
  if (S.state === 'map' && S.walk && (S.walk.t += dt) > WALK_WAIT + WALK_TIME) {   // yıldız vardı: kilit açılır
    const i = S.walk.from + 1; S.walk = null;
    sfx.goal(); burst(pathX(i), nodeY(i), '#FFD93D', 36, 300);
  }

  if (S.state === 'play') {
    const h = dt / SUBSTEPS;
    for (const b of S.bodies) b.vy0 = b.vy;
    for (let s = 0; s < SUBSTEPS && S.state === 'play'; s++) {
      const merges = [];
      S.pegT += h;
      step(h, merges);
      if (merges.length) doMerges(merges);
    }
    if (S.state === 'play') { updatePowers(dt, (b) => born(b.x, b.y, b.L), (x, y) => burst(x, y, '#A9743C', 16, 190)); checkWin(); }
    if (S.drumHit) { sfx.drum(S.drumHit); S.drumHit = 0; }
    for (const b of S.bodies) {                 // düşerken aniden durduysa ezilsin
      const hit = b.vy0 - b.vy;
      if (hit > 180) { b.sv += Math.min(7, hit / 110); sfx.hit(b.r, hit); }
    }
    if (S.costFx && (S.costFx.t += dt) > 0.5) S.costFx = null;
    for (const k of S.rocks) k.t += dt;
    if (S.comboT > 0) S.comboT -= dt;
    // bekleme sayacı: parmak ya da fare oynayınca sıfırlanır
    if (S.aimX !== S.idleX) { S.idleX = S.aimX; S.idleT = 0; }
    S.idleT += dt;
    S.hint = S.started && S.idleT > (S.stageIdx < firstOf(1) && !S.stage.endless ? HINT_AFTER : HINT_LATE) ? findHint() : null;
  }
  updateSquash(dt);
  if (S.state === 'play') {
    for (const b of S.bodies) {
      b.age += dt;
      if (b.grow !== undefined && b.grow < 1) {
        b.grow = Math.min(1, b.grow + dt / 0.15);
        const from = S.LEVELS[b.L - 1].r, to = S.LEVELS[b.L].r;
        b.r = from + (to - from) * b.grow;
      }
    }
    if (!S.stage.endless) {
      const rr = S.movesLeft / S.stageMoves;
      STAR_AT.forEach((thr, k) => {
        if (S.starLost[k]) { if (rr >= thr) S.starLost[k] = false; }   // geri gelen hak yıldızı da kurtarabilir
        else if (rr < thr && (rr <= 0 || S.outT > 0 || S.bodies.every((b) => b.age > 0.9 || !b.fresh))) {   // son atış tam isabet olabilir: sonucu bekle
          S.starLost[k] = true; sfx.starLoss();
          S.starFx.push({ x: starX(thr), y: 19, vx: (Math.random() - 0.5) * 60, vy: -160, rot: 0, t: 0 });
        }
      });
      // hak bitti: son birleşmeler tamamlanıp hayvanlar durulunca kaybedilir
      if (S.movesLeft > 0) S.outT = 0;
      else {
        S.outT += dt;
        const moving = S.powers.length || S.comboT > 0 || S.bodies.some((b) => b.age < 1 || Math.hypot(b.vx, b.vy) > 40);
        if ((S.outT > 1.2 && !moving) || S.outT > 7) fail('moves');
      }
    }
    // kap doldu mu?
    let danger = false;
    for (const b of S.bodies) if (b.age > 1.2 && b.y - b.r < S.BOX.t) { danger = true; break; }
    S.dangerT = danger ? S.dangerT + dt : Math.max(0, S.dangerT - dt * 2);
    if (S.state === 'play' && S.dangerT > DANGER_TIME) fail('full');
  } else {
    const prev = S.overT;
    S.overT += dt;
    if (S.state === 'win') for (let i = 0; i < S.wonStars; i++) {
      const at = 0.5 + i * 0.35;
      if (prev < at && S.overT >= at) sfx.star(i);
    }
  }

  for (const f of S.starFx) { f.t += dt; f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += dt * 6; }
  S.starFx = S.starFx.filter((f) => f.t < 1.2);
  S.shake = S.shake < 0.2 ? 0 : S.shake * Math.pow(0.002, dt);
  for (const r of S.rings) r.t += dt;
  S.rings = S.rings.filter((r) => r.t < 0.35);
  if (S.stickers.length) {                       // sırayla uçarlar
    const q = S.stickers[0];
    if (!q.t) { sfx.sticker(); if (q.done) { confetti(); sfx.goal(); } }
    if ((q.t += dt) > STICKER_TIME) S.stickers.shift();
  }
  for (const f of S.floats) { f.t += dt; f.y -= 45 * dt; }
  S.floats = S.floats.filter((f) => f.t < 1);
  for (const p of S.particles) { p.t += dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  S.particles = S.particles.filter((p) => p.t < p.life && p.y < V.b + 20);
}

// ---------- Butonlar (çizim ve dokunma aynı listeyi kullanır) ----------
export function buttons() {
  if (S.state === 'menu') return menuButtons();
  if (S.state === 'album') return albumButtons();
  if (S.state === 'worlds') return worldButtons();
  if (S.state === 'map' || S.state === 'intro') return [];
  if (S.state === 'play') return [{ x: 30, y: 54 + V.hud, r: 22, act: toMap }, ...boostButtons()];
  if (S.overT < 0.6) return [];
  if (S.state === 'end') return [{ x: W / 2, y: 560, r: 52, act: toMap, icon: 'play', main: true }];
  if (S.state === 'win') {
    return [                                  // kazanınca hep haritaya dönülür (oyun yeni bittiyse önce kutlama)
      { x: W / 2 + 20, y: 470, r: 52, act: S.finished ? toEnd : toMap, icon: 'play', main: true },
      { x: W / 2 - 95, y: 470, r: 34, act: () => startStage(S.stageIdx), icon: 'retry' },
    ];
  }
  return [
    { x: W / 2 - 95, y: 470, r: 34, act: toMap, icon: 'home' },
    { x: W / 2 + 20, y: 470, r: 52, act: S.stage.endless ? () => startEndless(S.curW) : () => startStage(S.stageIdx), icon: 'retry', main: true },
  ];
}
