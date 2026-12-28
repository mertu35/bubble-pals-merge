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

// Bölümler. Zorluk "testere dişi": 2-3 bölüm zorlaşır, 1 bölüm nefes aldırır.
// Yeni bir şey (balon, hayvan, engel) her zaman rahat bir bölümde tanıtılır.
// Ayar: node tests/sim.mjs  (kaydırmadan oynayan 3. bölümden sonra geçememeli)
// L/n: yapılacak hayvan, goals: karışık hedef, cages: balondakiler, time: saniye,
// cost: her atışın süreden yediği saniye, w: kap genişliği, pegs: engeller, k: hayvan büyüklüğü
export const STAGES = [
  // --- Dünya 1: Çiftlik ---
  { L: 1, n: 1, time: 30, pool: P0 },                                              // 1  öğretici: birleştir
  { time: 30, pool: P0, cages: [cage(105, 400, 0)] },                              // 2  öğretici: balon
  { time: 30, pool: P0, cages: [cage(100, 360, 0), cage(300, 440, 0)] },           // 3  iki yana da git
  { time: 28, pool: P1, cages: [cage(100, 420, 1), cage(300, 340, 0)] },           // 4  doğru hayvanı bekle
  { L: 2, n: 1, time: 30, pool: P1, cages: [cage(300, 380, 1)] },                  // 5
  { time: 30, pool: P1, cost: 0.5, cages: [cage(95, 330, 0), cage(200, 420, 1), cage(305, 330, 0)] },   // 6
  { L: 3, n: 1, time: 45, pool: P2, cost: 0.5, cages: [cage(100, 400, 1)] },       // 7  nefes, kediyle tanışma
  { time: 42, pool: P2, cost: 1, cages: [cage(100, 340, 2), cage(300, 340, 1)] },  // 8
  { time: 46, pool: P2, cost: 1, cages: [cage(100, 320, 0), cage(100, 450, 1), cage(300, 380, 2)] },    // 9  alttaki saklı
  { L: 3, n: 1, time: 48, pool: P2, cost: 1.5, cages: [cage(95, 340, 2), cage(305, 340, 2)] },            // 10 dünya sonu
  // --- Dünya 2: Orman (yeni zincir) ---
  { L: 1, n: 1, time: 34, pool: P0, cost: 0.5, cages: [cage(100, 380, 0), cage(300, 380, 0)] },         // 11 nefes: yeni zincir
  { time: 38, pool: P1, cost: 1, cages: [cage(90, 380, 1, sway(35, 6)), cage(310, 380, 0)] },        // 12 sallanan balonla tanışma
  { L: 3, n: 1, time: 45, pool: P2, cost: 1, cages: [cage(100, 340, 1), cage(300, 420, 0)] },           // 13 maymunla tanışma
  { time: 48, pool: P2, cost: 1.5, pegs: PEG_A, cages: [cage(95, 320, 2), cage(305, 320, 1), cage(305, 450, 0)] },  // 14
  { L: 4, n: 1, time: 58, pool: P3, cost: 1, cages: [cage(100, 360, 2)] },         // 15 nefes, pandayla tanışma
  { time: 52, pool: P2, cost: 1.5, cages: [cage(90, 330, 2, sway(35, 6)), cage(310, 420, 1, sway(35, 6, 3))] },  // 16
  { L: 3, n: 1, time: 50, pool: P2, cost: 1.5, w: 320, cages: [cage(105, 340, 2), cage(295, 340, 1), cage(295, 460, 2)] }, // 17
  { L: 5, n: 1, time: 90, pool: P3, cost: 1.5, cages: [cage(90, 320, 3)] },        // 18 kaplanla tanışma
  { L: 4, n: 1, time: 60, pool: P3, cost: 1, pegs: PEG_SLIDE, cages: [cage(95, 320, 1), cage(305, 320, 2)] },     // 19 nefes
  { L: 4, n: 1, time: 88, pool: P3, cost: 2, pegs: PEG_FINAL,
    cages: [cage(80, 300, 3), cage(320, 300, 2, sway(20, 7)), cage(320, 420, 1)] },                   // 20 dünya sonu
  // --- Dünya 3: Okyanus (yeni zincir; balonlar suda inip çıkar) ---
  { L: 1, n: 1, time: 34, pool: P0, cost: 0.5, cages: [cage(100, 380, 0, bob(35, 6))] },                // 21 nefes: inip çıkan balon
  { time: 34, pool: P1, cost: 1, cages: [cage(95, 360, 1, bob(45, 6)), cage(305, 360, 0, bob(45, 6, 3))] },   // 22
  { L: 3, n: 1, time: 48, pool: P2, cost: 1.5, cages: [cage(100, 340, 2), cage(300, 400, 1, bob(40, 6))] },   // 23
  { time: 66, pool: P2, cost: 1.5, cages: [cage(95, 310, 2), cage(305, 310, 1), cage(95, 450, 0), cage(305, 450, 1)] },   // 24 dört balon
  { L: 4, n: 1, time: 58, pool: P3, cost: 1, cages: [cage(100, 360, 1, bob(40, 6))] },                  // 25 nefes, ahtapotla tanışma
  { time: 62, pool: P2, cost: 1.5, pegs: PEG_A, cages: [cage(90, 320, 2, sway(30, 6)), cage(310, 360, 2, bob(45, 6)), cage(90, 460, 0)] },  // 26
  { L: 4, n: 1, time: 72, pool: P4, cost: 2, w: 330, cages: [cage(100, 320, 3), cage(300, 330, 1, bob(35, 6))] },   // 27
  { L: 5, n: 1, time: 92, pool: P4, cost: 2, cages: [cage(90, 310, 3), cage(310, 330, 2, bob(35, 6))] },  // 28 yunusla tanışma
  { L: 4, n: 1, time: 58, pool: P3, cost: 1, pegs: PEG_SLIDE, cages: [cage(95, 320, 0), cage(305, 320, 1, bob(30, 6))] },   // 29 nefes
  { L: 4, n: 1, time: 96, pool: P4, cost: 2, pegs: PEG_FINAL,
    cages: [cage(80, 300, 3), cage(320, 300, 2, bob(25, 7)), cage(320, 440, 1)] },                    // 30 dünya sonu
  // --- Dünya 4: Kutup gecesi (yeni zincir; balonlar daire çizer). Usta oyuncu için: burada kaybetmek normal ---
  { L: 1, n: 1, time: 32, pool: P0, cost: 1, cages: [cage(100, 380, 0, spin(30, 7))] },                 // 31 nefes: dönen balon
  { time: 36, pool: P1, cost: 1.5, cages: [cage(100, 350, 1, spin(32, 6)), cage(300, 400, 0, spin(32, 6, 3))] },   // 32
  { L: 3, n: 1, time: 43, pool: P2, cost: 2, w: 330, cages: [cage(110, 340, 2), cage(290, 400, 1, spin(28, 6))] },   // 33
  { time: 60, pool: P2, cost: 2, pegs: PEG_SLIDE, cages: [cage(95, 300, 2, spin(25, 6)), cage(305, 300, 2, bob(30, 6)), cage(305, 480, 1)] },   // 34
  { L: 4, n: 1, time: 62, pool: P3, cost: 1.5, cages: [cage(100, 350, 2, spin(30, 7)), cage(310, 400, 0)] },               // 35 nefes, geyikle tanışma
  { time: 70, pool: P2, cost: 2, cages: [cage(90, 300, 2, sway(30, 5)), cage(310, 300, 1, spin(28, 5)), cage(90, 460, 1), cage(310, 460, 2)] },   // 36
  { L: 4, n: 1, time: 66, pool: P4, cost: 2, w: 340, pegs: PEG_SLIDE, cages: [cage(110, 310, 3), cage(290, 340, 2, bob(40, 5))] },   // 37
  { L: 5, n: 1, time: 86, pool: P4, cost: 2, cages: [cage(90, 310, 3, spin(20, 6)), cage(310, 330, 2, spin(30, 6, 3))] },   // 38
  { L: 4, n: 1, time: 62, pool: P3, cost: 1.5, pegs: PEG_SLIDE, cages: [cage(95, 320, 1, spin(28, 6)), cage(305, 320, 1)] },   // 39 nefes
  { L: 5, n: 1, time: 108, pool: P4, cost: 2.5, pegs: PEG_FINAL,
    cages: [cage(80, 300, 3), cage(320, 300, 3, bob(25, 6)), cage(320, 440, 1)] },                    // 40 oyunun sonu
];
// items: ekranda gösterilen hedefler (yapılacak hayvanlar + balondan kurtarılacaklar)
export function prepStage(s) {
  if (!s.goals) s.goals = s.L === undefined ? [] : [{ L: s.L, n: s.n }];
  const byL = {};
  for (const c of s.cages || []) byL[c.L] = (byL[c.L] || 0) + 1;
  s.items = [...s.goals, ...Object.keys(byL).map((L) => ({ L: +L, n: byL[L], cage: true }))];
}
STAGES.forEach(prepStage);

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
