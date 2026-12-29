// Oyun içeriği: hayvan zincirleri, engeller, bölümler, dünyalar

import { SIZES } from './config.js';

const mk = (list) => list.map(([e, c], i) => ({ e, c, r: SIZES[i] }));

// Her dünyanın kendi zinciri. İki aynısı birleşince bir sonrakine dönüşür.
export const CHAINS = [
  mk([['🐣', '#FFE45C'], ['🐭', '#E4E2F0'], ['🐰', '#EDE4E0'], ['🐱', '#FFBE73'], ['🐶', '#D9B48F'],     // Çiftlik
      ['🐑', '#F4F1E8'], ['🐐', '#D8D2C4'], ['🐷', '#FFB3C7'], ['🐴', '#C98F5E'], ['🐄', '#EDEDED']]),
  mk([['🐛', '#F3EC5E'], ['🐸', '#7ED957'], ['🦜', '#FF6B6B'], ['🐒', '#C9935F'], ['🐼', '#F2F7F7'],     // Orman
      ['🐯', '#FFB347'], ['🦓', '#E6E6E6'], ['🦒', '#F7D07A'], ['🦏', '#B9C2C9'], ['🐘', '#A9B7C6']]),
  mk([['🐟', '#7CC6FF'], ['🐠', '#FFA04D'], ['🦀', '#FF8A7A'], ['🐢', '#8EDB8E'], ['🐙', '#C584EE'],     // Okyanus
      ['🐬', '#8FD3FF'], ['🦭', '#C9D6DF'], ['🦈', '#A7BCCB'], ['🐋', '#6FA8DC'], ['🐳', '#7CCBFF']]),
  mk([['🐧', '#6F86BD'], ['🦊', '#F08A4B'], ['🦉', '#D9AE6B'], ['🐺', '#9DB0CE'], ['🦌', '#C07A50'],     // Kutup gecesi
      ['🐻', '#F0F5FA'], ['🐗', '#A07E70'], ['🐆', '#DCE1EA'], ['🦬', '#9A6A4C'], ['🦣', '#BC7048']]),
];

// Her dünyanın güçlü hayvanı (numaralar: powers.js)
export const POWERS = [{ L: 2, type: 'hop' }, { L: 3, type: 'fetch' }, { L: 2, type: 'grow' }, { L: 3, type: 'pull' }];

// Düşebilecek hayvan havuzları (ortalama "civciv değeri": P0=1, P1=1.33, P2=2, P3=2.8)
const P0 = [0], P1 = [0, 0, 1], P2 = [0, 0, 1, 1, 2], P3 = [0, 0, 0, 1, 1, 2, 2, 3], P4 = [0, 0, 1, 1, 2, 2, 3];

// Engel (sabit kazık) dizilimleri
const PEG_A = [{ x: 200, y: 430, r: 14 }];
// Hareketli engeller: yavaş ve öngörülebilir. slide: rayda sağa-sola, orbit: merkez etrafında daire.
// ax / rad: hareket genişliği (px), period: bir tur süresi (sn)
const PEG_SLIDE = [{ x: 200, y: 420, r: 14, move: { type: 'slide', ax: 90, period: 5 } }];
const PEG_FINAL = [{ x: 200, y: 380, r: 13, move: { type: 'slide', ax: 60, period: 4.5 } },
                   { x: 115, y: 470, r: 12 }, { x: 285, y: 470, r: 12 }];

// Engelin t anındaki konumu ve hızı
export function pegAt(p, t) {
  if (!p.move) return { x: p.x, y: p.y, vx: 0, vy: 0, r: p.r };
  const w = Math.PI * 2 / p.move.period, a = w * t + (p.move.phase || 0);
  if (p.move.type === 'slide')
    return { x: p.x + p.move.ax * Math.sin(a), y: p.y, vx: p.move.ax * w * Math.cos(a), vy: 0, r: p.r };
  if (p.move.type === 'bob')                    // aşağı-yukarı
    return { x: p.x, y: p.y + p.move.ay * Math.sin(a), vx: 0, vy: p.move.ay * w * Math.cos(a), r: p.r };
  const R = p.move.rad;
  return { x: p.x + R * Math.cos(a), y: p.y + R * Math.sin(a), vx: -R * w * Math.sin(a), vy: R * w * Math.cos(a), r: p.r };
}

// Balondaki hayvan: yerinde durur, üstüne aynısı bırakılınca kurtulur. Ortadan yağdıran ona değemez.
const cage = (x, y, L, move) => ({ x, y, L, ...(move && { move }) });
const sway = (ax, period, phase = 0) => ({ type: 'slide', ax, period, phase });
const bob = (ay, period, phase = 0) => ({ type: 'bob', ay, period, phase });
const spin = (rad, period, phase = 0) => ({ type: 'orbit', rad, period, phase });

