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
// Kural: hedef ya "şu hayvanı yap" ya da "balonları kurtar"dır, ikisi aynı bölümde karışmaz.
// Süre yok, atış hakkı (moves) var. Nişanı "tam isabet" ödüllendirir: doğrudan eşine değen atışın hakkı geri gelir.
// Haklar ölçümle ayarlandı: SIM_AYAR=1 node tests/sim.mjs
// id: kayıttaki yeri. HİÇ DEĞİŞMEZ; araya giren yeni bölüm en büyük id'den sonrakini alır (yoksa yıldızlar karışır).
// L/n: yapılacak hayvan, goals: karışık hedef, cages: balondakiler, start: hazır bekleyenler [x, seviye], moves: atış hakkı,
// w: kap genişliği, pegs: engeller, rocks: fosil kayalar, fences: çitler, k: hayvan büyüklüğü
export const STAGES = [
  // --- Dünya 1: Çiftlik (tavşan zıplatır) ---
  { id: 0, moves: 5, L: 1, n: 1, pool: P0 },   // 1  öğretici: birleştir
  { id: 1, moves: 8, L: 2, n: 1, pool: P0 },   // 2  tavşanla tanışma
  { id: 2, moves: 7, L: 2, n: 2, pool: P1 },   // 3
  { id: 3, moves: 9, L: 3, n: 1, pool: P1 },   // 4  kediyle tanışma
  { id: 60, moves: 5, L: 3, n: 1, pool: P1, start: [[60, 2], [340, 2]] },   // 5  iki tavşan hazır bekler
  { id: 4, moves: 8, L: 3, n: 2, pool: P2 },   // 6
  { id: 5, moves: 4, pool: P0, cages: [cage(100, 400, 0), cage(300, 400, 0)] },   // 7  balonla tanışma
  { id: 61, moves: 8, L: 2, n: 3, pool: P1 },   // 8
  { id: 6, moves: 8, L: 3, n: 1, pool: P1, fences: FENCE_LOW },   // 9  çitle tanışma
  { id: 62, moves: 5, pool: P1, cages: [cage(95, 330, 0), cage(305, 330, 1), cage(200, 470, 0)] },   // 10  üç balon
  { id: 7, moves: 8, L: 3, n: 2, pool: P2 },   // 11
  { id: 8, moves: 6, L: 3, n: 1, pool: P1, start: [[45, 2], [350, 1]] },   // 12  nefes: hazır bekleyenler
  { id: 63, moves: 9, L: 3, n: 2, pool: P2, fences: FENCE_LOW },   // 13
  { id: 64, moves: 9, L: 3, n: 2, pool: P2, pegs: PEG_A },   // 14  kazıkla tanışma
  { id: 65, moves: 7, pool: P1, cages: [cage(95, 400, 1, sway(30, 6)), cage(305, 400, 1)] },   // 15  sallanan balon
  { id: 9, moves: 11, L: 4, n: 1, pool: P2 },   // 16  dünya sonu
  // --- Dünya 2: Orman (maymun eşleri buluşturur) ---
  { id: 10, moves: 8, L: 2, n: 3, pool: P1 },   // 17  nefes: yeni zincir
  { id: 11, moves: 10, L: 3, n: 1, pool: P1, pegs: PEG_A },   // 18  maymunla tanışma
  { id: 66, moves: 10, L: 3, n: 2, pool: P1, rocks: [rock(200, 573, 1)] },   // 19  fosille tanışma
  { id: 12, moves: 8, L: 3, n: 2, pool: P2 },   // 20
  { id: 13, moves: 5, pool: P1, cages: [cage(95, 380, 1, sway(35, 6)), cage(305, 380, 0)] },   // 21  sallanan balon
  { id: 67, moves: 11, L: 3, n: 3, pool: P2, fences: FENCE_LOW },   // 22
  { id: 14, moves: 10, L: 4, n: 2, pool: P3 },   // 23  nefes, pandayla tanışma
  { id: 15, moves: 12, L: 4, n: 1, pool: P2, fences: FENCE },   // 24
  { id: 68, moves: 5, pool: P2, cages: [cage(90, 350, 2), cage(310, 350, 1, bob(40, 6)), cage(200, 480, 0)] },   // 25
  { id: 16, moves: 10, L: 3, n: 3, pool: P2, w: 320 },   // 26
  { id: 69, moves: 12, L: 4, n: 2, pool: P3, pegs: PEG_A },   // 27
  { id: 17, moves: 11, L: 4, n: 1, pool: P2, pegs: PEG_SLIDE },   // 28  hareketli engel
  { id: 18, moves: 6, pool: P1, cages: [cage(95, 340, 0), cage(305, 340, 1), cage(305, 480, 0)] },   // 29  nefes: alttaki saklı
  { id: 70, moves: 10, L: 4, n: 1, pool: P2, w: 320, rocks: [rock(200, 573, 2)] },   // 30
  { id: 71, moves: 11, L: 4, n: 2, pool: P2, start: [[50, 2], [350, 3]] },   // 31  nefes
  { id: 19, moves: 12, L: 5, n: 1, pool: P3 },   // 32  dünya sonu, kaplan
  // --- Dünya 3: Okyanus (yengeç küçükleri büyütür) ---
  { id: 20, moves: 7, L: 2, n: 3, pool: P1 },   // 33  nefes: yeni zincir
  { id: 21, moves: 6, L: 3, n: 1, pool: P2, fences: FENCE_LOW },   // 34
  { id: 72, moves: 10, L: 3, n: 2, pool: P1, pegs: [drum(200, 480)] },   // 35  davulla tanışma
  { id: 22, moves: 8, L: 4, n: 1, pool: P2, start: [[50, 3], [350, 2]] },   // 36
  { id: 23, moves: 5, pool: P2, cages: [cage(95, 350, 2, bob(45, 6)), cage(305, 350, 1, bob(45, 6, 3))] },   // 37  inip çıkan balonlar
  { id: 73, moves: 12, L: 4, n: 1, pool: P2, pegs: [{ x: 115, y: 430, r: 13 }, { x: 285, y: 430, r: 13 }] },   // 38
  { id: 24, moves: 11, L: 4, n: 2, pool: P3 },   // 39  nefes, ahtapotla tanışma
  { id: 25, moves: 11, goals: [{ L: 3, n: 1 }, { L: 4, n: 1 }], pool: P2 },   // 40
  { id: 74, moves: 11, L: 4, n: 2, pool: P3, rocks: [rock(100, 573, 2), rock(300, 573, 2)] },   // 41
  { id: 26, moves: 13, L: 4, n: 1, pool: P2, fences: FENCE_2 },   // 42  iki çit
  { id: 75, moves: 6, pool: P2, cages: [cage(90, 320, 1, sway(20, 5)), cage(310, 320, 2), cage(200, 450, 1, bob(35, 6))] },   // 43
  { id: 27, moves: 13, L: 5, n: 1, pool: P4 },   // 44  yunusla tanışma
  { id: 28, moves: 7, pool: P1, cages: [cage(95, 360, 1, bob(40, 6)), cage(305, 360, 1)] },   // 45  nefes
  { id: 76, moves: 17, L: 4, n: 2, pool: P2, fences: FENCE_LOW },   // 46
  { id: 77, moves: 16, L: 5, n: 1, pool: P4, pegs: [drum(200, 430)] },   // 47
  { id: 78, moves: 10, pool: P1, rocks: [rock(95, 330, 1)], cages: [cage(95, 450, 1), cage(305, 450, 1)] },   // 48  kayanın altındaki balon
  { id: 29, moves: 19, L: 5, n: 1, pool: P3, pegs: PEG_FINAL },   // 49  dünya sonu
  // --- Dünya 4: Kutup gecesi (kurt küçükleri çağırır). Usta oyuncu için: burada kaybetmek normal ---
  { id: 30, moves: 11, L: 3, n: 2, pool: P1 },   // 50  nefes: yeni zincir
  { id: 31, moves: 12, L: 4, n: 1, pool: P2, fences: FENCE },   // 51
  { id: 79, moves: 11, L: 3, n: 3, pool: P2, pegs: PEG_A },   // 52
  { id: 32, moves: 10, L: 3, n: 3, pool: P2, w: 330 },   // 53
  { id: 33, moves: 5, pool: P2, cages: [cage(100, 350, 2, spin(30, 6)), cage(300, 350, 1, spin(30, 6, 3))] },   // 54  dönen balonlar
  { id: 80, moves: 16, L: 4, n: 2, pool: P2, rocks: [rock(200, 573, 2)] },   // 55
  { id: 34, moves: 12, L: 4, n: 2, pool: P3 },   // 56  nefes, geyikle tanışma
  { id: 35, moves: 14, L: 4, n: 2, pool: P3, fences: FENCE },   // 57
  { id: 81, moves: 13, L: 5, n: 1, pool: P4, w: 330 },   // 58
  { id: 36, moves: 16, L: 5, n: 1, pool: P4, pegs: PEG_SLIDE },   // 59
  { id: 82, moves: 9, pool: P2, pegs: [drum(200, 470)], cages: [cage(90, 360, 2, bob(40, 6)), cage(310, 360, 2, bob(40, 6, 3))] },   // 60
  { id: 37, moves: 6, pool: P2, pegs: PEG_SLIDE, cages: [cage(90, 300, 2, sway(25, 5)), cage(310, 300, 1, spin(25, 6)), cage(310, 480, 2)] },   // 61
  { id: 38, moves: 14, L: 4, n: 2, pool: P2, start: [[50, 3], [350, 3]], fences: FENCE_LOW },   // 62  nefes
  { id: 83, moves: 15, L: 4, n: 3, pool: P3 },   // 63  nefes
  { id: 84, moves: 18, L: 5, n: 1, pool: P4, fences: FENCE_2 },   // 64
  { id: 85, moves: 18, L: 4, n: 2, pool: P2, pegs: PEG_FINAL },   // 65
  { id: 39, moves: 29, L: 6, n: 1, pool: P4 },   // 66  dünya sonu
  // --- Dünya 5: Safari (mirket yerden bir küçük çıkarır; davul zıplatır) ---
  { id: 40, moves: 7, L: 2, n: 3, pool: P1 },   // 67  nefes: yeni zincir, mirketle tanışma
  { id: 41, moves: 10, L: 3, n: 2, pool: P1, pegs: [drum(200, 470)] },   // 68
  { id: 86, moves: 8, L: 3, n: 2, pool: P2, pegs: [drum(110, 460), drum(290, 460)] },   // 69
  { id: 42, moves: 9, L: 3, n: 3, pool: P2 },   // 70
  { id: 43, moves: 5, pool: P1, pegs: [drum(200, 480)], cages: [cage(85, 330, 1, bob(35, 6)), cage(315, 330, 1, bob(35, 6, 3))] },   // 71
  { id: 87, moves: 16, L: 4, n: 2, pool: P2, pegs: [drum(200, 440, sway(80, 5))] },   // 72  gezen davul
  { id: 44, moves: 11, L: 4, n: 2, pool: P3 },   // 73  nefes, flamingoyla tanışma
  { id: 45, moves: 11, L: 4, n: 1, pool: P2, pegs: [drum(120, 450), drum(280, 450)] },   // 74  iki davul
  { id: 88, moves: 12, L: 5, n: 1, pool: P3, rocks: [rock(120, 573, 3), rock(280, 573, 2)] },   // 75
  { id: 46, moves: 16, L: 5, n: 1, pool: P4, fences: FENCE_LOW },   // 76  aslanla tanışma
  { id: 89, moves: 5, pool: P1, fences: FENCE_LOW, cages: [cage(90, 350, 1, sway(20, 5)), cage(310, 350, 0, bob(35, 6)), cage(310, 490, 1)] },   // 77
  { id: 47, moves: 7, pool: P2, pegs: [drum(200, 440, sway(60, 5))], cages: [cage(85, 320, 2), cage(315, 320, 1, sway(20, 5)), cage(315, 490, 1)] },   // 78  gezen davul
  { id: 48, moves: 10, L: 4, n: 2, pool: P2, start: [[50, 3], [350, 3]] },   // 79  nefes
  { id: 90, moves: 15, L: 4, n: 3, pool: P3, w: 340 },   // 80  nefes
  { id: 91, moves: 20, L: 5, n: 1, pool: P4, pegs: [drum(200, 400), { x: 115, y: 490, r: 12 }, { x: 285, y: 490, r: 12 }] },   // 81
  { id: 92, moves: 10, L: 4, n: 2, pool: P2, start: [[50, 2], [200, 3], [350, 2]] },   // 82
  { id: 49, moves: 34, L: 6, n: 1, pool: P4, pegs: [drum(200, 470)] },   // 83  dünya sonu
  // --- Dünya 6: Dinozorlar (pterodaktil eline bir arkadaşını getirir; fosil kayalar) ---
  { id: 50, moves: 10, L: 2, n: 4, pool: P1 },   // 84  nefes: yeni zincir, pterodaktille tanışma
  { id: 51, moves: 7, L: 3, n: 2, pool: P1, rocks: [rock(200, 573, 2)] },   // 85
  { id: 93, moves: 9, L: 3, n: 3, pool: P2, rocks: [rock(100, 573, 1), rock(300, 573, 1)] },   // 86
  { id: 52, moves: 8, L: 3, n: 3, pool: P2, w: 330 },   // 87
  { id: 53, moves: 10, pool: P1, rocks: [rock(95, 330, 1)], cages: [cage(95, 450, 1), cage(305, 360, 1, bob(35, 6))] },   // 88
  { id: 94, moves: 15, L: 4, n: 2, pool: P2, pegs: [drum(200, 480)] },   // 89
  { id: 54, moves: 11, L: 4, n: 2, pool: P3 },   // 90  nefes, stegoyla tanışma
  { id: 55, moves: 16, L: 4, n: 2, pool: P2, rocks: [rock(100, 573, 2), rock(300, 573, 2)], fences: FENCE_LOW },   // 91
  { id: 95, moves: 13, pool: P2, rocks: [rock(80, 320, 1)], cages: [cage(125, 460, 1), cage(310, 330, 2, spin(25, 6)), cage(300, 480, 1)] },   // 92
  { id: 56, moves: 15, L: 5, n: 1, pool: P4, pegs: PEG_SLIDE },   // 93  T-rex ile tanışma
  { id: 96, moves: 14, L: 5, n: 1, pool: P3, w: 330 },   // 94
  { id: 57, moves: 12, pool: P2, rocks: [rock(200, 420, 1)], cages: [cage(90, 330, 2, sway(20, 5)), cage(310, 330, 1, spin(25, 6)), cage(200, 520, 1)] },   // 95
  { id: 58, moves: 9, L: 4, n: 2, pool: P2, start: [[50, 3], [350, 3]], rocks: [rock(200, 573, 2)] },   // 96  nefes
  { id: 97, moves: 12, L: 4, n: 3, pool: P3, rocks: [rock(200, 573, 3)] },   // 97  nefes
  { id: 98, moves: 17, L: 5, n: 1, pool: P4, pegs: PEG_FINAL },   // 98
  { id: 99, moves: 21, L: 5, n: 2, pool: P4, fences: FENCE_LOW },   // 99
  { id: 59, moves: 23, L: 6, n: 1, pool: P4, rocks: [rock(120, 573, 3), rock(280, 573, 3)] },   // 100  oyunun sonu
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
// Dünyaların bölüm sayıları ve ilk bölümleri
const COUNTS = [16, 16, 17, 17, 17, 17];
export const firstOf = (k) => COUNTS.slice(0, k).reduce((a, n) => a + n, 0);
export const worldOf = (i) => { let k = 0; while (k < WORLDS.length - 1 && i >= firstOf(k + 1)) k++; return k; };
