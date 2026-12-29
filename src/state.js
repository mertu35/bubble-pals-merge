// Oyunun değişen durumu. Tüm modüller bu tek nesneyi okur ve günceller.

import { W } from './config.js';
import { CHAINS, STAGES } from './data.js';

export const S = {
  // aktif dünya (çizim ve ses bu zinciri kullanır)
  curW: 0, LEVELS: CHAINS[0], MAX: CHAINS[0].length - 1,
  BOX: { l: 14, r: 386, t: 160, b: 600 },     // kap (bölüme göre daralabilir)

  // ekran: 'intro' (yapımcı açılışı) | 'menu' | 'map' | 'album' | 'worlds' (sonsuzda dünya seçimi) | 'play' | 'win' | 'fail' | 'end' (tüm bölümler bitti)
  state: 'intro', stageIdx: 0, stage: STAGES[0],

  // bölüm içi
  bodies: [], particles: [], cur: 0, next: 0, aimX: W / 2, cooldown: 0,
  starLost: [false, false], starFx: [], pegT: 0, drumHit: 0,   // pegT: hareketli engellerin saati, drumHit: bu karede davula çarpma hızı
  cages: [],                                   // balondaki hayvanlar: { x, y, L, r, move?, done }
  rocks: [],                                   // fosil kayalar: { x, y, r, L0, hp, t (son darbe) }
  powers: [],                                  // o an çalışan hayvan güçleri (powers.js)
  prog: [], heard: new Set(),
  dangerT: 0, dropCount: 0, made: 0, movesLeft: 0, started: false, overT: 0, introT: 0,
  stageMoves: 0,                                // bölümün atış hakkı (tekrar deneyene ek hak dahil)
  outT: 0,                                     // hak bittikten sonra hayvanların durulması beklenir
  helpStage: -1, help: 0,                      // aynı bölümde üst üste kayıp sayısı
  combo: 0, comboT: 0, floats: [],             // kombo sayacı ve uçan "×2" yazıları
  costFx: null,                                // harcanan ya da geri gelen hak (çubukta yanıp söner)
  idleT: 0, idleX: 0, hint: null,              // bekleyen oyuncuya gösterilen hayvan
  wonStars: 0, failReason: 'moves', pressing: false,
  time: 0,                                     // toplam geçen süre (animasyonlar için)

  // ana menü
  menuT: 0, menuSel: 1, menuPress: -1,         // seçili kart (klavye), basılan kart

  // his: ekran sarsıntısı ve birleşme halkaları (sadece çizim)
  shake: 0, rings: [],

  // sonsuz mod
  score: 0, bestAtStart: 0, record: false,     // puan, el başındaki rekor, bu elde rekor kırıldı mı

  // albüm
  stickers: [],                                // uçan "Yeni!" çıkartmaları: { L, x, y, t, done }
  dirty: false,                           // kaydedilmemiş albüm ya da altın değişikliği

  // güçlendiriciler (boost.js)
  used: {},                                    // bu bölümde kaçar kez kullanıldı
  tool: null, toolT: 0,                        // 'hammer' | 'pick': hayvan seçiliyor, oyun duruyor
  coinFx: 0, gift: null, wonCoins: 0,          // cüzdan sallanması, açılan hediye, bu kazançtaki altın

  // harita kaydırma
  walk: null,                                  // yeni kilit açılışı: { from, t } yıldız from -> from+1 yürür
  opened: -1,                                  // bu kazanışta ilk kez geçilen bölüm
  finished: false,                             // bu kazanışla bütün bölümler bitti
  mapScroll: 0, mapVel: 0, mapGoal: null,

  // ses / duraklatma
  audioOn: true, paused: false,
  halted: false,                               // YouTube duraklattı: döngü ve dokunma kapalı
  ready: false,                                // kayıt okundu, oyun dokunulabilir
  lang: 'en',

  // kayıt
  save: { stars: STAGES.map(() => 0), seen: CHAINS.map(() => 1), best: 0,
    album: CHAINS.map((c) => c.map(() => 0)),   // her hayvan kaç kez yapıldı
    fresh: [],                                  // albümde henüz bakılmamış yeniler: dünya*10 + hayvan
    wallet: { coins: 0, gift: 0, boost: { time: 1, hammer: 1, pick: 1, shake: 1 } },   // gift: son hediye günü (yyyymmdd)
    opt: { music: true, sfx: true, vib: true } },
};

// Hangi dünyanın hayvanları çizilecek / seslendirilecek
export function useWorld(k) { S.curW = k; S.LEVELS = CHAINS[k]; S.MAX = S.LEVELS.length - 1; }
