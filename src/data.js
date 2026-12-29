// Oyun içeriği: hayvan zincirleri, engeller, bölümler, dünyalar

import { SIZES } from './config.js';

const mk = (list) => list.map(([e, c], i) => ({ e, c, r: SIZES[i] }));

// Her dünyanın kendi zinciri. İki aynısı birleşince bir sonrakine dönüşür.
export const CHAINS = [
  mk([['🐣', '#FFE45C'], ['🐭', '#E4E2F0'], ['🐰', '#EDE4E0'], ['🐱', '#FFBE73'], ['🐶', '#D9B48F'],     // Çiftlik
      ['🐑', '#F4F1E8'], ['🐐', '#D8D2C4'], ['🦙', '#EBC79C'], ['🐴', '#C98F5E'], ['🐄', '#EDEDED']]),
  mk([['🐛', '#F3EC5E'], ['🐸', '#7ED957'], ['🦜', '#FF6B6B'], ['🐒', '#C9935F'], ['🐼', '#F2F7F7'],     // Orman
      ['🐯', '#FFB347'], ['🦓', '#E6E6E6'], ['🦒', '#F7D07A'], ['🦏', '#B9C2C9'], ['🐘', '#A9B7C6']]),
  mk([['🐟', '#7CC6FF'], ['🐠', '#FFA04D'], ['🦀', '#FF8A7A'], ['🐢', '#8EDB8E'], ['🐙', '#C584EE'],     // Okyanus
      ['🐬', '#8FD3FF'], ['🦭', '#C9D6DF'], ['🦈', '#A7BCCB'], ['🐋', '#6FA8DC'], ['🐳', '#7CCBFF']]),
  mk([['🐧', '#6F86BD'], ['🦊', '#F08A4B'], ['🦉', '#D9AE6B'], ['🐺', '#9DB0CE'], ['🦌', '#C07A50'],     // Kutup gecesi
      ['🐻', '#F0F5FA'], ['🐏', '#C2A78E'], ['🐆', '#DCE1EA'], ['🦬', '#9A6A4C'], ['🦣', '#BC7048']]),
  mk([['🦎', '#8EDB5A'], ['🦔', '#C08B6A'], ['🦡', '#EBC18A'], ['🐍', '#A286EA'], ['🦩', '#FF9DBD'],     // Safari (🦡 anahtarıyla mirket çizilir)
      ['🦁', '#FFC857'], ['🦍', '#8D93A8'], ['🐊', '#5DBB78'], ['🐪', '#E6B873'], ['🦛', '#B29AC4']]),
  mk([['yavru', '#8FE3D0'], ['raptor', '#FF9A56'], ['ptera', '#F47A98'], ['trike', '#5E9BE0'], ['stego', '#A7D94C'],     // Dinozorlar
      ['trex', '#E05252'], ['parazor', '#A56FE8'], ['anki', '#C79A62'], ['spino', '#3E97A8'], ['brakyo', '#7B8FE8']]),
];

// Her dünyanın güçlü hayvanı (numaralar: powers.js)
export const POWERS = [{ L: 2, type: 'hop' }, { L: 3, type: 'fetch' }, { L: 2, type: 'grow' }, { L: 3, type: 'pull' }, { L: 2, type: 'dig' }, { L: 2, type: 'bring' }];

// Düşebilecek hayvan havuzları (ortalama "civciv değeri": P0=1, P1=1.33, P2=2, P3=2.8)
const P0 = [0], P1 = [0, 0, 1], P2 = [0, 0, 1, 1, 2], P3 = [0, 0, 0, 1, 1, 2, 2, 3], P4 = [0, 0, 1, 1, 2, 2, 3];

// Engel (sabit kazık) dizilimleri
const PEG_A = [{ x: 200, y: 430, r: 14 }];
// Hareketli engeller: yavaş ve öngörülebilir. slide: rayda sağa-sola, orbit: merkez etrafında daire.
// ax / rad: hareket genişliği (px), period: bir tur süresi (sn)
const PEG_SLIDE = [{ x: 200, y: 420, r: 14, move: { type: 'slide', ax: 90, period: 5 } }];
const PEG_FINAL = [{ x: 200, y: 380, r: 13, move: { type: 'slide', ax: 60, period: 4.5 } },
                   { x: 115, y: 470, r: 12 }, { x: 285, y: 470, r: 12 }];