// Kabı bölen çitler: x, tepesinin yüksekliği
const FENCE = [{ x: 200, top: 340 }], FENCE_LOW = [{ x: 200, top: 420 }], FENCE_2 = [{ x: 200, top: 340 }, { x: 300, top: 440 }];

// Bölümler. Zorluk "testere dişi": 2-3 bölüm zorlaşır, 1 bölüm nefes aldırır.
// Kural: hedef ya "şu hayvanı yap" ya da "balonları kurtar"dır, ikisi aynı bölümde karışmaz. Balon 40 bölümün 7'sinde var.
// Nişanı "tam isabet" ödüllendirir: her atış cost kadar süre yer, doğrudan eşine değen atış bunu fazlasıyla geri verir.
// Süreler ölçümle ayarlandı: SIM_AYAR=1 node tests/sim.mjs
// L/n: yapılacak hayvan, goals: karışık hedef, cages: balondakiler, start: hazır bekleyenler [x, seviye], time: saniye,
// cost: her atışın süreden yediği saniye, w: kap genişliği, pegs: engeller, fences: çitler, k: hayvan büyüklüğü
export const STAGES = [
  // --- Dünya 1: Çiftlik (tavşan zıplatır) ---
  { time: 30, L: 1, n: 1, pool: P0 },   // 1  öğretici: birleştir
  { time: 30, L: 2, n: 1, pool: P0, cost: 1 },   // 2  tavşanla tanışma
  { time: 24, L: 2, n: 2, pool: P1, cost: 3 },   // 3
  { time: 25, L: 3, n: 1, pool: P1, cost: 2 },   // 4  kediyle tanışma
  { time: 28, L: 3, n: 1, pool: P2, cost: 4 },   // 5
  { time: 24, pool: P0, cost: 1, cages: [cage(100, 400, 0), cage(300, 400, 0)] },   // 6  balonla tanışma
  { time: 28, L: 3, n: 1, pool: P1, cost: 3, fences: FENCE_LOW },   // 7  çitle tanışma
  { time: 32, L: 3, n: 2, pool: P2, cost: 3 },   // 8
  { time: 25, L: 3, n: 1, pool: P1, cost: 4, start: [[45, 2], [350, 1]] },   // 9  nefes: hazır bekleyenler
  { time: 34, L: 4, n: 1, pool: P2, cost: 3 },   // 10  dünya sonu
  // --- Dünya 2: Orman (maymun eşleri buluşturur) ---
  { time: 28, L: 2, n: 1, pool: P1, cost: 2 },   // 11  nefes: yeni zincir
  { time: 40, L: 3, n: 1, pool: P1, cost: 4, pegs: PEG_A },   // 12  maymunla tanışma
  { time: 33, L: 3, n: 2, pool: P2, cost: 4 },   // 13
  { time: 24, pool: P1, cost: 2, cages: [cage(95, 380, 1, sway(35, 6)), cage(305, 380, 0)] },   // 14  sallanan balon
  { time: 30, L: 4, n: 1, pool: P3, cost: 3 },   // 15  nefes, pandayla tanışma
  { time: 40, L: 4, n: 1, pool: P2, cost: 4, fences: FENCE },   // 16
  { time: 33, L: 3, n: 2, pool: P2, cost: 4, w: 320 },   // 17
  { time: 44, L: 4, n: 1, pool: P2, cost: 4, pegs: PEG_SLIDE },   // 18  hareketli engel
  { time: 30, pool: P1, cost: 2, cages: [cage(95, 340, 0), cage(305, 340, 1), cage(305, 480, 0)] },   // 19  nefes: alttaki saklı
  { time: 51, L: 5, n: 1, pool: P3, cost: 4 },   // 20  dünya sonu, kaplan
  // --- Dünya 3: Okyanus (yengeç küçükleri büyütür) ---
  { time: 28, L: 2, n: 1, pool: P1, cost: 2 },   // 21  nefes: yeni zincir
  { time: 20, L: 3, n: 1, pool: P2, cost: 3, fences: FENCE_LOW },   // 22
  { time: 38, L: 4, n: 1, pool: P2, cost: 5, start: [[50, 3], [350, 2]] },   // 23
  { time: 24, pool: P2, cost: 3, cages: [cage(95, 350, 2, bob(45, 6)), cage(305, 350, 1, bob(45, 6, 3))] },   // 24  inip çıkan balonlar
  { time: 35, L: 4, n: 1, pool: P3, cost: 4 },   // 25  nefes, ahtapotla tanışma
  { time: 44, goals: [{ L: 3, n: 1 }, { L: 4, n: 1 }], pool: P2, cost: 4 },   // 26
  { time: 64, L: 4, n: 1, pool: P2, cost: 5, fences: FENCE_2 },   // 27  iki çit
  { time: 68, L: 5, n: 1, pool: P4, cost: 5 },   // 28  yunusla tanışma
  { time: 24, pool: P1, cost: 2, cages: [cage(95, 360, 1, bob(40, 6)), cage(305, 360, 1)] },   // 29  nefes
  { time: 80, L: 5, n: 1, pool: P3, cost: 4, pegs: PEG_FINAL },   // 30  dünya sonu
  // --- Dünya 4: Kutup gecesi (kurt küçükleri çağırır). Usta oyuncu için: burada kaybetmek normal ---
  { time: 27, L: 3, n: 1, pool: P1, cost: 3 },   // 31  nefes: yeni zincir
  { time: 44, L: 4, n: 1, pool: P2, cost: 4, fences: FENCE },   // 32
  { time: 39, L: 3, n: 3, pool: P2, cost: 4, w: 330 },   // 33
  { time: 26, pool: P2, cost: 3, cages: [cage(100, 350, 2, spin(30, 6)), cage(300, 350, 1, spin(30, 6, 3))] },   // 34  dönen balonlar
  { time: 36, L: 4, n: 1, pool: P3, cost: 4 },   // 35  nefes, geyikle tanışma
  { time: 62, L: 4, n: 2, pool: P3, cost: 4, fences: FENCE },   // 36
  { time: 85, L: 5, n: 1, pool: P4, cost: 5, pegs: PEG_SLIDE },   // 37
  { time: 35, pool: P2, cost: 4, pegs: PEG_SLIDE, cages: [cage(90, 300, 2, sway(25, 5)), cage(310, 300, 1, spin(25, 6)), cage(310, 480, 2)] },   // 38
  { time: 38, L: 4, n: 1, pool: P2, cost: 5, start: [[50, 3], [350, 3]], fences: FENCE_LOW },   // 39  nefes
  { time: 101, L: 6, n: 1, pool: P4, cost: 4 },   // 40  oyunun sonu
];
// items: ekranda gösterilen hedefler (yapılacak hayvanlar + balondan kurtarılacaklar)
export function prepStage(s) {
  if (!s.goals) s.goals = s.L === undefined ? [] : [{ L: s.L, n: s.n }];
  const byL = {};
  if (s.L === undefined && !s.goals.length && !s.cages) throw new Error('hedefsiz bölüm');
  for (const c of s.cages || []) byL[c.L] = (byL[c.L] || 0) + 1;
  s.items = [...s.goals, ...Object.keys(byL).map((L) => ({ L: +L, n: byL[L], cage: true }))];
}
STAGES.forEach(prepStage);

