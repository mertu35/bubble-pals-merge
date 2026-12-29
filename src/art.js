// Kendi hayvan çizimlerimiz. Her çizim birim çemberde (yarıçap 1) yapılır; çarpışma çemberi = kafa.
// Kulak, boynuz, ibik çemberin biraz dışına taşabilir (en çok PAD kadar).
// Burada çizimi olmayan hayvan emojiyle gösterilir.

export const PAD = 1.36;

const INK = '#4A3B47';
const TAU = Math.PI * 2;

const oval = (g, x, y, rx, ry, fill, rot = 0, stroke, lw = 0.06) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
};
// iki yana simetrik çiz: f(-1) ve f(1)
const both = (f) => { f(-1); f(1); };
const poly = (g, pts, fill, stroke) => {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.lineJoin = 'round';
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 0.14; g.stroke(); }
  g.fillStyle = fill; g.fill();
};
const line = (g, x1, y1, x2, y2, c = INK, w = 0.05) => {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke();
};
const head = (g, fill, edge) => {
  oval(g, 0, 0, 0.965, 0.965, fill, 0, edge, 0.07);
  const sh = g.createLinearGradient(-0.5, -0.8, 0.45, 0.95);               // hacim: ışık sol üstten
  sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(45,20,60,0.3)');
  oval(g, 0, 0, 0.93, 0.93, sh);
  oval(g, -0.42, -0.62, 0.2, 0.11, 'rgba(255,255,255,0.45)', -0.6);        // parlama
};
const inHead = (g, f) => { g.save(); g.beginPath(); g.arc(0, 0, 0.93, 0, TAU); g.clip(); f(); g.restore(); };
// Yüz ifadesi: 'open' | 'blink' (göz kırpma) | 'happy' (^ ^)
let mood = 'open';
export function drawArt(g, e, m = 'open') { mood = m; ART[e](g); mood = 'open'; }
// kapalı göz çizdiyse true döner
const shut = (g, x, y, r, c = INK) => {
  if (mood === 'open') return false;
  g.beginPath();
  if (mood === 'happy') g.arc(x, y + r * 0.5, r * 1.05, Math.PI * 1.12, Math.PI * 1.88);
  else g.arc(x, y - r * 0.4, r * 1.05, Math.PI * 0.12, Math.PI * 0.88);
  g.strokeStyle = c; g.lineWidth = r * 0.5; g.lineCap = 'round'; g.stroke();
  return true;
};
// Küçük göz + kaş: bebek yüzü değil, karakterli bir bakış
const eyes = (g, dx = 0.36, y = -0.1, R = 0.14) => both((s) => {
  const r = R * 0.86, [a, b] = mood === 'happy' ? [0.32, 0.25] : [0.255, 0.275];   // kaş: sevinince kalkar
  line(g, s * (dx - 0.1), y - a, s * (dx + 0.13), y - b, INK, 0.055);
  if (shut(g, s * dx, y, r)) return;
  oval(g, s * dx, y, r, r * 1.2, INK);
  oval(g, s * dx - r * 0.3, y - r * 0.45, r * 0.42, r * 0.42, '#FFF');
});
// "w" ağız: iki küçük yay
const mouthW = (g, y = 0.3, r = 0.12) => {
  g.strokeStyle = INK; g.lineWidth = 0.055; g.lineCap = 'round';
  both((s) => { g.beginPath(); g.arc(s * r, y, r, 0.1, Math.PI - 0.1); g.stroke(); });
};
const smile = (g, y = 0.3, r = 0.2) => { g.strokeStyle = INK; g.lineWidth = 0.055; g.lineCap = 'round'; g.beginPath(); g.arc(0, y, r, 0.25, Math.PI - 0.25); g.stroke(); };
const whiskers = (g, y = 0.2, c = 'rgba(74,59,71,0.55)') => both((s) => { line(g, s * 0.62, y, s * 0.9, y - 0.07, c, 0.035); line(g, s * 0.62, y + 0.12, s * 0.88, y + 0.15, c, 0.035); });

// devenin yarı kapalı, kirpikli gözü
const eyesLid = (g, s) => {
  if (shut(g, s * 0.42, -0.16, 0.15)) return;
  oval(g, s * 0.42, -0.14, 0.15, 0.18, INK); oval(g, s * 0.42 - 0.045, -0.18, 0.055, 0.055, '#FFF');
  g.beginPath(); g.arc(s * 0.42, -0.15, 0.2, Math.PI * 1.05, Math.PI * 1.95); g.strokeStyle = '#8F6129'; g.lineWidth = 0.1; g.lineCap = 'round'; g.stroke();
  for (const d of [0.12, 0.2]) line(g, s * (0.42 + d), -0.28 + (d - 0.12), s * (0.42 + d + 0.1), -0.36 + (d - 0.12), INK, 0.05);
};