// Safari davulu: çarpan hayvanı zıplatır (sekerek eşine değen atış da tam isabettir)
const drum = (x, y, move) => ({ x, y, r: 24, drum: true, ...(move && { move }) });
// Fosil kaya: yerinde durur. Yanında iki kez birleşme olunca kırılır, içindeki hayvan (L) çıkar
const rock = (x, y, L, r = 27) => ({ x, y, r, L0: L });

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
// Kural: hedef ya "şu hayvanı yap" ya da "balonları kurtar"dır, ikisi aynı bölümde karışmaz. Balon 60 bölümün 11'inde var.
// Süre yok, atış hakkı (moves) var. Nişanı "tam isabet" ödüllendirir: doğrudan eşine değen atışın hakkı geri gelir.
// Haklar ölçümle ayarlandı: SIM_AYAR=1 node tests/sim.mjs
// L/n: yapılacak hayvan, goals: karışık hedef, cages: balondakiler, start: hazır bekleyenler [x, seviye], moves: atış hakkı,
// w: kap genişliği, pegs: engeller, rocks: fosil kayalar, fences: çitler, k: hayvan büyüklüğü
export const STAGES = [
  // --- Dünya 1: Çiftlik (tavşan zıplatır) ---
  { moves: 5, L: 1, n: 1, pool: P0 },   // 1  öğretici: birleştir
  { moves: 8, L: 2, n: 1, pool: P0 },   // 2  tavşanla tanışma
  { moves: 7, L: 2, n: 2, pool: P1 },   // 3
  { moves: 9, L: 3, n: 1, pool: P1 },   // 4  kediyle tanışma
  { moves: 8, L: 3, n: 2, pool: P2 },   // 5
  { moves: 4, pool: P0, cages: [cage(100, 400, 0), cage(300, 400, 0)] },   // 6  balonla tanışma
  { moves: 8, L: 3, n: 1, pool: P1, fences: FENCE_LOW },   // 7  çitle tanışma
  { moves: 8, L: 3, n: 2, pool: P2 },   // 8
  { moves: 6, L: 3, n: 1, pool: P1, start: [[45, 2], [350, 1]] },   // 9  nefes: hazır bekleyenler
  { moves: 11, L: 4, n: 1, pool: P2 },   // 10  dünya sonu
  // --- Dünya 2: Orman (maymun eşleri buluşturur) ---
  { moves: 8, L: 2, n: 3, pool: P1 },   // 11  nefes: yeni zincir
  { moves: 10, L: 3, n: 1, pool: P1, pegs: PEG_A },   // 12  maymunla tanışma
  { moves: 8, L: 3, n: 2, pool: P2 },   // 13
  { moves: 5, pool: P1, cages: [cage(95, 380, 1, sway(35, 6)), cage(305, 380, 0)] },   // 14  sallanan balon
  { moves: 10, L: 4, n: 2, pool: P3 },   // 15  nefes, pandayla tanışma
  { moves: 12, L: 4, n: 1, pool: P2, fences: FENCE },   // 16
  { moves: 10, L: 3, n: 3, pool: P2, w: 320 },   // 17
  { moves: 11, L: 4, n: 1, pool: P2, pegs: PEG_SLIDE },   // 18  hareketli engel
  { moves: 6, pool: P1, cages: [cage(95, 340, 0), cage(305, 340, 1), cage(305, 480, 0)] },   // 19  nefes: alttaki saklı
  { moves: 12, L: 5, n: 1, pool: P3 },   // 20  dünya sonu, kaplan
  // --- Dünya 3: Okyanus (yengeç küçükleri büyütür) ---
  { moves: 7, L: 2, n: 3, pool: P1 },   // 21  nefes: yeni zincir
  { moves: 6, L: 3, n: 1, pool: P2, fences: FENCE_LOW },   // 22
  { moves: 8, L: 4, n: 1, pool: P2, start: [[50, 3], [350, 2]] },   // 23
  { moves: 5, pool: P2, cages: [cage(95, 350, 2, bob(45, 6)), cage(305, 350, 1, bob(45, 6, 3))] },   // 24  inip çıkan balonlar
  { moves: 11, L: 4, n: 2, pool: P3 },   // 25  nefes, ahtapotla tanışma
  { moves: 11, goals: [{ L: 3, n: 1 }, { L: 4, n: 1 }], pool: P2 },   // 26
  { moves: 13, L: 4, n: 1, pool: P2, fences: FENCE_2 },   // 27  iki çit
  { moves: 13, L: 5, n: 1, pool: P4 },   // 28  yunusla tanışma
  { moves: 7, pool: P1, cages: [cage(95, 360, 1, bob(40, 6)), cage(305, 360, 1)] },   // 29  nefes
  { moves: 19, L: 5, n: 1, pool: P3, pegs: PEG_FINAL },   // 30  dünya sonu
  // --- Dünya 4: Kutup gecesi (kurt küçükleri çağırır). Usta oyuncu için: burada kaybetmek normal ---
  { moves: 11, L: 3, n: 2, pool: P1 },   // 31  nefes: yeni zincir
  { moves: 12, L: 4, n: 1, pool: P2, fences: FENCE },   // 32
  { moves: 10, L: 3, n: 3, pool: P2, w: 330 },   // 33
  { moves: 5, pool: P2, cages: [cage(100, 350, 2, spin(30, 6)), cage(300, 350, 1, spin(30, 6, 3))] },   // 34  dönen balonlar
  { moves: 12, L: 4, n: 2, pool: P3 },   // 35  nefes, geyikle tanışma
  { moves: 14, L: 4, n: 2, pool: P3, fences: FENCE },   // 36
  { moves: 16, L: 5, n: 1, pool: P4, pegs: PEG_SLIDE },   // 37
  { moves: 6, pool: P2, pegs: PEG_SLIDE, cages: [cage(90, 300, 2, sway(25, 5)), cage(310, 300, 1, spin(25, 6)), cage(310, 480, 2)] },   // 38
  { moves: 14, L: 4, n: 2, pool: P2, start: [[50, 3], [350, 3]], fences: FENCE_LOW },   // 39  nefes
  { moves: 29, L: 6, n: 1, pool: P4 },   // 40  dünya sonu
  // --- Dünya 5: Safari (mirket yerden bir küçük çıkarır; davul zıplatır) ---
  { moves: 7, L: 2, n: 3, pool: P1 },   // 41  nefes: yeni zincir, mirketle tanışma
  { moves: 10, L: 3, n: 2, pool: P1, pegs: [drum(200, 470)] },   // 42  davulla tanışma
  { moves: 9, L: 3, n: 3, pool: P2 },   // 43
  { moves: 5, pool: P1, pegs: [drum(200, 480)], cages: [cage(85, 330, 1, bob(35, 6)), cage(315, 330, 1, bob(35, 6, 3))] },   // 44
  { moves: 11, L: 4, n: 2, pool: P3 },   // 45  nefes, flamingoyla tanışma
  { moves: 11, L: 4, n: 1, pool: P2, pegs: [drum(120, 450), drum(280, 450)] },   // 46  iki davul
  { moves: 16, L: 5, n: 1, pool: P4, fences: FENCE_LOW },   // 47  aslanla tanışma
  { moves: 7, pool: P2, pegs: [drum(200, 440, sway(60, 5))], cages: [cage(85, 320, 2), cage(315, 320, 1, sway(20, 5)), cage(315, 490, 1)] },   // 48  gezen davul
  { moves: 10, L: 4, n: 2, pool: P2, start: [[50, 3], [350, 3]] },   // 49  nefes
  { moves: 34, L: 6, n: 1, pool: P4, pegs: [drum(200, 470)] },   // 50  dünya sonu
  // --- Dünya 6: Dinozorlar (pterodaktil eline bir arkadaşını getirir; fosil kayalar) ---
  { moves: 10, L: 2, n: 4, pool: P1 },   // 51  nefes: yeni zincir, pterodaktille tanışma
  { moves: 7, L: 3, n: 2, pool: P1, rocks: [rock(200, 573, 2)] },   // 52  fosille tanışma
  { moves: 8, L: 3, n: 3, pool: P2, w: 330 },   // 53
  { moves: 10, pool: P1, rocks: [rock(95, 330, 1)], cages: [cage(95, 450, 1), cage(305, 360, 1, bob(35, 6))] },   // 54  kayanın altındaki balon
  { moves: 11, L: 4, n: 2, pool: P3 },   // 55  nefes, stegoyla tanışma
  { moves: 16, L: 4, n: 2, pool: P2, rocks: [rock(100, 573, 2), rock(300, 573, 2)], fences: FENCE_LOW },   // 56
  { moves: 15, L: 5, n: 1, pool: P4, pegs: PEG_SLIDE },   // 57  T-rex ile tanışma
  { moves: 12, pool: P2, rocks: [rock(200, 420, 1)], cages: [cage(90, 330, 2, sway(20, 5)), cage(310, 330, 1, spin(25, 6)), cage(200, 520, 1)] },   // 58
  { moves: 9, L: 4, n: 2, pool: P2, start: [[50, 3], [350, 3]], rocks: [rock(200, 573, 2)] },   // 59  nefes
  { moves: 23, L: 6, n: 1, pool: P4, rocks: [rock(120, 573, 3), rock(280, 573, 3)] },   // 60  oyunun sonu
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
export const ENDLESS = { endless: true, moves: Infinity, pool: P1, items: [], goals: [], pools: [[0, P1], [12, P2], [40, P4]] };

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
  { ground: '#D8A64C', dark: '#B9832F', sky: ['#EE8250', '#FFE3A3'],                                                        // Safari: gün batımı
    rim: ['#A9643A', '#6B3A1E'], animals: [0, 1, 2] },
  { ground: '#8E6488', dark: '#6D4A6C', sky: ['#54468A', '#FFAE86'],                                                        // Dinozorlar: yanardağ akşamı
    rim: ['#8C6A9E', '#4A325C'], animals: [0, 1, 2], hills: ['#55784C', '#6A9158'] },
];
export const worldOf = (i) => Math.min(WORLDS.length - 1, Math.floor(i / 10));