// Sonsuz mod: süre ve hedef yok, kap dolana kadar puan toplanır. Havuz, atış sayısı arttıkça büyür: [atıştan itibaren, havuz]
export const ENDLESS = { endless: true, time: Infinity, pool: P1, items: [], goals: [], pools: [[0, P1], [12, P2], [40, P4]] };
export const ENDLESS_AT = 5;                      // bu kadar bölüm geçilince açılır

// Dünyalar: haritada ve oyunda renkler, tabelada gösterilen hayvanlar
// tint: manzaranın üstüne çarpılan ışık [üst, alt] (günün saati hissi)
export const WORLDS = [
  { ground: '#8DBB62', dark: '#769F4C', sky: ['#6DB3E8', '#FFE3B0'], tint: ['#FFFFFF', '#FFDDA3'],                         // Çiftlik: altın saat
    rim: ['#B9814F', '#74492A'], animals: [0, 1, 2] },
  { ground: '#3F8A58', dark: '#2F6B45', sky: ['#4E9C9E', '#CFE8C0'], tint: ['#B4D3D6', '#8FB894'],                         // Orman: sisli alacakaranlık
    rim: ['#5D9455', '#2F5C31'], animals: [0, 1, 2] },
  { ground: '#3E93BF', dark: '#2C6E96', sky: ['#4FA3D9', '#A8DCEF'], tint: ['#E6F5FF', '#A9C8E6'],                         // Okyanus: derin su
    rim: ['#D9B36C', '#8F6A2E'], animals: [0, 1, 2], hills: ['#D9BC7A', '#E6D096'], bubbles: true },   // kum zemin, bulut yerine baloncuk
  { ground: '#5A6CA6', dark: '#44538A', sky: ['#1C2A57', '#5B6FB0'],                                                        // Kutup gecesi
    rim: ['#8FA6D6', '#3E4F85'], animals: [0, 1, 2], hills: ['#C9D6EE', '#E3EBF8'], snow: true },
];
export const worldOf = (i) => Math.min(WORLDS.length - 1, Math.floor(i / 10));