export const ART = {
  '🐣': (g) => {                                  // civciv: ibik ve açık karın
    for (const a of [-0.4, 0, 0.4]) oval(g, a * 0.45, -1.05 + Math.abs(a) * 0.2, 0.08, 0.2, '#FFD02E', a, '#E9A800', 0.04);
    head(g, '#FFE04F', '#E9A800');
    inHead(g, () => oval(g, 0, 0.88, 0.7, 0.5, '#FFF3B8'));
    eyes(g, 0.36, -0.14, 0.15);
    poly(g, [[-0.17, 0.04], [0.17, 0.04], [0, 0.26]], '#FF9330', '#FF9330');
  },
  '🐭': (g) => {                                  // fare: kocaman yuvarlak kulaklar
    both((s) => { oval(g, s * 0.74, -0.72, 0.44, 0.44, '#BDB8D6', 0, '#8F89B0'); oval(g, s * 0.74, -0.72, 0.26, 0.26, '#FFB9CC'); });
    head(g, '#D3CFE6', '#8F89B0');
    oval(g, 0, 0.42, 0.42, 0.32, '#EFEDF8');
    eyes(g, 0.36, -0.08); whiskers(g, 0.3);
    oval(g, 0, 0.22, 0.11, 0.085, '#FF7D9C'); mouthW(g, 0.36, 0.1);
  },
  '🐰': (g) => {                                  // tavşan: uzun kulaklar, dişler
    both((s) => { oval(g, s * 0.36, -0.86, 0.2, 0.46, '#F4EFEC', s * 0.16, '#9A8C8C'); oval(g, s * 0.36, -0.84, 0.095, 0.33, '#D9A6A6', s * 0.16); });
    head(g, '#F4EFEC', '#9A8C8C');
    g.fillStyle = '#FFF'; g.strokeStyle = '#D9A3B5'; g.lineWidth = 0.03;
    g.beginPath(); g.rect(-0.1, 0.4, 0.2, 0.18); g.fill(); g.stroke(); line(g, 0, 0.41, 0, 0.57, '#D9A3B5', 0.03);
    eyes(g, 0.38, -0.06);
    oval(g, 0, 0.18, 0.1, 0.075, '#F0557F'); mouthW(g, 0.31, 0.12);
  },
  '🐱': (g) => {                                  // kedi: sivri kulak, çizgiler
    both((s) => { poly(g, [[s * 0.9, -0.3], [s * 0.8, -1.12], [s * 0.2, -0.86]], '#FFB04D', '#D98324'); poly(g, [[s * 0.74, -0.55], [s * 0.7, -0.94], [s * 0.4, -0.8]], '#FFC9D2'); });
    head(g, '#FFB04D', '#D98324');
    for (const x of [-0.2, 0, 0.2]) line(g, x, -0.86, x * 0.8, x ? -0.62 : -0.52, '#D98324', 0.09);
    both((s) => oval(g, s * 0.16, 0.36, 0.22, 0.18, '#FFF0DB'));
    eyes(g, 0.38, -0.08, 0.15); whiskers(g, 0.32);
    oval(g, 0, 0.21, 0.09, 0.065, '#F0647F'); mouthW(g, 0.31, 0.12);
  },
  '🐶': (g) => {                                  // köpek: sarkık kulak, dil
    head(g, '#E9C49A', '#A8754A');
    inHead(g, () => oval(g, 0.42, -0.2, 0.34, 0.42, '#C98F5E', 0.2));
    both((s) => oval(g, s * 0.86, -0.28, 0.24, 0.52, '#9C6540', s * -0.22, '#7A4A2B'));
    oval(g, 0, 0.36, 0.42, 0.33, '#FFF3E2');
    oval(g, 0, 0.6, 0.13, 0.17, '#FF7D92', 0, '#D9536B', 0.03);
    both((s) => { g.strokeStyle = INK; g.lineWidth = 0.055; g.lineCap = 'round'; g.beginPath(); g.arc(s * 0.14, 0.38, 0.14, 0.1, Math.PI - 0.1); g.stroke(); });
    eyes(g, 0.36, -0.12, 0.15); oval(g, 0, 0.2, 0.16, 0.11, INK); oval(g, -0.05, 0.17, 0.05, 0.03, 'rgba(255,255,255,0.7)');
  },
  '🐑': (g) => {                                  // koyun: pofuduk yün
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; oval(g, Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0.25, 0.25, '#FFFBF2', 0, '#CFC4B0', 0.06); }
    oval(g, 0, 0, 0.84, 0.84, '#FFFBF2');
    both((s) => oval(g, s * 0.68, 0.02, 0.24, 0.13, '#8A7668', s * 0.45));
    oval(g, 0, 0.16, 0.54, 0.56, '#A8917F');
    for (const x of [-0.3, 0, 0.3]) oval(g, x, -0.4 - (x ? 0 : 0.06), 0.22, 0.19, '#FFFBF2');
    eyes(g, 0.25, 0.08, 0.125);
    oval(g, 0, 0.36, 0.09, 0.06, INK); mouthW(g, 0.44, 0.085);
  },
  '🐐': (g) => {                                  // keçi: boynuz ve sakal
    both((s) => {
      g.beginPath(); g.moveTo(s * 0.16, -0.8); g.quadraticCurveTo(s * 0.2, -1.3, s * 0.66, -1.2); g.quadraticCurveTo(s * 0.46, -1.02, s * 0.46, -0.74); g.closePath();
      g.fillStyle = '#B79A72'; g.fill(); g.strokeStyle = '#86694A'; g.lineWidth = 0.06; g.lineJoin = 'round'; g.stroke();
      oval(g, s * 0.96, -0.3, 0.3, 0.14, '#C9C0AC', s * 0.4, '#8F846D');
    });
    head(g, '#E9E3D3', '#8F846D');
    oval(g, 0, 0.4, 0.4, 0.33, '#FFFBF1');
    poly(g, [[-0.17, 0.66], [0.17, 0.66], [0.04, 1.08], [-0.04, 1.08]], '#B8AC92', '#B8AC92');
    eyes(g, 0.38, -0.1);
    both((s) => oval(g, s * 0.09, 0.3, 0.045, 0.055, INK)); smile(g, 0.38, 0.16);
  },
  '🦙': (g) => {                                  // lama: uzun kulaklar, kabarık perçem
    both((s) => { oval(g, s * 0.5, -1.0, 0.15, 0.36, '#E2B98C', s * 0.22, '#96683F'); oval(g, s * 0.5, -0.96, 0.07, 0.22, '#F6D3C2', s * 0.22); });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; oval(g, Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0.2, 0.2, '#EBC79C', 0, '#B98A5C', 0.05); }
    oval(g, 0, 0, 0.88, 0.88, '#EBC79C');
    oval(g, 0, 0.14, 0.62, 0.64, '#FFF3E0');
    for (const [x, y, r] of [[-0.3, -0.62, 0.23], [0.3, -0.62, 0.23], [0, -0.72, 0.28], [-0.14, -0.48, 0.19], [0.16, -0.48, 0.19]]) oval(g, x, y, r, r * 0.9, '#D9A871');
    eyes(g, 0.34, 0.02, 0.135);
    oval(g, 0, 0.42, 0.3, 0.24, '#F3D9BD'); oval(g, 0, 0.32, 0.1, 0.065, '#7A5138'); mouthW(g, 0.42, 0.1);
  },
  '🐴': (g) => {                                  // at: yele ve uzun burun
    both((s) => { oval(g, s * 0.56, -0.88, 0.17, 0.34, '#C98F5E', s * 0.3, '#80522F'); oval(g, s * 0.56, -0.85, 0.08, 0.2, '#F2C6A0', s * 0.3); });
    head(g, '#CF9564', '#80522F');
    inHead(g, () => { oval(g, 0, -0.1, 0.13, 0.62, '#FFF3E2'); oval(g, 0, 0.74, 0.66, 0.5, '#F2D3B3'); });
    for (const [x, y, a] of [[-0.24, -0.82, 0.5], [0.02, -0.86, 0], [0.26, -0.8, -0.5]]) oval(g, x, y, 0.17, 0.32, '#5E3A22', a);
    eyes(g, 0.44, -0.08, 0.15);
    both((s) => oval(g, s * 0.2, 0.5, 0.06, 0.08, '#80522F')); smile(g, 0.6, 0.2);
  },
  '🐄': (g) => {                                  // inek: benek, boynuz, pembe burun
    both((s) => {
      oval(g, s * 0.52, -1.0, 0.12, 0.26, '#F2DDB0', s * 0.45, '#A88F5E');
      oval(g, s * 0.98, -0.42, 0.3, 0.17, s < 0 ? '#4F4550' : '#F7F5F2', s * 0.35, '#5A505C');
    });
    head(g, '#FBFAF7', '#5A505C');
    inHead(g, () => { oval(g, -0.52, -0.34, 0.42, 0.52, '#5A505C', 0.4); oval(g, 0.85, 0.34, 0.24, 0.3, '#5A505C'); oval(g, 0, 0.66, 0.68, 0.44, '#FFBFCB'); });
    both((s) => oval(g, s * 0.38, -0.12, 0.21, 0.24, '#FFF'));
    eyes(g, 0.38, -0.1, 0.15);
    both((s) => oval(g, s * 0.24, 0.48, 0.07, 0.09, '#C2607A')); smile(g, 0.56, 0.2);
  },

  // ---------- Orman ----------
  '🐛': (g) => {                                  // tırtıl: antenler, boğumlu yanaklar
    both((s) => {
      g.beginPath(); g.moveTo(s * 0.26, -0.8); g.quadraticCurveTo(s * 0.3, -1.1, s * 0.5, -1.16);
      g.strokeStyle = '#A8A022'; g.lineWidth = 0.08; g.lineCap = 'round'; g.stroke();
      oval(g, s * 0.52, -1.16, 0.12, 0.12, '#FF8A5C', 0, '#D9633A', 0.04);
    });
    head(g, '#F3EC5E', '#A8A022');          // sarı: kurbağayla karışmasın
    inHead(g, () => { for (const y of [0.98, 1.22]) oval(g, 0, y, 0.95, 0.42, '#B5E67E', 0, '#A8A022', 0.05); });
    eyes(g, 0.34, -0.12, 0.17); smile(g, 0.16, 0.22);
  },
  '🐸': (g) => {                                  // kurbağa: tepede patlak gözler, geniş ağız
    both((s) => oval(g, s * 0.48, -0.78, 0.36, 0.36, '#5CC24A', 0, '#358A2B'));
    head(g, '#5CC24A', '#358A2B');
    inHead(g, () => oval(g, 0, 0.88, 0.74, 0.5, '#DDF5B5'));
    both((s) => { oval(g, s * 0.48, -0.74, 0.25, 0.25, '#FFF'); if (shut(g, s * 0.47, -0.74, 0.14)) return; oval(g, s * 0.46, -0.72, 0.15, 0.17, INK); oval(g, s * 0.46 - 0.05, -0.79, 0.06, 0.06, '#FFF'); });
    both((s) => oval(g, s * 0.1, -0.12, 0.035, 0.045, '#358A2B'));
    g.beginPath(); g.moveTo(-0.5, 0.12); g.quadraticCurveTo(0, 0.56, 0.5, 0.12);
    g.strokeStyle = INK; g.lineWidth = 0.065; g.lineCap = 'round'; g.stroke();
  },
  '🦜': (g) => {                                  // papağan: tüy ibik, beyaz göz çevresi, kıvrık gaga
    for (const [x, a, c] of [[-0.24, -0.5, '#FFC93C'], [0.24, 0.5, '#3F9BEA'], [0, 0, '#F04848']]) oval(g, x, -1.02, 0.13, 0.28, c, a, 'rgba(90,20,30,0.45)', 0.04);
    head(g, '#F75555', '#B52B35');
    inHead(g, () => { both((s) => oval(g, s * 0.98, 0.5, 0.32, 0.6, '#3F9BEA', s * 0.35)); both((s) => oval(g, s * 0.8, 0.74, 0.2, 0.45, '#FFC93C', s * 0.5)); });
    both((s) => oval(g, s * 0.42, -0.1, 0.31, 0.34, '#FFF6EA'));
    eyes(g, 0.4, -0.1, 0.15);
    g.beginPath(); g.moveTo(-0.25, 0.08); g.quadraticCurveTo(0, -0.2, 0.25, 0.08); g.quadraticCurveTo(0.24, 0.44, 0, 0.66); g.quadraticCurveTo(-0.24, 0.44, -0.25, 0.08); g.closePath();
    g.fillStyle = '#FFB22E'; g.fill(); g.strokeStyle = '#C97A12'; g.lineWidth = 0.055; g.lineJoin = 'round'; g.stroke();
    both((s) => oval(g, s * 0.09, 0.08, 0.03, 0.04, '#C97A12'));
  },
  '🐒': (g) => {                                  // maymun: yan kulaklar, kalp yüz
    both((s) => { oval(g, s * 0.98, -0.1, 0.32, 0.34, '#9A6238', 0, '#6B4022'); oval(g, s * 0.98, -0.1, 0.18, 0.2, '#F6CFA4'); });
    oval(g, 0.02, -1.0, 0.1, 0.2, '#9A6238', 0.4, '#6B4022', 0.05);
    head(g, '#9A6238', '#6B4022');
    both((s) => oval(g, s * 0.3, -0.12, 0.36, 0.4, '#F6CFA4')); oval(g, 0, 0.36, 0.6, 0.42, '#F6CFA4');
    eyes(g, 0.3, -0.1, 0.15);
    both((s) => oval(g, s * 0.07, 0.2, 0.035, 0.045, '#6B4022')); smile(g, 0.32, 0.26);
  },
  '🐼': (g) => {                                  // panda: siyah kulak ve göz lekeleri
    both((s) => oval(g, s * 0.7, -0.74, 0.34, 0.34, '#443C4A', 0, '#2E2833'));
    head(g, '#FCFCFA', '#5B5361');
    both((s) => oval(g, s * 0.4, -0.04, 0.25, 0.32, '#443C4A', s * 0.5));
    both((s) => { if (shut(g, s * 0.36, -0.06, 0.13, '#FFF')) return; oval(g, s * 0.36, -0.08, 0.145, 0.165, '#FFF'); oval(g, s * 0.35, -0.07, 0.105, 0.125, '#1E1924'); oval(g, s * 0.35 - 0.04, -0.12, 0.045, 0.045, '#FFF'); });
    oval(g, 0, 0.27, 0.12, 0.08, '#2E2833'); mouthW(g, 0.38, 0.11);
  },
  '🐯': (g) => {                                  // kaplan: çizgiler, yuvarlak kulak
    both((s) => { oval(g, s * 0.68, -0.76, 0.32, 0.32, '#FF9A2E', 0, '#B9600F'); oval(g, s * 0.68, -0.74, 0.17, 0.17, '#FFF0DB'); });
    head(g, '#FF9A2E', '#B9600F');
    const D = '#4A2F27';
    inHead(g, () => both((s) => { for (const [y, h] of [[-0.24, 0.1], [0.1, 0.1], [0.44, 0.1]]) poly(g, [[s * 1.05, y - h], [s * 1.05, y + h], [s * 0.66, y + 0.02]], D); }));
    poly(g, [[-0.09, -0.92], [0.09, -0.92], [0, -0.42]], D);
    both((s) => poly(g, [[s * 0.22, -0.88], [s * 0.38, -0.82], [s * 0.2, -0.55]], D));
    both((s) => oval(g, s * 0.18, 0.38, 0.28, 0.24, '#FFF6E8')); oval(g, 0, 0.6, 0.24, 0.16, '#FFF6E8');
    eyes(g, 0.36, -0.1, 0.15);
    poly(g, [[-0.1, 0.18], [0.1, 0.18], [0, 0.28]], '#F0647F', '#F0647F'); mouthW(g, 0.38, 0.13);
  },
  '🦓': (g) => {                                  // zebra: dik yele, siyah çizgiler, koyu burun
    const D = '#443C4A';
    both((s) => { oval(g, s * 0.62, -0.86, 0.18, 0.33, '#FBFBFB', s * 0.35, D); oval(g, s * 0.62, -0.83, 0.08, 0.19, '#F7B9C6', s * 0.35); });
    for (const x of [-0.24, 0, 0.24]) oval(g, x, -1.0 + Math.abs(x) * 0.3, 0.13, 0.27, D, x * 1.4);
    head(g, '#FBFBFB', D);
    inHead(g, () => {
      both((s) => { for (const [y, l] of [[-0.52, 0.5], [-0.18, 0.7], [0.16, 0.68]]) poly(g, [[s * 1.05, y - 0.13], [s * 1.05, y + 0.1], [s * l, y + 0.08]], D); });
      poly(g, [[-0.07, -0.95], [0.07, -0.95], [0, -0.4]], D);
      oval(g, 0, 0.78, 0.64, 0.5, '#7C7285');
    });
    eyes(g, 0.36, -0.06, 0.15);
    both((s) => oval(g, s * 0.19, 0.52, 0.06, 0.08, D));
    g.beginPath(); g.arc(0, 0.6, 0.19, 0.25, Math.PI - 0.25); g.strokeStyle = '#FFF'; g.lineWidth = 0.055; g.lineCap = 'round'; g.stroke();
  },
  '🦒': (g) => {                                  // zürafa: boynuzcuklar, benekler
    both((s) => {
      line(g, s * 0.26, -0.8, s * 0.32, -1.12, '#D9A13B', 0.13); oval(g, s * 0.33, -1.17, 0.13, 0.12, '#8A5A2B');
      oval(g, s * 0.94, -0.44, 0.3, 0.15, '#FFD56B', s * -0.35, '#B9812A'); oval(g, s * 0.95, -0.44, 0.17, 0.07, '#FFC9B0', s * -0.35);
    });
    head(g, '#FFD56B', '#B9812A');
    inHead(g, () => {
      for (const [x, y, r] of [[0, -0.62, 0.17], [-0.42, -0.6, 0.13], [0.44, -0.58, 0.14], [-0.86, 0.06, 0.19], [0.86, 0.1, 0.2], [-0.76, 0.46, 0.12], [0.76, 0.5, 0.11]]) oval(g, x, y, r, r * 0.85, '#C9823A', x);
      oval(g, 0, 0.7, 0.58, 0.46, '#FFF0CF');
    });
    eyes(g, 0.38, -0.12, 0.155);
    both((s) => oval(g, s * 0.16, 0.46, 0.05, 0.065, '#8A5A2B')); smile(g, 0.56, 0.19);
  },
  '🦏': (g) => {                                  // gergedan: iki boynuz
    both((s) => { oval(g, s * 0.66, -0.82, 0.2, 0.3, '#A9B4C2', s * 0.45, '#66727F'); oval(g, s * 0.66, -0.8, 0.09, 0.17, '#F2BFC9', s * 0.45); });
    head(g, '#A9B4C2', '#66727F');
    inHead(g, () => oval(g, 0, 0.72, 0.78, 0.5, '#C6CFD9'));
    for (const y of [-0.72, -0.58]) { g.beginPath(); g.arc(0, y + 0.5, 0.5, -Math.PI * 0.64, -Math.PI * 0.36); g.strokeStyle = '#66727F'; g.lineWidth = 0.045; g.lineCap = 'round'; g.stroke(); }
    poly(g, [[-0.1, -0.12], [0.1, -0.12], [0, -0.42]], '#E3D6BC', '#9C8C6C');
    poly(g, [[-0.1, -0.12], [0.1, -0.12], [0, -0.42]], '#FFF8E8');
    poly(g, [[-0.19, 0.4], [0.19, 0.4], [0, -0.1]], '#E3D6BC', '#9C8C6C');
    poly(g, [[-0.19, 0.4], [0.19, 0.4], [0, -0.1]], '#FFF8E8');
    eyes(g, 0.46, -0.08, 0.145);
    both((s) => oval(g, s * 0.36, 0.52, 0.06, 0.08, '#66727F')); smile(g, 0.56, 0.2);
  },
  '🐘': (g) => {                                  // fil: kocaman kulaklar, hortum
    both((s) => { oval(g, s * 0.92, -0.16, 0.4, 0.58, '#8FA6C4', s * -0.12, '#5B7090'); oval(g, s * 0.98, -0.14, 0.23, 0.38, '#F5B8C8', s * -0.12); });
    head(g, '#9DB4D0', '#5B7090');
    both((s) => poly(g, [[s * 0.24, 0.42], [s * 0.42, 0.38], [s * 0.42, 0.68]], '#FFFBEF', '#D6CBB0'));
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [c, w] of [['#5B7090', 0.42], ['#B1C5DD', 0.32]]) { g.beginPath(); g.moveTo(0, 0.12); g.quadraticCurveTo(-0.02, 0.72, 0.26, 0.8); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    for (const [y, x] of [[0.3, 0], [0.46, 0.02], [0.61, 0.07]]) line(g, x - 0.1, y + 0.02, x + 0.1, y - 0.02, '#7F96B5', 0.04);
    eyes(g, 0.36, -0.12, 0.15);
  },

  // ---------- Okyanus ----------
  '🐟': (g) => {                                  // balık: mavi, yan yüzgeçler, "o" ağız
    poly(g, [[-0.3, -0.84], [0.05, -1.22], [0.32, -0.84]], '#2F86D6', '#1F62A3');
    both((s) => poly(g, [[s * 0.84, -0.02], [s * 1.22, -0.24], [s * 1.2, 0.36], [s * 0.84, 0.3]], '#2F86D6', '#1F62A3'));
    head(g, '#5CB4FF', '#1F62A3');
    inHead(g, () => { oval(g, 0, 0.86, 0.72, 0.5, '#D3ECFF'); });
    eyes(g, 0.4, -0.12, 0.17);
    oval(g, 0, 0.26, 0.13, 0.12, '#1F62A3'); oval(g, 0, 0.28, 0.07, 0.065, '#FF9DAE');
  },
  '🐠': (g) => {                                  // çizgili balık: turuncu-beyaz
    poly(g, [[-0.36, -0.82], [0, -1.2], [0.36, -0.82]], '#FFB23E', '#B9550F');
    both((s) => oval(g, s * 1.0, 0.14, 0.24, 0.32, '#FFB23E', s * -0.35, '#B9550F'));
    head(g, '#FF8A2B', '#B9550F');
    inHead(g, () => both((s) => {
      g.beginPath(); g.moveTo(s * 0.56, -1); g.quadraticCurveTo(s * 0.86, 0, s * 0.52, 1); g.lineTo(s * 0.8, 1); g.quadraticCurveTo(s * 1.16, 0, s * 0.84, -1); g.closePath();
      g.fillStyle = '#FFF'; g.fill(); g.strokeStyle = '#4A2F27'; g.lineWidth = 0.05; g.stroke();
    }));
    poly(g, [[-0.13, -0.92], [0.13, -0.92], [0, -0.45]], '#FFF');
    eyes(g, 0.32, -0.1, 0.16); smile(g, 0.22, 0.2);
  },
  '🦀': (g) => {                                  // yengeç: kıskaçlar, saplı gözler
    both((s) => {
      oval(g, s * 0.94, -0.62, 0.3, 0.32, '#F2524A', s * 0.4, '#A82A2A');
      poly(g, [[s * 0.86, -0.7], [s * 1.0, -1.02], [s * 1.12, -0.72]], '#A82A2A');
      line(g, s * 0.3, -0.7, s * 0.34, -1.0, '#A82A2A', 0.14);
    });
    head(g, '#F2524A', '#A82A2A');
    inHead(g, () => oval(g, 0, 0.9, 0.8, 0.44, '#FFC2A8'));
    both((s) => { oval(g, s * 0.34, -0.88, 0.24, 0.25, '#FFF', 0, '#A82A2A', 0.05); if (shut(g, s * 0.33, -0.88, 0.14)) return; oval(g, s * 0.32, -0.86, 0.14, 0.16, INK); oval(g, s * 0.32 - 0.05, -0.93, 0.055, 0.055, '#FFF'); });
    smile(g, 0.0, 0.32);
    for (const [x, y] of [[-0.3, -0.42], [0, -0.5], [0.3, -0.42]]) oval(g, x, y, 0.06, 0.05, '#C93A36');
  },
  '🐢': (g) => {                                  // kaplumbağa: kabuk içinde yüz
    both((s) => { oval(g, s * 0.94, 0.5, 0.3, 0.18, '#93D46C', s * 0.7, '#4C8A3A'); oval(g, s * 0.94, -0.42, 0.28, 0.17, '#93D46C', s * -0.7, '#4C8A3A'); });
    head(g, '#B8834A', '#73491F');
    inHead(g, () => { for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; line(g, Math.cos(a) * 0.6, Math.sin(a) * 0.6, Math.cos(a) * 0.95, Math.sin(a) * 0.95, '#73491F', 0.055); } });
    oval(g, 0, 0.06, 0.68, 0.68, '#93D46C', 0, '#4C8A3A', 0.06);
    eyes(g, 0.28, -0.02, 0.15); smile(g, 0.22, 0.2);
  },
  '🐙': (g) => {                                  // ahtapot: kollar ve vantuzlar
    for (const x of [-0.84, -0.44, 0, 0.44, 0.84]) { const y = 0.98 - Math.abs(x) * 0.42; oval(g, x, y, 0.23, 0.27, '#B46BE0', x * -0.6, '#7A3BA3'); oval(g, x, y + 0.12, 0.09, 0.07, '#F3D2FF'); }
    head(g, '#C584EE', '#7A3BA3');
    for (const [x, y, r] of [[0.36, -0.66, 0.1], [0.58, -0.46, 0.07], [0.14, -0.74, 0.06]]) oval(g, x, y, r, r * 0.8, '#A65AD6');
    eyes(g, 0.36, -0.06, 0.18); smile(g, 0.22, 0.2);
  },
  '🐬': (g) => {                                  // yunus: sırt yüzgeci, gaga burun
    g.beginPath(); g.moveTo(-0.3, -0.86); g.quadraticCurveTo(-0.1, -1.24, 0.36, -1.24); g.quadraticCurveTo(0.14, -1.02, 0.3, -0.84); g.closePath();
    g.fillStyle = '#4FB3BF'; g.fill(); g.strokeStyle = '#2A7480'; g.lineWidth = 0.07; g.lineJoin = 'round'; g.stroke();
    both((s) => oval(g, s * 1.0, 0.36, 0.17, 0.34, '#4FB3BF', s * -0.6, '#2A7480'));
    head(g, '#6FCBD4', '#2A7480');
    inHead(g, () => oval(g, 0, 0.84, 0.8, 0.62, '#F1FCFD'));
    eyes(g, 0.48, -0.1, 0.15);
    oval(g, 0, 0.24, 0.34, 0.24, '#8FDCE3', 0, '#2A7480', 0.05); smile(g, 0.16, 0.2);
  },
  '🦭': (g) => {                                  // fok: benekli, bıyıklı
    both((s) => oval(g, s * 0.96, 0.52, 0.2, 0.34, '#A9A2AE', s * -0.7, '#6B6472'));
    head(g, '#CFC8D3', '#6B6472');
    for (const [x, y, r] of [[-0.18, -0.7, 0.08], [0.2, -0.62, 0.1], [0.5, -0.58, 0.06], [0.02, -0.5, 0.05]]) oval(g, x, y, r, r * 0.8, '#A9A2AE');
    both((s) => oval(g, s * 0.19, 0.34, 0.27, 0.22, '#F5F1F7')); whiskers(g, 0.32);
    eyes(g, 0.4, -0.1, 0.19); oval(g, 0, 0.18, 0.15, 0.1, INK); mouthW(g, 0.32, 0.13);
  },
  '🦈': (g) => {                                  // köpekbalığı: yüzgeç, dişli gülüş
    poly(g, [[-0.34, -0.84], [0.1, -1.26], [0.34, -0.84]], '#5F7288', '#3A4858');
    both((s) => poly(g, [[s * 0.86, 0.1], [s * 1.24, 0.5], [s * 0.78, 0.52]], '#5F7288', '#3A4858'));
    head(g, '#73889F', '#3A4858');
    inHead(g, () => oval(g, 0, 0.74, 0.9, 0.66, '#F4F8FB'));
    both((s) => { for (const x of [0.7, 0.8]) line(g, s * x, -0.06, s * (x - 0.03), 0.14, '#3A4858', 0.045); });
    g.beginPath(); g.moveTo(-0.46, 0.26); g.quadraticCurveTo(0, 0.4, 0.46, 0.26); g.quadraticCurveTo(0.3, 0.72, 0, 0.72); g.quadraticCurveTo(-0.3, 0.72, -0.46, 0.26); g.closePath();
    g.fillStyle = '#B8405A'; g.fill(); g.strokeStyle = '#3A4858'; g.lineWidth = 0.05; g.lineJoin = 'round'; g.stroke();
    for (const x of [-0.27, -0.09, 0.09, 0.27]) poly(g, [[x - 0.08, 0.33], [x + 0.08, 0.33], [x, 0.46]], '#FFF');
    eyes(g, 0.4, -0.16, 0.15); both((s) => oval(g, s * 0.08, 0.1, 0.03, 0.04, '#3A4858'));
  },
  '🐋': (g) => {                                  // balina: lacivert, çizgili karın, kuyruk
    both((s) => { g.beginPath(); g.moveTo(0, -0.86); g.quadraticCurveTo(s * 0.1, -1.26, s * 0.56, -1.24); g.quadraticCurveTo(s * 0.46, -0.96, 0, -0.86); g.fillStyle = '#3F62B5'; g.fill(); g.strokeStyle = '#26407E'; g.lineWidth = 0.06; g.lineJoin = 'round'; g.stroke(); });
    both((s) => oval(g, s * 1.02, 0.4, 0.17, 0.3, '#3F62B5', s * -0.7, '#26407E'));
    head(g, '#5478CF', '#26407E');
    inHead(g, () => { oval(g, 0, 0.96, 1.1, 0.72, '#E9F0FF'); for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) line(g, x, 0.54, x * 0.9, 1, '#A9BCE6', 0.045); });
    eyes(g, 0.5, -0.06, 0.15);
    g.beginPath(); g.moveTo(-0.44, 0.2); g.quadraticCurveTo(0, 0.44, 0.44, 0.2); g.strokeStyle = INK; g.lineWidth = 0.06; g.lineCap = 'round'; g.stroke();
  },
  '🐳': (g) => {                                  // mavi balina: su fışkırtır
    both((s) => { g.beginPath(); g.moveTo(0, -0.84); g.quadraticCurveTo(s * 0.04, -1.3, s * 0.34, -1.2); g.quadraticCurveTo(s * 0.5, -1.12, s * 0.44, -0.96); g.strokeStyle = '#3C9FE0'; g.lineWidth = 0.17; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#D6F1FF'; g.lineWidth = 0.09; g.stroke(); });
    both((s) => oval(g, s * 1.02, 0.36, 0.17, 0.3, '#46C3EA', s * -0.7, '#1D7DA6'));
    head(g, '#63D3F5', '#1D7DA6');
    inHead(g, () => { oval(g, 0, 0.98, 1.0, 0.62, '#FFFFFF'); for (const x of [-0.45, -0.15, 0.15, 0.45]) line(g, x, 0.64, x * 0.9, 1, '#B5DDEB', 0.045); });
    eyes(g, 0.46, -0.1, 0.18); smile(g, 0.1, 0.24);
  },

  // ---------- Kutup gecesi ----------
  '🐧': (g) => {                                  // penguen: lacivert, beyaz yüz
    both((s) => oval(g, s * 0.98, 0.3, 0.17, 0.42, '#2F3F66', s * -0.35, '#1B2541'));
    head(g, '#3C4F7E', '#1B2541');
    inHead(g, () => { both((s) => oval(g, s * 0.32, -0.04, 0.4, 0.46, '#F7F9FC')); oval(g, 0, 0.62, 0.72, 0.62, '#F7F9FC'); });
    eyes(g, 0.34, -0.06, 0.15);
    poly(g, [[-0.19, 0.16], [0.19, 0.16], [0, 0.42]], '#F59A23', '#C06F0C');
  },
  '🦊': (g) => {                                  // tilki: sivri kulak, beyaz yanak
    both((s) => { poly(g, [[s * 0.94, -0.26], [s * 0.86, -1.18], [s * 0.2, -0.86]], '#E8662A', '#A33F12'); poly(g, [[s * 0.8, -0.56], [s * 0.77, -0.98], [s * 0.48, -0.8]], '#43303A'); });
    head(g, '#E8662A', '#A33F12');
    inHead(g, () => both((s) => poly(g, [[0, 0.34], [s * 0.5, 0.06], [s * 1.1, 0.02], [s * 0.7, 1.1], [0, 1.1]], '#FFF4E8')));
    eyes(g, 0.4, -0.1, 0.15); oval(g, 0, 0.32, 0.13, 0.09, INK); mouthW(g, 0.42, 0.12);
  },
  '🦉': (g) => {                                  // baykuş: iri göz diskleri, kulak tüyleri
    both((s) => poly(g, [[s * 0.84, -0.44], [s * 0.78, -1.1], [s * 0.3, -0.86]], '#A9793F', '#6A4720'));
    head(g, '#C6944F', '#6A4720');
    inHead(g, () => { for (const [x, y] of [[-0.3, 0.62], [0, 0.62], [0.3, 0.62], [-0.15, 0.82], [0.15, 0.82]]) { g.beginPath(); g.arc(x, y, 0.13, 0.15, Math.PI - 0.15); g.strokeStyle = '#6A4720'; g.lineWidth = 0.06; g.lineCap = 'round'; g.stroke(); } });
    both((s) => { oval(g, s * 0.38, -0.06, 0.38, 0.4, '#FBEFD6', 0, '#8A6130', 0.05); if (mood === 'open') oval(g, s * 0.36, -0.06, 0.23, 0.24, '#F7B733'); });
    eyes(g, 0.36, -0.06, 0.16);
    poly(g, [[-0.1, 0.14], [0.1, 0.14], [0, 0.4]], '#5B4636', '#5B4636');
  },
  '🐺': (g) => {                                  // kurt: gri-mavi, açık maske
    both((s) => { poly(g, [[s * 0.92, -0.26], [s * 0.76, -1.16], [s * 0.24, -0.84]], '#6E7F9C', '#3A465C'); poly(g, [[s * 0.76, -0.56], [s * 0.7, -0.94], [s * 0.46, -0.78]], '#39435A'); });
    head(g, '#7D8FAD', '#3A465C');
    inHead(g, () => { both((s) => poly(g, [[0, 0.1], [s * 0.34, 0.12], [s * 1.1, -0.02], [s * 0.76, 1.1], [0, 1.1]], '#E6ECF5')); poly(g, [[-0.16, -1], [0.16, -1], [0, -0.3]], '#56657F'); });
    eyes(g, 0.4, -0.08, 0.145); oval(g, 0, 0.3, 0.15, 0.1, INK); mouthW(g, 0.42, 0.13);
  },
  '🦌': (g) => {                                  // geyik: dallı boynuz
    both((s) => {
      for (const [c, w] of [['#5B3A22', 0.15], ['#C9A172', 0.08]]) {
        g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
        g.moveTo(s * 0.24, -0.82); g.quadraticCurveTo(s * 0.34, -1.12, s * 0.72, -1.14); g.moveTo(s * 0.36, -1.03); g.lineTo(s * 0.3, -1.26); g.moveTo(s * 0.54, -1.12); g.lineTo(s * 0.62, -1.28); g.stroke();
      }
      oval(g, s * 0.94, -0.42, 0.3, 0.14, '#A25F3B', s * -0.4, '#5B321B');
    });
    head(g, '#A9653F', '#5B321B');
    inHead(g, () => { oval(g, 0, 0.72, 0.6, 0.56, '#EBCFAF'); for (const [x, y] of [[-0.2, -0.7], [0.18, -0.62], [0, -0.44]]) oval(g, x, y, 0.07, 0.06, '#EBCFAF'); });
    eyes(g, 0.44, -0.06, 0.15); oval(g, 0, 0.36, 0.18, 0.13, INK); smile(g, 0.5, 0.18);
  },
  '🐻': (g) => {                                  // kutup ayısı
    both((s) => { oval(g, s * 0.68, -0.76, 0.28, 0.28, '#E8EEF5', 0, '#8494AB'); oval(g, s * 0.68, -0.74, 0.14, 0.14, '#A9B8CC'); });
    head(g, '#F0F5FA', '#8494AB');
    oval(g, 0, 0.36, 0.42, 0.34, '#FFFFFF', 0, '#CBD6E3', 0.04);
    eyes(g, 0.38, -0.1, 0.13); oval(g, 0, 0.2, 0.17, 0.12, '#2B3244'); mouthW(g, 0.38, 0.13);
  },
  '🐏': (g) => {                                  // dağ koçu: kıvrık boynuzlar
    both((s) => oval(g, s * 0.7, 0.42, 0.24, 0.12, '#A88B72', s * 0.5, '#5F4938'));
    head(g, '#B89A80', '#5F4938');
    inHead(g, () => { oval(g, 0, 0.62, 0.52, 0.56, '#F3E8DA'); oval(g, 0, 0, 0.17, 0.7, '#F3E8DA'); });
    both((s) => {                                 // boynuz: kalın sarmal, üstünde boğumlar
      const at = (t) => { const a = -2.0 + t * 5.2, r = 0.44 - t * 0.27; return [s * (0.72 + Math.cos(a) * r), -0.34 + Math.sin(a) * r]; };
      for (const [c, w] of [['#6E5636', 0.34], ['#DDBF8C', 0.25]]) {
        g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath();
        for (let i = 0; i <= 24; i++) g.lineTo(...at(i / 24)); g.stroke();
      }
      for (let i = 1; i < 6; i++) { const [x, y] = at(i / 9), cx = s * 0.72, d = Math.hypot(x - cx, y + 0.34), ux = (x - cx) / d, uy = (y + 0.34) / d; line(g, x - ux * 0.1, y - uy * 0.1, x + ux * 0.1, y + uy * 0.1, '#A98755', 0.045); }
    });
    eyes(g, 0.31, 0.06, 0.13);
    poly(g, [[-0.11, 0.4], [0.11, 0.4], [0, 0.51]], '#5F4938', '#5F4938'); mouthW(g, 0.58, 0.11);
  },
  '🐆': (g) => {                                  // kar parsı: halka benekler
    both((s) => { oval(g, s * 0.68, -0.76, 0.29, 0.29, '#C9CFDA', 0, '#5E6678'); oval(g, s * 0.68, -0.74, 0.15, 0.15, '#4A5163'); });
    head(g, '#DCE1EA', '#5E6678');
    inHead(g, () => { for (const [x, y, r] of [[0, -0.7, 0.1], [-0.32, -0.6, 0.11], [0.32, -0.6, 0.11], [-0.74, -0.2, 0.12], [0.74, -0.2, 0.12], [-0.76, 0.24, 0.12], [0.76, 0.24, 0.12], [-0.56, 0.62, 0.1], [0.56, 0.62, 0.1]]) oval(g, x, y, r, r * 0.85, '#B4BBC9', 0, '#4A5163', 0.055); });
    both((s) => oval(g, s * 0.17, 0.38, 0.26, 0.22, '#FFFFFF')); eyes(g, 0.36, -0.08, 0.145);
    poly(g, [[-0.1, 0.18], [0.1, 0.18], [0, 0.28]], '#B0687A', '#B0687A'); mouthW(g, 0.38, 0.13);
  },
  '🦬': (g) => {                                  // bizon: kalın boynuz, kıvırcık tepe
    both((s) => {
      g.beginPath(); g.moveTo(s * 0.7, -0.5); g.quadraticCurveTo(s * 1.24, -0.56, s * 1.12, -1.08); g.quadraticCurveTo(s * 0.98, -0.82, s * 0.6, -0.78); g.closePath();
      g.fillStyle = '#E8DCC0'; g.fill(); g.strokeStyle = '#6D5F48'; g.lineWidth = 0.06; g.lineJoin = 'round'; g.stroke();
    });
    head(g, '#7A4F35', '#3E2516');
    inHead(g, () => oval(g, 0, 0.8, 0.62, 0.56, '#4E3020'));
    for (const [x, y] of [[-0.42, -0.62], [0, -0.7], [0.42, -0.62], [-0.2, -0.46], [0.22, -0.46]]) oval(g, x, y, 0.27, 0.22, '#4E3020');
    both((s) => oval(g, s * 0.46, -0.02, 0.22, 0.21, '#C79A78')); eyes(g, 0.46, 0, 0.14); oval(g, 0, 0.44, 0.3, 0.2, '#2E1C12'); both((s) => oval(g, s * 0.12, 0.42, 0.05, 0.06, '#7A5A48')); 
  },
  '🦣': (g) => {                                  // mamut: uzun dişler, kızıl kürk
    both((s) => oval(g, s * 0.94, -0.06, 0.32, 0.46, '#8A4A2C', s * -0.12, '#4E2513'));
    head(g, '#A85C38', '#4E2513');
    for (const [x, a] of [[-0.34, 0.5], [0, 0], [0.34, -0.5], [-0.16, 0.2], [0.18, -0.2]]) oval(g, x, -0.82, 0.17, 0.34, '#7A3C20', a);
    both((s) => { g.beginPath(); g.moveTo(s * 0.32, 0.34); g.quadraticCurveTo(s * 0.92, 0.6, s * 0.7, 1.06); for (const [c, w] of [['#A8987A', 0.22], ['#FFF7E4', 0.14]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); } });
    for (const [c, w] of [['#4E2513', 0.42], ['#BC7048', 0.32]]) line(g, 0, 0.14, 0, 0.84, c, w);
    for (const y of [0.34, 0.52, 0.7]) line(g, -0.1, y, 0.1, y, '#7A3C20', 0.04);
    eyes(g, 0.4, -0.12, 0.145);
  },

  // ---------- Safari ----------
  '🦎': (g) => {                                  // bukalemun: kule gözler, sırt tarağı, kıvrık gülüş
    for (const [x, y, a] of [[-0.34, -0.98, -0.35], [0, -1.08, 0], [0.34, -0.98, 0.35]]) oval(g, x, y, 0.13, 0.2, '#FFB84D', a, '#C47A1E', 0.05);
    head(g, '#8EDB5A', '#4F8F2B');
    inHead(g, () => { oval(g, 0, 0.9, 0.72, 0.48, '#E8F8B8'); for (const [x, y] of [[-0.7, 0.24], [0.7, 0.24], [-0.58, 0.46], [0.58, 0.46]]) oval(g, x, y, 0.09, 0.08, '#4FC3B0'); });
    both((s) => { oval(g, s * 0.46, -0.24, 0.35, 0.35, '#A9E87A', 0, '#4F8F2B', 0.055); oval(g, s * 0.46, -0.24, 0.24, 0.24, '#FFD95C'); if (shut(g, s * 0.45, -0.24, 0.13)) return; oval(g, s * 0.45, -0.22, 0.13, 0.15, INK); oval(g, s * 0.45 - 0.045, -0.29, 0.05, 0.05, '#FFF'); });
    smile(g, 0.14, 0.34);
  },
  '🦔': (g) => {                                  // kirpi: dikenler, krem yüz
    for (let i = 0; i < 15; i++) { const a = Math.PI * (0.86 + i / 14 * 1.28); poly(g, [[Math.cos(a - 0.13) * 0.86, Math.sin(a - 0.13) * 0.86], [Math.cos(a) * 1.24, Math.sin(a) * 1.24], [Math.cos(a + 0.13) * 0.86, Math.sin(a + 0.13) * 0.86]], '#8A5B43', '#573527'); }
    head(g, '#8A5B43', '#573527');
    both((s) => oval(g, s * 0.62, -0.4, 0.2, 0.2, '#D9A77E', 0, '#573527', 0.05));
    oval(g, 0, 0.26, 0.76, 0.62, '#FFE6C7');
    both((s) => oval(g, s * 0.3, -0.1, 0.34, 0.32, '#FFE6C7'));
    both((s) => oval(g, s * 0.52, 0.34, 0.13, 0.08, '#FFB6A3'));
    eyes(g, 0.31, 0.02, 0.15); oval(g, 0, 0.28, 0.15, 0.115, INK); oval(g, -0.05, 0.24, 0.045, 0.03, 'rgba(255,255,255,0.75)'); mouthW(g, 0.42, 0.11);
  },
  '🦡': (g) => {                                  // mirket: göz lekeleri, küçük koyu kulaklar, sivri burun
    both((s) => oval(g, s * 0.86, -0.42, 0.2, 0.24, '#6B4A3A', s * 0.3, '#452D24'));
    head(g, '#EBC18A', '#9A6B3C');
    inHead(g, () => { oval(g, 0, -0.86, 0.5, 0.3, '#D09A5E'); oval(g, 0, 0.56, 0.5, 0.56, '#FFF3DF'); });
    both((s) => oval(g, s * 0.38, -0.08, 0.27, 0.3, '#6B4A3A', s * 0.45));
    both((s) => { if (shut(g, s * 0.36, -0.08, 0.13, '#FFF')) return; oval(g, s * 0.36, -0.09, 0.155, 0.175, '#FFF'); oval(g, s * 0.35, -0.08, 0.11, 0.13, '#1E1924'); oval(g, s * 0.35 - 0.04, -0.13, 0.045, 0.045, '#FFF'); });
    oval(g, 0, 0.26, 0.14, 0.1, '#452D24'); oval(g, -0.04, 0.23, 0.04, 0.025, 'rgba(255,255,255,0.7)'); mouthW(g, 0.39, 0.12);
  },
  '🐍': (g) => {                                  // yılan: mor, sarı desen, çatal dil
    head(g, '#A286EA', '#5E43A6');
    inHead(g, () => {
      for (const [x, y, r] of [[0, -0.7, 0.2], [-0.44, -0.6, 0.13], [0.44, -0.6, 0.13]]) poly(g, [[x - r, y], [x, y - r], [x + r, y], [x, y + r]], '#FFD95C', '#5E43A6');
      oval(g, 0, 0.86, 0.8, 0.5, '#E9DEFF');
      for (const y of [0.66, 0.82]) line(g, -0.4, y, 0.4, y, '#BBA6EC', 0.04);
    });
    both((s) => { oval(g, s * 0.42, -0.12, 0.23, 0.26, '#FFF3B0', 0, '#5E43A6', 0.05); if (shut(g, s * 0.41, -0.12, 0.14)) return; oval(g, s * 0.4, -0.1, 0.1, 0.19, INK); oval(g, s * 0.4 - 0.03, -0.18, 0.045, 0.045, '#FFF'); });
    both((s) => oval(g, s * 0.09, 0.14, 0.035, 0.045, '#5E43A6'));
    line(g, 0, 0.42, 0, 0.62, '#F0476B', 0.075); both((s) => line(g, 0, 0.62, s * 0.12, 0.76, '#F0476B', 0.065));
    g.beginPath(); g.moveTo(-0.44, 0.26); g.quadraticCurveTo(0, 0.58, 0.44, 0.26); g.strokeStyle = INK; g.lineWidth = 0.06; g.lineCap = 'round'; g.stroke();
  },
  '🦩': (g) => {                                  // flamingo: tüy tepe, siyah uçlu kıvrık gaga
    for (const [x, a] of [[-0.26, -0.55], [0.26, 0.55], [0, 0]]) oval(g, x, -1.03, 0.12, 0.27, '#FF6F9C', a, '#C23B6B', 0.05);
    head(g, '#FF9DBD', '#C23B6B');
    inHead(g, () => both((s) => { oval(g, s * 0.95, 0.42, 0.3, 0.56, '#FF6F9C', s * 0.35); oval(g, s * 0.42, -0.1, 0.32, 0.34, '#FFE9F0'); }));
    eyes(g, 0.42, -0.1, 0.15);
    const beak = () => { g.beginPath(); g.moveTo(-0.24, 0.08); g.quadraticCurveTo(0, -0.18, 0.24, 0.08); g.quadraticCurveTo(0.32, 0.5, 0.04, 0.86); g.quadraticCurveTo(-0.3, 0.56, -0.24, 0.08); g.closePath(); };
    beak(); g.fillStyle = '#FFF0D6'; g.fill();
    g.save(); beak(); g.clip(); oval(g, 0, 0.86, 0.5, 0.4, '#3B3240'); g.restore();
    beak(); g.strokeStyle = '#8C3355'; g.lineWidth = 0.055; g.lineJoin = 'round'; g.stroke();
    both((s) => oval(g, s * 0.09, 0.12, 0.03, 0.045, '#8C3355'));
  },
  '🦁': (g) => {                                  // aslan: kabarık yele
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; oval(g, Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0.27, 0.27, i % 2 ? '#D9702B' : '#C25A1D', 0, '#8A3B10', 0.05); }
    oval(g, 0, 0, 0.94, 0.94, '#D9702B');
    both((s) => { oval(g, s * 0.56, -0.62, 0.21, 0.21, '#FFC857', 0, '#B07A1A', 0.05); oval(g, s * 0.56, -0.61, 0.1, 0.1, '#FFE9C9'); });
    oval(g, 0, 0.06, 0.74, 0.72, '#FFC857', 0, '#B07A1A', 0.05);
    both((s) => oval(g, s * 0.17, 0.36, 0.26, 0.21, '#FFF4DE')); oval(g, 0, 0.56, 0.2, 0.13, '#FFF4DE');
    eyes(g, 0.32, -0.06, 0.15);
    poly(g, [[-0.13, 0.16], [0.13, 0.16], [0, 0.29]], '#8C4A33', '#8C4A33'); mouthW(g, 0.36, 0.13);
  },
  '🦍': (g) => {                                  // goril: tepe kabartısı, kaş çıkıntısı, geniş burun
    oval(g, 0, -0.84, 0.5, 0.36, '#59607A', 0, '#2F3447');
    both((s) => oval(g, s * 0.98, -0.02, 0.19, 0.22, '#8D93A8', 0, '#2F3447'));
    head(g, '#59607A', '#2F3447');
    both((s) => oval(g, s * 0.3, -0.1, 0.37, 0.32, '#A9AEC2')); oval(g, 0, 0.4, 0.62, 0.42, '#A9AEC2');
    g.beginPath(); g.moveTo(-0.62, -0.24); g.quadraticCurveTo(-0.3, -0.5, 0, -0.32); g.quadraticCurveTo(0.3, -0.5, 0.62, -0.24); g.strokeStyle = '#3E445B'; g.lineWidth = 0.13; g.lineCap = 'round'; g.stroke();
    both((s) => { if (shut(g, s * 0.31, -0.04, 0.13)) return; oval(g, s * 0.31, -0.04, 0.13, 0.155, INK); oval(g, s * 0.31 - 0.04, -0.1, 0.05, 0.05, '#FFF'); });
    both((s) => oval(g, s * 0.13, 0.22, 0.1, 0.075, '#3E445B')); smile(g, 0.36, 0.28);
  },
  '🐊': (g) => {                                  // timsah: tepede gözler, geniş burun, dişler
    both((s) => oval(g, s * 0.46, -0.78, 0.33, 0.33, '#3F9A5F', 0, '#1F5C38'));
    head(g, '#3F9A5F', '#1F5C38');
    for (const [x, y] of [[-0.22, -0.42], [0, -0.5], [0.22, -0.42], [0, -0.3]]) oval(g, x, y, 0.08, 0.06, '#2C7A49');
    both((s) => { oval(g, s * 0.46, -0.76, 0.22, 0.22, '#FFF3A8'); if (shut(g, s * 0.45, -0.76, 0.13)) return; oval(g, s * 0.44, -0.74, 0.09, 0.17, INK); oval(g, s * 0.44 - 0.03, -0.82, 0.045, 0.045, '#FFF'); });
    oval(g, 0, 0.3, 0.8, 0.5, '#5DBB78', 0, '#1F5C38', 0.055);
    both((s) => oval(g, s * 0.24, 0.02, 0.08, 0.06, '#1F5C38'));
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) { const y = 0.44 - x * x * 0.42; poly(g, [[x - 0.085, y], [x + 0.085, y], [x, y + 0.17]], '#FFF', '#FFF'); }
    g.beginPath(); g.moveTo(-0.68, 0.24); g.quadraticCurveTo(0, 0.62, 0.68, 0.24); g.strokeStyle = '#1F4A30'; g.lineWidth = 0.065; g.lineCap = 'round'; g.stroke();
  },
  '🐪': (g) => {                                  // deve: perçem, uzun kirpik, sarkık dudak
    both((s) => { oval(g, s * 0.76, -0.7, 0.16, 0.26, '#DDA965', s * 0.75, '#8F6129'); oval(g, s * 0.76, -0.69, 0.07, 0.15, '#F7D3B0', s * 0.75); });
    head(g, '#E6B873', '#8F6129');
    for (const [x, y, r] of [[-0.24, -0.86, 0.2], [0.24, -0.86, 0.2], [0, -0.96, 0.25], [0, -0.74, 0.2]]) oval(g, x, y, r, r * 0.9, '#A8703A');
    oval(g, 0, 0.42, 0.6, 0.47, '#F8DDB0', 0, '#C08D4C', 0.045);
    both((s) => { eyesLid(g, s); });
    both((s) => oval(g, s * 0.2, 0.24, 0.09, 0.045, '#8F6129', s * 0.4));
    line(g, 0, 0.32, 0, 0.5, '#8F6129', 0.05); mouthW(g, 0.5, 0.16);
  },
  '🦛': (g) => {                                  // su aygırı: kocaman burun, iki diş
    both((s) => { oval(g, s * 0.6, -0.86, 0.2, 0.2, '#A58BB8', 0, '#654B7A'); oval(g, s * 0.6, -0.85, 0.1, 0.1, '#F5B5C6'); });
    head(g, '#B29AC4', '#654B7A');
    eyes(g, 0.38, -0.34, 0.145);
    both((s) => poly(g, [[s * 0.2, 0.66], [s * 0.38, 0.62], [s * 0.35, 0.86], [s * 0.23, 0.87]], '#FFFBEF', '#D8CCB4'));
    oval(g, 0, 0.32, 0.86, 0.44, '#D3BFDF', 0, '#654B7A', 0.055);
    both((s) => { oval(g, s * 0.34, 0.12, 0.11, 0.085, '#654B7A'); oval(g, s * 0.64, 0.36, 0.13, 0.08, '#F3A9C0'); });
    g.beginPath(); g.moveTo(-0.42, 0.42); g.quadraticCurveTo(0, 0.66, 0.42, 0.42); g.strokeStyle = INK; g.lineWidth = 0.06; g.lineCap = 'round'; g.stroke();
  },

  // ---------- Dinozorlar (emojileri yok, adlarıyla anılırlar) ----------
  yavru: (g) => {                                 // yumurtadan bakan yavru: altta kırık kabuk, tepede kapak
    head(g, '#8FE3D0', '#3E9A8B');
    for (const [x, y, r] of [[-0.5, -0.42, 0.09], [0.52, -0.46, 0.1], [0.66, -0.2, 0.06]]) oval(g, x, y, r, r * 0.8, '#5FC4B0');
    inHead(g, () => { poly(g, [[-1.1, 0.5], [-0.7, 0.3], [-0.42, 0.56], [-0.12, 0.34], [0.18, 0.58], [0.46, 0.32], [0.74, 0.54], [1.1, 0.34], [1.1, 1.2], [-1.1, 1.2]], '#FFF6E0', '#CBB68C'); for (const [x, y, r] of [[-0.4, 0.78, 0.1], [0.36, 0.8, 0.12], [0.02, 0.72, 0.06]]) oval(g, x, y, r, r * 0.8, '#FFB98A'); });
    poly(g, [[-0.52, -0.72], [-0.3, -0.6], [-0.1, -0.78], [0.12, -0.6], [0.32, -0.76], [0.54, -0.66], [0.34, -1.08], [0, -1.24], [-0.34, -1.1]], '#FFF6E0', '#CBB68C');
    oval(g, 0.08, -0.98, 0.09, 0.07, '#FFB98A');
    eyes(g, 0.34, -0.12, 0.17); smile(g, 0.06, 0.18);
  },
  raptor: (g) => {                                // raptor: turuncu, tüylü ibik, çizgili yanak
    for (const [x, a, c] of [[-0.34, -0.6, '#3FA7D6'], [0.34, 0.6, '#3FA7D6'], [-0.14, -0.25, '#2C6E9E'], [0.14, 0.25, '#2C6E9E']]) oval(g, x, -0.98, 0.12, 0.3, c, a, '#1E4C70', 0.045);
    head(g, '#FF9A56', '#B5551C');
    inHead(g, () => { both((s) => { for (const y of [-0.3, 0.02, 0.34]) poly(g, [[s * 1.05, y - 0.09], [s * 1.05, y + 0.09], [s * 0.68, y + 0.03]], '#B5551C'); }); oval(g, 0, 0.76, 0.66, 0.48, '#FFE7C4'); });
    both((s) => { oval(g, s * 0.36, -0.12, 0.22, 0.24, '#FFE36B', 0, '#B5551C', 0.05); if (shut(g, s * 0.35, -0.12, 0.13)) return; oval(g, s * 0.34, -0.1, 0.085, 0.18, INK); oval(g, s * 0.34 - 0.03, -0.18, 0.04, 0.04, '#FFF'); });
    both((s) => oval(g, s * 0.1, 0.24, 0.035, 0.05, '#B5551C'));
    g.beginPath(); g.moveTo(-0.42, 0.42); g.quadraticCurveTo(0, 0.66, 0.42, 0.42); g.strokeStyle = INK; g.lineWidth = 0.06; g.lineCap = 'round'; g.stroke();
    both((s) => poly(g, [[s * 0.2, 0.52], [s * 0.32, 0.48], [s * 0.27, 0.64]], '#FFF', '#FFF'));
  },
  ptera: (g) => {                                 // pterodaktil: geriye uzanan ibik, kanatlar, sivri gaga
    both((s) => poly(g, [[s * 0.74, -0.2], [s * 1.28, -0.5], [s * 1.2, -0.02], [s * 1.26, 0.3], [s * 0.78, 0.42]], '#E0567A', '#8E2A48'));
    poly(g, [[-0.22, -0.8], [0.26, -0.78], [0.62, -1.26], [0.1, -1.14]], '#FFC94A', '#B5801A');
    head(g, '#F47A98', '#8E2A48');
    inHead(g, () => oval(g, 0, 0.92, 0.66, 0.4, '#FFD9E2'));
    eyes(g, 0.42, -0.14, 0.16);
    poly(g, [[-0.25, 0.04], [0.25, 0.04], [0, 0.88]], '#FFC94A', '#B5801A'); poly(g, [[-0.25, 0.04], [0.25, 0.04], [0, 0.88]], '#FFC94A');
    line(g, -0.17, 0.22, 0.17, 0.22, '#B5801A', 0.04); both((s) => oval(g, s * 0.08, 0.12, 0.03, 0.04, '#B5801A'));
  },
  trike: (g) => {                                 // triceratops: yelpaze yaka, üç boynuz, gaga
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i / 8 * 0.96); oval(g, Math.cos(a) * 1.08, Math.sin(a) * 1.02, 0.16, 0.16, '#FFE08A', 0, '#3B6BA5', 0.05); }
    g.beginPath(); g.arc(0, -0.02, 1.06, Math.PI * 0.98, Math.PI * 2.02); g.closePath(); g.fillStyle = '#7FB8F0'; g.fill(); g.strokeStyle = '#3B6BA5'; g.lineWidth = 0.06; g.stroke();
    oval(g, 0, 0.1, 0.84, 0.84, '#5E9BE0', 0, '#3B6BA5', 0.06); oval(g, 0, 0.62, 0.54, 0.32, '#CFE5FB');
    both((s) => poly(g, [[s * 0.26, -0.44], [s * 0.5, -0.36], [s * 0.6, -1.04]], '#FFF6E0', '#B79E70'));
    eyes(g, 0.4, 0.0, 0.15);
    poly(g, [[-0.12, 0.2], [0.12, 0.2], [0, -0.16]], '#FFF6E0', '#B79E70');
    poly(g, [[-0.2, 0.34], [0.2, 0.34], [0, 0.6]], '#FFC94A', '#B5801A'); smile(g, 0.6, 0.16);
  },
  stego: (g) => {                                 // stegosaurus: tepede sıra sıra plakalar
    for (const [x, y, k, a] of [[-0.74, -0.7, 0.8, -0.75], [0.74, -0.7, 0.8, 0.75], [-0.4, -0.94, 1, -0.38], [0.4, -0.94, 1, 0.38], [0, -1.0, 1.15, 0]]) {
      g.save(); g.translate(x, y); g.rotate(a); poly(g, [[-0.22 * k, 0.16], [-0.24 * k, -0.06], [0, -0.3 * k], [0.24 * k, -0.06], [0.22 * k, 0.16]], '#FF8A3D', '#A84A12'); g.restore();
    }
    head(g, '#A7D94C', '#5E8A1E');
    inHead(g, () => { oval(g, 0, 0.82, 0.76, 0.5, '#EAF7BE'); for (const [x, y, r] of [[-0.62, 0.2, 0.1], [0.62, 0.2, 0.1], [-0.74, -0.06, 0.07], [0.74, -0.06, 0.07], [0, -0.62, 0.11], [-0.24, -0.52, 0.06], [0.24, -0.52, 0.06]]) oval(g, x, y, r, r * 0.8, '#7FB52E'); });
    eyes(g, 0.36, -0.1, 0.16); both((s) => oval(g, s * 0.1, 0.24, 0.04, 0.05, '#5E8A1E')); smile(g, 0.34, 0.24);
  },
  trex: (g) => {                                  // T-rex: kaş çıkıntıları, kocaman dişli çene
    both((s) => poly(g, [[s * 0.18, -0.74], [s * 0.42, -1.12], [s * 0.72, -0.66]], '#C23A3A', '#6E1717'));
    head(g, '#E05252', '#6E1717');
    inHead(g, () => { for (const [x, y] of [[-0.16, -0.66], [0.16, -0.66], [0, -0.5]]) oval(g, x, y, 0.075, 0.06, '#B53030'); });
    both((s) => { oval(g, s * 0.42, -0.24, 0.21, 0.2, '#FFE36B', 0, '#6E1717', 0.05); line(g, s * 0.2, -0.36, s * 0.66, -0.5, '#6E1717', 0.11); if (shut(g, s * 0.41, -0.22, 0.12)) return; oval(g, s * 0.4, -0.2, 0.09, 0.14, INK); oval(g, s * 0.4 - 0.03, -0.26, 0.04, 0.04, '#FFF'); });
    oval(g, 0, 0.36, 0.76, 0.5, '#F07A6E', 0, '#6E1717', 0.055);
    both((s) => oval(g, s * 0.17, 0.08, 0.065, 0.05, '#6E1717'));
    g.beginPath(); g.moveTo(-0.6, 0.3); g.quadraticCurveTo(0, 0.44, 0.6, 0.3); g.quadraticCurveTo(0.4, 0.8, 0, 0.8); g.quadraticCurveTo(-0.4, 0.8, -0.6, 0.3); g.closePath(); g.fillStyle = '#7A1F2C'; g.fill(); g.strokeStyle = '#6E1717'; g.lineWidth = 0.05; g.lineJoin = 'round'; g.stroke();
    oval(g, 0, 0.7, 0.24, 0.1, '#FF8FA0');
    for (const x of [-0.42, -0.21, 0, 0.21, 0.42]) { const y = 0.375 - x * x * 0.3; poly(g, [[x - 0.09, y], [x + 0.09, y], [x, y + 0.16]], '#FFF'); }
  },
  parazor: (g) => {                               // parasaurolophus: arkaya kıvrılan boru ibik, ördek gagası
    for (const [c, w] of [['#5B3A8C', 0.5], ['#C79BFF', 0.38], ['#FF9ED2', 0.12]]) { g.beginPath(); g.moveTo(0, -0.6); g.quadraticCurveTo(0.12, -1.14, 0.74, -1.0); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
    head(g, '#A56FE8', '#5B3A8C');
    inHead(g, () => both((s) => { oval(g, s * 0.8, 0.12, 0.13, 0.1, '#FF9ED2'); oval(g, s * 0.72, -0.2, 0.08, 0.07, '#FF9ED2'); }));
    eyes(g, 0.4, -0.16, 0.16);
    oval(g, 0, 0.42, 0.62, 0.36, '#FFDFA0', 0, '#B5801A', 0.05); both((s) => oval(g, s * 0.16, 0.24, 0.06, 0.04, '#B5801A'));
    g.beginPath(); g.moveTo(-0.5, 0.42); g.quadraticCurveTo(0, 0.66, 0.5, 0.42); g.strokeStyle = INK; g.lineWidth = 0.055; g.lineCap = 'round'; g.stroke();
  },
  anki: (g) => {                                  // ankylosaurus: zırh yumruları, yan dikenler
    both((s) => { poly(g, [[s * 0.8, -0.5], [s * 1.28, -0.62], [s * 0.94, -0.18]], '#FFF0CC', '#7C5A34'); poly(g, [[s * 0.9, 0.1], [s * 1.28, 0.26], [s * 0.82, 0.46]], '#FFF0CC', '#7C5A34'); });
    head(g, '#C79A62', '#7C5A34');
    inHead(g, () => { for (const [x, y, r] of [[0, -0.76, 0.2], [-0.4, -0.66, 0.17], [0.4, -0.66, 0.17], [-0.2, -0.46, 0.13], [0.2, -0.46, 0.13], [-0.7, -0.4, 0.13], [0.7, -0.4, 0.13]]) oval(g, x, y, r, r * 0.8, '#8E6A42', 0, '#6B4B29', 0.04); oval(g, 0, 0.7, 0.7, 0.5, '#F0D6AC'); });
    eyes(g, 0.4, -0.06, 0.15); both((s) => oval(g, s * 0.12, 0.3, 0.05, 0.06, '#7C5A34')); smile(g, 0.42, 0.24);
  },
  spino: (g) => {                                 // spinosaurus: çizgili yelken, uzun dişli burun
    g.beginPath(); g.moveTo(-0.84, -0.46); g.quadraticCurveTo(-0.6, -1.3, 0, -1.3); g.quadraticCurveTo(0.6, -1.3, 0.84, -0.46); g.closePath(); g.fillStyle = '#FF7A4D'; g.fill(); g.strokeStyle = '#1F4F5C'; g.lineWidth = 0.07; g.lineJoin = 'round'; g.stroke();
    for (const a of [-0.55, -0.28, 0, 0.28, 0.55]) line(g, a * 0.9, -0.8, a * 1.05, -1.2 + Math.abs(a) * 0.3, '#B8401C', 0.06);
    head(g, '#3E97A8', '#1F4F5C');
    inHead(g, () => both((s) => { for (const y of [-0.2, 0.12]) poly(g, [[s * 1.05, y - 0.08], [s * 1.05, y + 0.1], [s * 0.7, y + 0.02]], '#1F6E7E'); }));
    both((s) => { oval(g, s * 0.38, -0.26, 0.19, 0.2, '#FFE36B', 0, '#1F4F5C', 0.05); if (shut(g, s * 0.37, -0.26, 0.12)) return; oval(g, s * 0.36, -0.24, 0.08, 0.15, INK); oval(g, s * 0.36 - 0.03, -0.31, 0.04, 0.04, '#FFF'); });
    oval(g, 0, 0.36, 0.5, 0.54, '#8CCFD8', 0, '#1F4F5C', 0.055); both((s) => oval(g, s * 0.13, 0.08, 0.05, 0.045, '#1F4F5C'));
    for (const x of [-0.27, -0.09, 0.09, 0.27]) { const y = 0.52 - x * x * 0.5; poly(g, [[x - 0.075, y], [x + 0.075, y], [x, y + 0.15]], '#FFF', '#FFF'); }
    g.beginPath(); g.moveTo(-0.4, 0.4); g.quadraticCurveTo(0, 0.66, 0.4, 0.4); g.strokeStyle = '#1F4F5C'; g.lineWidth = 0.055; g.lineCap = 'round'; g.stroke();
  },
  brakyo: (g) => {                                // brachiosaurus: alın kubbesi, ağzında yaprak
    oval(g, 0, -0.84, 0.44, 0.4, '#7B8FE8', 0, '#3C4A9A');
    head(g, '#7B8FE8', '#3C4A9A');
    oval(g, 0, -0.8, 0.36, 0.3, '#7B8FE8'); both((s) => oval(g, s * 0.13, -0.92, 0.055, 0.075, '#3C4A9A'));
    inHead(g, () => { oval(g, 0, 0.72, 0.74, 0.5, '#DDE3FF'); for (const [x, y, r] of [[-0.74, -0.24, 0.12], [0.74, -0.24, 0.12], [-0.82, 0.1, 0.08], [0.82, 0.1, 0.08], [-0.56, -0.52, 0.08], [0.56, -0.52, 0.08]]) oval(g, x, y, r, r * 0.8, '#5A6FD0'); });
    eyes(g, 0.42, -0.1, 0.16); smile(g, 0.3, 0.3);
    line(g, 0.2, 0.56, 0.6, 0.7, '#3F8A3A', 0.06);
    for (const [x, y, a] of [[0.4, 0.5, -0.5], [0.42, 0.76, 1.2], [0.62, 0.58, -0.2], [0.66, 0.8, 0.6]]) oval(g, x, y, 0.16, 0.08, '#6CC253', a, '#3F8A3A', 0.035);
  },
};

// ---------- Simgeler (birim ölçüde, merkez 0,0) ----------
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
const ICON = {
  coin: (g) => {                                  // altın: ortasında pati
    oval(g, 0, 0, 0.92, 0.92, '#FFC93C', 0, '#C48A12', 0.14); oval(g, 0, 0, 0.66, 0.66, '#FFDF73', 0, '#E3A61F', 0.07);
    oval(g, 0, 0.18, 0.27, 0.21, '#C48A12'); for (const [x, y] of [[-0.33, -0.06], [-0.12, -0.27], [0.12, -0.27], [0.33, -0.06]]) oval(g, x, y, 0.1, 0.12, '#C48A12');
  },
  hammer: (g) => {                                // oyuncak çekiç
    g.save(); g.rotate(0.6); box(g, -0.12, -0.35, 0.24, 1.35, 0.1); g.fillStyle = '#D8A066'; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.1; g.stroke();
    box(g, -0.62, -0.95, 1.24, 0.66, 0.16); g.fillStyle = '#FF6B7D'; g.fill(); g.stroke();
    for (const x of [-0.62, 0.38]) { box(g, x, -0.95, 0.24, 0.66, 0.1); g.fillStyle = '#FFE08A'; g.fill(); g.stroke(); } g.restore();
  },
  shake: (g) => {                                 // sallanan kap
    g.save(); g.rotate(0.16); oval(g, -0.2, 0.4, 0.27, 0.27, '#FFE04F', 0, '#E9A800', 0.06); oval(g, 0.24, 0.3, 0.24, 0.24, '#FF8A7A', 0, '#B8483A', 0.06);
    g.beginPath(); g.moveTo(-0.58, -0.5); g.lineTo(-0.58, 0.5); g.quadraticCurveTo(-0.58, 0.76, -0.34, 0.76); g.lineTo(0.34, 0.76); g.quadraticCurveTo(0.58, 0.76, 0.58, 0.5); g.lineTo(0.58, -0.5);
    g.strokeStyle = INK; g.lineWidth = 0.14; g.lineCap = g.lineJoin = 'round'; g.stroke(); g.restore();
    both((s) => { g.strokeStyle = '#FFF'; g.lineWidth = 0.13; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 1.02, s < 0 ? Math.PI - 0.5 : -0.5, s < 0 ? Math.PI + 0.5 : 0.5); g.stroke(); });
  },
  gift: (g) => {                                  // hediye kutusu
    g.strokeStyle = INK; g.lineWidth = 0.1; g.lineJoin = 'round';
    both((s) => oval(g, s * 0.3, -0.66, 0.3, 0.19, '#FFD93D', s * -0.4, INK, 0.09));
    box(g, -0.72, -0.12, 1.44, 1.02, 0.12); g.fillStyle = '#FFFFFF'; g.fill(); g.stroke(); box(g, -0.88, -0.48, 1.76, 0.42, 0.12); g.fillStyle = '#FFF3C4'; g.fill(); g.stroke();
    box(g, -0.16, -0.48, 0.32, 1.38, 0.02); g.fillStyle = '#FFC02E'; g.fill();
  },
  hand: (g) => {                                  // beyaz eldiven, işaret parmağı yukarı (uç: 0,-1)
    const parts = () => {
      box(g, -0.19, -1, 0.38, 1.3, 0.19); g.fill(); g.stroke();
      box(g, 0.12, -0.3, 0.34, 0.6, 0.17); g.fill(); g.stroke();
      box(g, 0.38, -0.2, 0.32, 0.6, 0.16); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(-0.4, 0.16, 0.19, 0.38, -0.55, 0, TAU); g.fill(); g.stroke();
      box(g, -0.42, 0, 1.1, 0.78, 0.3); g.fill(); g.stroke();
    };
    g.lineJoin = 'round'; g.lineWidth = 0.18; g.strokeStyle = INK; g.fillStyle = '#FFF'; parts();
    g.lineWidth = 0.01; g.strokeStyle = '#FFF'; parts();
    line(g, 0.2, -0.02, 0.2, 0.2, '#C9C2CE', 0.06); line(g, 0.45, 0.02, 0.45, 0.2, '#C9C2CE', 0.06);
    box(g, -0.36, 0.7, 0.98, 0.3, 0.12); g.fillStyle = '#FF7D92'; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.09; g.stroke();
  },
  moves: (g) => {                                 // atış hakkı: aşağı bırakılan top
    oval(g, 0, -0.38, 0.56, 0.56, '#FFD93D', 0, '#C48A12', 0.12); oval(g, -0.2, -0.6, 0.15, 0.09, 'rgba(255,255,255,0.75)', -0.6);
    for (const [c, w] of [[INK, 0.42], ['#FFFFFF', 0.2]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-0.36, 0.5); g.lineTo(0, 0.82); g.lineTo(0.36, 0.5); g.stroke(); }
  },
  crown: (g) => {                                 // rekor tacı
    g.beginPath(); g.moveTo(-0.8, 0.6); g.lineTo(-0.95, -0.4); g.lineTo(-0.42, 0.02); g.lineTo(0, -0.75); g.lineTo(0.42, 0.02); g.lineTo(0.95, -0.4); g.lineTo(0.8, 0.6); g.closePath();
    g.fillStyle = '#FFD23F'; g.fill(); g.strokeStyle = '#C48A12'; g.lineWidth = 0.13; g.lineJoin = 'round'; g.stroke();
    for (const [x, c] of [[-0.45, '#4D96FF'], [0, '#FF6B6B'], [0.45, '#4D96FF']]) oval(g, x, 0.3, 0.12, 0.12, c);
  },
  full: (g) => {                                  // ağzına kadar dolu kap, taşan toplar
    const ball = (x, y, r, f, e) => { oval(g, x, y, r, r, f, 0, e, 0.06); oval(g, x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.15, 'rgba(255,255,255,0.6)', -0.6); };
    ball(-0.02, -0.72, 0.28, '#FF8A7A', '#B8483A'); ball(-0.42, -0.36, 0.3, '#FFE04F', '#E9A800'); ball(0.38, -0.34, 0.32, '#8EDB8E', '#4C8A3A');
    ball(-0.4, 0.2, 0.32, '#FFB0C6', '#D9607F'); ball(0.28, 0.24, 0.36, '#7CC6FF', '#1F62A3'); ball(-0.32, 0.72, 0.26, '#C584EE', '#7A3BA3'); ball(0.3, 0.74, 0.24, '#FFB04D', '#D98324');
    g.beginPath(); g.moveTo(-0.84, -0.3); g.lineTo(-0.84, 0.8); g.quadraticCurveTo(-0.84, 1, -0.64, 1); g.lineTo(0.64, 1); g.quadraticCurveTo(0.84, 1, 0.84, 0.8); g.lineTo(0.84, -0.3);
    g.strokeStyle = INK; g.lineWidth = 0.13; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
    for (let x = -1; x < 0.95; x += 0.36) line(g, x, -0.3, x + 0.18, -0.3, '#FF4646', 0.09);
  },
};
export function drawIcon(g, name, x, y, r, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(r, r); ICON[name](g); g.restore();
}
