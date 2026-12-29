// Ses: kısa efekt tonları ve sentezlenmiş hayvan sesleri (yayında gerçek CC0 kayıtlarla değiştirilecek)

import { NOTES } from './config.js';
import { S } from './state.js';

let actx = null;
const bus = { sfx: null, music: null };           // iki kanal -> sıkıştırıcı -> hoparlör
export function initAudio(ctx) {                  // ölçüm betiği kendi bağlamını verir
  actx = ctx;
  const out = actx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.connect(actx.destination);
  for (const k of ['sfx', 'music']) { bus[k] = actx.createGain(); bus[k].connect(out); }
  applyVolume();
}
export function applyVolume() {
  if (!actx) return;
  for (const [k, v] of [['sfx', 1], ['music', 0.55]]) bus[k].gain.setTargetAtTime(S.save.opt[k] ? v : 0, actx.currentTime, 0.03);
}
export function unlockAudio() {
  if (!actx) { try { initAudio(new (window.AudioContext || window.webkitAudioContext)()); } catch (e) {} }
  if (actx && actx.state === 'suspended') syncAudio();
}
function tone(freq, dur, type = 'sine', vol = 0.18, slide = 0, delay = 0) {
  if (!actx || !S.audioOn || S.paused) return;
  const t = actx.currentTime + delay;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus.sfx);
  o.start(t); o.stop(t + dur + 0.02);
}
// ---- Hayvan sesleri (sentez; yayında gerçek CC0 kayıtlarla değiştirilecek) ----
// voice: osilatör + frekans eğrisi + isteğe bağlı filtre/vibrato/tremolo
function voice(o, delay = 0, gainMul = 1) {
  if (!actx || !S.audioOn || S.paused) return;
  const t0 = actx.currentTime + delay, dur = o.dur;
  const osc = actx.createOscillator(), g = actx.createGain();
  osc.type = o.type || 'sine';
  o.f.forEach(([t, f], i) => i ? osc.frequency.exponentialRampToValueAtTime(f, t0 + t * dur) : osc.frequency.setValueAtTime(f, t0));
  let node = osc;
  if (o.vib) {                                   // vibrato
    const l = actx.createOscillator(), lg = actx.createGain();
    l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1];
    l.connect(lg).connect(osc.frequency); l.start(t0); l.stop(t0 + dur + 0.05);
  }
  if (o.filt) {                                  // formant/filtre
    const bq = actx.createBiquadFilter();
    bq.type = o.filt.type; bq.Q.value = o.filt.Q || 1;
    o.filt.f.forEach(([t, f], i) => i ? bq.frequency.exponentialRampToValueAtTime(f, t0 + t * dur) : bq.frequency.setValueAtTime(f, t0));
    node.connect(bq); node = bq;
  }
  const vol = (o.vol || 0.2) * gainMul, atk = o.atk || 0.02;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
  g.gain.setValueAtTime(vol, t0 + Math.max(atk, dur * (o.hold || 0.5)));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  if (o.trem) {                                  // tremolo (hırıltı)
    const l = actx.createOscillator(), lg = actx.createGain(), tg = actx.createGain();
    l.frequency.value = o.trem[0]; lg.gain.value = o.trem[1]; tg.gain.value = 1 - o.trem[1];
    l.connect(lg).connect(tg.gain); node.connect(tg); node = tg; l.start(t0); l.stop(t0 + dur + 0.05);
  }
  node.connect(g).connect(bus.sfx);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
let noiseBuf = null;
function noise(o, delay = 0, gainMul = 1) {
  if (!actx || !S.audioOn || S.paused) return;
  if (!noiseBuf) {
    noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = actx.currentTime + delay, src = actx.createBufferSource(), bq = actx.createBiquadFilter(), g = actx.createGain();
  src.buffer = noiseBuf; bq.type = o.filt; bq.frequency.value = o.f; bq.Q.value = o.Q || 1;
  const vol = (o.vol || 0.15) * gainMul;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + (o.atk || 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  src.connect(bq).connect(g).connect(bus[o.bus || 'sfx']); src.start(t0); src.stop(t0 + o.dur + 0.05);
}
const SND = {
  // civciv: cik cik
  '🐣': (m) => { for (const d of [0, 0.14]) voice({ type: 'sine', f: [[0, 2600], [0.5, 3400], [1, 2900]], dur: 0.09, vol: 0.14, hold: 0.3 }, d, m); },
  // fare: ince ciik
  '🐭': (m) => voice({ type: 'sine', f: [[0, 3200], [0.4, 4000], [1, 3500]], dur: 0.2, vol: 0.1, vib: [28, 180] }, 0, m),
  // tavşan: boing
  '🐰': (m) => voice({ type: 'triangle', f: [[0, 180], [0.35, 620], [1, 300]], dur: 0.35, vol: 0.2, vib: [14, 25] }, 0, m),
  // kedi: miyav
  '🐱': (m) => voice({ type: 'sawtooth', f: [[0, 520], [0.35, 820], [1, 480]], dur: 0.6, vol: 0.2, atk: 0.06, hold: 0.55,
    filt: { type: 'bandpass', Q: 4, f: [[0, 700], [0.35, 1900], [1, 800]] }, vib: [6, 12] }, 0, m),
  // köpek: hav hav
  '🐶': (m) => { for (const d of [0, 0.24]) {
    voice({ type: 'sawtooth', f: [[0, 330], [0.3, 380], [1, 190]], dur: 0.16, vol: 0.28, atk: 0.01, hold: 0.3,
      filt: { type: 'lowpass', Q: 2, f: [[0, 1400], [1, 600]] } }, d, m);
    noise({ filt: 'bandpass', f: 900, Q: 1.5, dur: 0.08, vol: 0.06 }, d, m);
  } },
  // tilki: kısa havlama
  '🦊': (m) => { for (const d of [0, 0.18]) voice({ type: 'sawtooth', f: [[0, 700], [0.4, 1250], [1, 650]], dur: 0.14, vol: 0.18, hold: 0.3,
    filt: { type: 'bandpass', Q: 3, f: [[0, 1200], [1, 1600]] } }, d, m); },
  // panda: hap-şu!
  '🐼': (m) => { voice({ type: 'triangle', f: [[0, 400], [1, 700]], dur: 0.22, vol: 0.12, atk: 0.1, hold: 0.8 }, 0, m);
           noise({ filt: 'highpass', f: 2500, dur: 0.3, vol: 0.22, atk: 0.005 }, 0.28, m); },
  // koala: esneme
  '🐨': (m) => voice({ type: 'triangle', f: [[0, 420], [0.3, 480], [1, 240]], dur: 0.9, vol: 0.18, atk: 0.15, hold: 0.6,
    filt: { type: 'lowpass', Q: 1, f: [[0, 1200], [1, 500]] }, vib: [5, 8] }, 0, m),
  // aslan: minik, korkutmayan kükreme
  '🦁': (m) => { voice({ type: 'sawtooth', f: [[0, 160], [0.4, 190], [1, 110]], dur: 0.7, vol: 0.25, atk: 0.12, hold: 0.5,
    filt: { type: 'lowpass', Q: 1, f: [[0, 700], [1, 400]] }, trem: [28, 0.5] }, 0, m);
           noise({ filt: 'lowpass', f: 600, dur: 0.6, vol: 0.06, atk: 0.1 }, 0, m); },
  // ayı: hımm
  '🐻': (m) => voice({ type: 'triangle', f: [[0, 150], [0.5, 170], [1, 120]], dur: 0.6, vol: 0.28, atk: 0.08, hold: 0.6,
    filt: { type: 'lowpass', Q: 1, f: [[0, 600], [1, 400]] }, vib: [4, 4] }, 0, m),
  // balina: şarkı + fıskiye
  '🐳': (m) => { voice({ type: 'sine', f: [[0, 300], [0.4, 620], [1, 380]], dur: 1.2, vol: 0.2, atk: 0.25, hold: 0.6, vib: [3, 15] }, 0, m);
           noise({ filt: 'bandpass', f: 1800, Q: 0.7, dur: 0.5, vol: 0.12, atk: 0.05 }, 0.9, m); },
  // --- Çiftlik ---
  // koyun: meee
  '🐑': (m) => voice({ type: 'sawtooth', f: [[0, 330], [0.2, 360], [1, 300]], dur: 0.7, vol: 0.18, atk: 0.05, hold: 0.6,
    filt: { type: 'bandpass', Q: 3, f: [[0, 900], [1, 1100]] }, trem: [9, 0.6] }, 0, m),
  // keçi: meeh (daha ince, hızlı titreşim)
  '🐐': (m) => voice({ type: 'sawtooth', f: [[0, 480], [0.3, 540], [1, 420]], dur: 0.55, vol: 0.16, atk: 0.04, hold: 0.5,
    filt: { type: 'bandpass', Q: 3, f: [[0, 1300], [1, 1500]] }, trem: [16, 0.7] }, 0, m),
  // lama: yumuşak, inişli "hımmm"
  '🦙': (m) => voice({ type: 'triangle', f: [[0, 340], [0.35, 460], [1, 290]], dur: 0.7, vol: 0.24, atk: 0.08, hold: 0.6,
    filt: { type: 'lowpass', Q: 2, f: [[0, 900], [0.4, 1300], [1, 700]] }, vib: [7, 14] }, 0, m),
  // at: kişneme
  '🐴': (m) => voice({ type: 'sawtooth', f: [[0, 900], [0.2, 1200], [1, 380]], dur: 0.9, vol: 0.15, atk: 0.03, hold: 0.4,
    filt: { type: 'bandpass', Q: 3, f: [[0, 1800], [1, 900]] }, vib: [12, 70] }, 0, m),
  // inek: möö
  '🐄': (m) => voice({ type: 'sawtooth', f: [[0, 150], [0.3, 165], [1, 115]], dur: 1.0, vol: 0.28, atk: 0.12, hold: 0.6,
    filt: { type: 'lowpass', Q: 2, f: [[0, 400], [0.4, 900], [1, 350]] } }, 0, m),
  // --- Orman ---
  // tırtıl: minik "blup"
  '🐛': (m) => voice({ type: 'sine', f: [[0, 500], [1, 1100]], dur: 0.12, vol: 0.15, hold: 0.2 }, 0, m),
  // kurbağa: vırak vırak
  '🐸': (m) => { for (const d of [0, 0.25]) voice({ type: 'square', f: [[0, 180], [1, 140]], dur: 0.16, vol: 0.12, hold: 0.5,
    filt: { type: 'lowpass', Q: 3, f: [[0, 900], [1, 500]] }, trem: [45, 0.8] }, d, m); },
  // papağan: cıvıl ıslık
  '🦜': (m) => { voice({ type: 'sine', f: [[0, 1500], [0.5, 2600], [1, 1900]], dur: 0.18, vol: 0.14, hold: 0.4 }, 0, m);
                 voice({ type: 'sine', f: [[0, 2200], [0.5, 1400], [1, 2400]], dur: 0.22, vol: 0.14, hold: 0.4 }, 0.2, m); },
  // maymun: uu-aa
  '🐒': (m) => { voice({ type: 'triangle', f: [[0, 420], [1, 750]], dur: 0.22, vol: 0.18, filt: { type: 'bandpass', Q: 2, f: [[0, 700], [1, 1300]] } }, 0, m);
                 voice({ type: 'triangle', f: [[0, 800], [1, 450]], dur: 0.25, vol: 0.18, filt: { type: 'bandpass', Q: 2, f: [[0, 1400], [1, 800]] } }, 0.24, m); },
  // kaplan: minik hırlama
  '🐯': (m) => voice({ type: 'sawtooth', f: [[0, 180], [0.4, 210], [1, 130]], dur: 0.6, vol: 0.22, atk: 0.1, hold: 0.5,
    filt: { type: 'lowpass', Q: 1, f: [[0, 800], [1, 450]] }, trem: [24, 0.5] }, 0, m),
  // zebra: kısa kişneme-havlama
  '🦓': (m) => { for (const d of [0, 0.2]) voice({ type: 'sawtooth', f: [[0, 700], [0.4, 950], [1, 500]], dur: 0.17, vol: 0.15, hold: 0.3,
    filt: { type: 'bandpass', Q: 3, f: [[0, 1300], [1, 900]] } }, d, m); },
  // zürafa: tatlı bir "mm-hm"
  '🦒': (m) => { voice({ type: 'sine', f: [[0, 520], [1, 640]], dur: 0.2, vol: 0.15 }, 0, m);
                 voice({ type: 'sine', f: [[0, 640], [1, 480]], dur: 0.3, vol: 0.15 }, 0.22, m); },
  // gergedan: burun çekme + homurtu
  '🦏': (m) => { noise({ filt: 'lowpass', f: 500, dur: 0.3, vol: 0.25, atk: 0.03 }, 0, m);
                 voice({ type: 'triangle', f: [[0, 120], [1, 90]], dur: 0.35, vol: 0.25 }, 0.1, m); },
  // fil: borazan
  '🐘': (m) => voice({ type: 'sawtooth', f: [[0, 420], [0.3, 760], [1, 600]], dur: 0.9, vol: 0.2, atk: 0.06, hold: 0.6,
    filt: { type: 'bandpass', Q: 2, f: [[0, 1200], [1, 1600]] }, vib: [7, 25] }, 0, m),
  // ---- Okyanus ----
  // balık: "blup blup"
  '🐟': (m) => { for (const d of [0, 0.13]) voice({ type: 'sine', f: [[0, 420 + d * 800], [1, 980 + d * 800]], dur: 0.09, vol: 0.16, hold: 0.2 }, d, m); },
  // çizgili balık: neşeli üç baloncuk
  '🐠': (m) => { [600, 800, 1050].forEach((f, i) => voice({ type: 'sine', f: [[0, f], [1, f * 1.7]], dur: 0.08, vol: 0.14, hold: 0.2 }, i * 0.1, m)); },
  // yengeç: kıskaç "tık tık"
  '🦀': (m) => { for (const d of [0, 0.11, 0.3, 0.41]) { noise({ filt: 'bandpass', f: 2600, Q: 4, dur: 0.05, vol: 0.3, atk: 0.003 }, d, m); voice({ type: 'triangle', f: [[0, 1500], [1, 800]], dur: 0.04, vol: 0.12, atk: 0.004, hold: 0.2 }, d, m); } },
  // kaplumbağa: yavaş, kalın "mmp"
  '🐢': (m) => voice({ type: 'triangle', f: [[0, 230], [0.5, 290], [1, 200]], dur: 0.5, vol: 0.24, atk: 0.08, filt: { type: 'lowpass', f: [[0, 700], [1, 500]] } }, 0, m),
  // ahtapot: "vıck vıck" vantuz
  '🐙': (m) => { for (const d of [0, 0.17, 0.34]) voice({ type: 'triangle', f: [[0, 260], [0.6, 520], [1, 1100]], dur: 0.12, vol: 0.18, hold: 0.4, filt: { type: 'lowpass', Q: 4, f: [[0, 600], [1, 1800]] } }, d, m); },
  // yunus: ıslık + tıkırtı
  '🐬': (m) => { voice({ type: 'sine', f: [[0, 1600], [0.5, 3200], [1, 2200]], dur: 0.32, vol: 0.11 }, 0, m);
                 for (let i = 0; i < 6; i++) voice({ type: 'triangle', f: [[0, 2600], [1, 2000]], dur: 0.03, vol: 0.1, atk: 0.004, hold: 0.2 }, 0.36 + i * 0.045, m); },
  // fok: "ark ark"
  '🦭': (m) => { for (const d of [0, 0.26]) voice({ type: 'sawtooth', f: [[0, 330], [0.3, 460], [1, 300]], dur: 0.2, vol: 0.18, hold: 0.5, filt: { type: 'bandpass', Q: 2, f: [[0, 700], [0.4, 1300], [1, 700]] }, trem: [38, 0.35] }, d, m); },
  // köpekbalığı: komik iki kalın nota + "hap"
  '🦈': (m) => { voice({ type: 'triangle', f: [[0, 150], [1, 190]], dur: 0.35, vol: 0.26 }, 0, m); noise({ filt: 'bandpass', f: 1400, Q: 1, dur: 0.09, vol: 0.25 }, 0.36, m); },
  // balina: uzun şarkı
  '🐋': (m) => voice({ type: 'sine', f: [[0, 260], [0.4, 520], [0.7, 400], [1, 240]], dur: 1.2, vol: 0.22, atk: 0.15, hold: 0.6, vib: [5, 10] }, 0, m),
  // mavi balina: su fışkırtma + şarkı
  '🐳': (m) => { noise({ filt: 'highpass', f: 1800, dur: 0.5, vol: 0.14, atk: 0.08 }, 0, m); voice({ type: 'sine', f: [[0, 380], [0.5, 640], [1, 340]], dur: 0.9, vol: 0.2, atk: 0.12, hold: 0.6, vib: [5, 12] }, 0.3, m); },
  // ---- Kutup gecesi ----
  // penguen: genizden "gak"
  '🐧': (m) => { for (const d of [0, 0.2]) voice({ type: 'sawtooth', f: [[0, 420], [0.4, 520], [1, 360]], dur: 0.15, vol: 0.16, hold: 0.5, filt: { type: 'bandpass', Q: 3, f: [[0, 1100], [1, 900]] }, trem: [45, 0.3] }, d, m); },
  // baykuş: "hu-huu"
  '🦉': (m) => { voice({ type: 'sine', f: [[0, 390], [1, 370]], dur: 0.16, vol: 0.22, atk: 0.04 }, 0, m); voice({ type: 'sine', f: [[0, 400], [0.3, 430], [1, 350]], dur: 0.55, vol: 0.24, atk: 0.06, hold: 0.6 }, 0.26, m); },
  // kurt: uluma
  '🐺': (m) => voice({ type: 'triangle', f: [[0, 260], [0.3, 520], [0.7, 500], [1, 300]], dur: 1.1, vol: 0.22, atk: 0.1, hold: 0.7, vib: [5, 8] }, 0, m),
  // geyik: kısa böğürme
  '🦌': (m) => voice({ type: 'sawtooth', f: [[0, 240], [0.4, 330], [1, 210]], dur: 0.55, vol: 0.18, atk: 0.06, filt: { type: 'bandpass', Q: 2, f: [[0, 600], [0.4, 1000], [1, 500]] } }, 0, m),
  // kutup ayısı: kalın homurtu
  '🐻': (m) => voice({ type: 'sawtooth', f: [[0, 110], [0.4, 150], [1, 90]], dur: 0.7, vol: 0.26, atk: 0.08, filt: { type: 'lowpass', Q: 2, f: [[0, 500], [0.4, 800], [1, 350]] }, trem: [24, 0.4] }, 0, m),
  // dağ koçu: kalın "mee"
  '🐏': (m) => voice({ type: 'sawtooth', f: [[0, 210], [0.25, 235], [1, 180]], dur: 0.7, vol: 0.22, atk: 0.05, hold: 0.6, filt: { type: 'bandpass', Q: 2, f: [[0, 700], [1, 900]] }, trem: [10, 0.55] }, 0, m),
  // kar parsı: mırıltılı kükreme
  '🐆': (m) => voice({ type: 'sawtooth', f: [[0, 190], [0.3, 260], [1, 140]], dur: 0.65, vol: 0.22, atk: 0.06, filt: { type: 'bandpass', Q: 2, f: [[0, 600], [0.3, 1200], [1, 500]] }, trem: [30, 0.35] }, 0, m),
  // bizon: derin böğürtü
  '🦬': (m) => voice({ type: 'sawtooth', f: [[0, 95], [0.5, 125], [1, 80]], dur: 0.9, vol: 0.28, atk: 0.12, filt: { type: 'lowpass', Q: 2, f: [[0, 400], [0.5, 650], [1, 300]] } }, 0, m),
  // mamut: kalın boru sesi
  '🦣': (m) => voice({ type: 'sawtooth', f: [[0, 260], [0.3, 480], [1, 340]], dur: 1.0, vol: 0.22, atk: 0.08, hold: 0.6, filt: { type: 'bandpass', Q: 2, f: [[0, 800], [1, 1200]] }, vib: [6, 16] }, 0, m),
  // ---- Safari ----
  // bukalemun: dil şaklatma
  '🦎': (m) => { voice({ type: 'sine', f: [[0, 700], [0.5, 1500], [1, 500]], dur: 0.12, vol: 0.16, hold: 0.3 }, 0, m); noise({ filt: 'bandpass', f: 2200, Q: 3, dur: 0.05, vol: 0.18, atk: 0.003 }, 0.12, m); },
  // kirpi: "hıf hıf" koklama
  '🦔': (m) => { for (const d of [0, 0.14, 0.28]) noise({ filt: 'bandpass', f: 1300 + d * 1500, Q: 2, dur: 0.1, vol: 0.2, atk: 0.02 }, d, m); },
  // mirket: hızlı nöbetçi ciyaklaması
  '🦡': (m) => { for (const d of [0, 0.12, 0.24]) voice({ type: 'triangle', f: [[0, 1100], [0.4, 1650], [1, 1200]], dur: 0.09, vol: 0.17, hold: 0.3 }, d, m); },
  // yılan: tıss
  '🐍': (m) => { noise({ filt: 'highpass', f: 4200, dur: 0.6, vol: 0.16, atk: 0.08 }, 0, m); voice({ type: 'sine', f: [[0, 500], [1, 320]], dur: 0.35, vol: 0.08, vib: [22, 40] }, 0.05, m); },
  // flamingo: genizden korna
  '🦩': (m) => { for (const d of [0, 0.2]) voice({ type: 'sawtooth', f: [[0, 480], [0.4, 600], [1, 440]], dur: 0.16, vol: 0.16, hold: 0.5, filt: { type: 'bandpass', Q: 4, f: [[0, 1000], [1, 1400]] } }, d, m); },
  // goril: göğüs dövme + "uh"
  '🦍': (m) => { for (let i = 0; i < 5; i++) voice({ type: 'sine', f: [[0, 170], [1, 90]], dur: 0.09, vol: 0.28, atk: 0.005, hold: 0.2 }, i * 0.09, m); voice({ type: 'triangle', f: [[0, 190], [0.4, 250], [1, 160]], dur: 0.3, vol: 0.22, atk: 0.04 }, 0.5, m); },
  // timsah: derin hırıltı + "hap"
  '🐊': (m) => { voice({ type: 'sawtooth', f: [[0, 90], [0.5, 110], [1, 75]], dur: 0.5, vol: 0.24, atk: 0.06, filt: { type: 'lowpass', Q: 2, f: [[0, 500], [1, 350]] }, trem: [18, 0.5] }, 0, m); noise({ filt: 'bandpass', f: 1100, Q: 1.5, dur: 0.07, vol: 0.28, atk: 0.003 }, 0.52, m); },
  // deve: homurdanarak uzayan "möörr"
  '🐪': (m) => voice({ type: 'sawtooth', f: [[0, 170], [0.3, 230], [0.7, 200], [1, 140]], dur: 0.9, vol: 0.22, atk: 0.08, hold: 0.6, filt: { type: 'bandpass', Q: 2, f: [[0, 500], [0.4, 900], [1, 500]] }, trem: [13, 0.45] }, 0, m),
  // su aygırı: kalın "ho ho ho"
  '🦛': (m) => { for (const d of [0, 0.22, 0.42]) voice({ type: 'sawtooth', f: [[0, 130], [0.3, 145], [1, 95]], dur: 0.19, vol: 0.28, hold: 0.4, filt: { type: 'lowpass', Q: 2, f: [[0, 700], [1, 350]] } }, d, m); },
  // ---- Dinozorlar ----
  // yavru: yumurta çıtırtısı + "pip?"
  yavru: (m) => { for (const d of [0, 0.07]) noise({ filt: 'highpass', f: 3500, dur: 0.03, vol: 0.2, atk: 0.002 }, d, m); voice({ type: 'sine', f: [[0, 1400], [0.6, 1900], [1, 2300]], dur: 0.16, vol: 0.14, hold: 0.4 }, 0.14, m); },
  // raptor: iki kısa çığlık
  raptor: (m) => { for (const d of [0, 0.17]) voice({ type: 'sawtooth', f: [[0, 900], [0.3, 1500], [1, 800]], dur: 0.13, vol: 0.13, hold: 0.3, filt: { type: 'bandpass', Q: 3, f: [[0, 1600], [1, 1200]] }, trem: [40, 0.3] }, d, m); },
  // pterodaktil: uzun, süzülen çığlık
  ptera: (m) => voice({ type: 'sawtooth', f: [[0, 1300], [0.25, 1900], [1, 950]], dur: 0.45, vol: 0.12, atk: 0.03, hold: 0.5, filt: { type: 'bandpass', Q: 4, f: [[0, 1700], [1, 1300]] }, vib: [16, 60] }, 0, m),
  // triceratops: burnundan homurtu + "muuh"
  trike: (m) => { noise({ filt: 'lowpass', f: 700, dur: 0.16, vol: 0.2, atk: 0.02 }, 0, m); voice({ type: 'sawtooth', f: [[0, 200], [0.4, 270], [1, 170]], dur: 0.45, vol: 0.2, atk: 0.05, filt: { type: 'bandpass', Q: 2, f: [[0, 600], [1, 900]] } }, 0.16, m); },
  // stegosaurus: yumuşak, inişli "ooh"
  stego: (m) => voice({ type: 'triangle', f: [[0, 260], [0.4, 350], [1, 210]], dur: 0.6, vol: 0.26, atk: 0.08, hold: 0.6, filt: { type: 'lowpass', Q: 2, f: [[0, 700], [1, 500]] }, vib: [5, 8] }, 0, m),
  // T-rex: kükreme (korkutmayan boyda)
  trex: (m) => { voice({ type: 'sawtooth', f: [[0, 130], [0.3, 230], [1, 85]], dur: 0.85, vol: 0.26, atk: 0.06, hold: 0.55, filt: { type: 'bandpass', Q: 1.5, f: [[0, 500], [0.3, 1100], [1, 400]] }, trem: [32, 0.45] }, 0, m); noise({ filt: 'lowpass', f: 900, dur: 0.7, vol: 0.09, atk: 0.08 }, 0, m); },
  // parasaurolophus: ibiğinden boru sesi, iki nota
  parazor: (m) => { voice({ type: 'triangle', f: [[0, 290], [1, 300]], dur: 0.3, vol: 0.22, atk: 0.04, hold: 0.7 }, 0, m); voice({ type: 'triangle', f: [[0, 435], [0.7, 440], [1, 390]], dur: 0.55, vol: 0.22, atk: 0.04, hold: 0.7, vib: [6, 7] }, 0.3, m); },
  // ankylosaurus: kuyruk topuzu "tok tok" + homurtu
  anki: (m) => { for (const d of [0, 0.16]) voice({ type: 'triangle', f: [[0, 240], [1, 90]], dur: 0.1, vol: 0.32, atk: 0.004, hold: 0.2 }, d, m); voice({ type: 'sawtooth', f: [[0, 120], [1, 95]], dur: 0.35, vol: 0.2, atk: 0.05, filt: { type: 'lowpass', f: [[0, 500], [1, 350]] } }, 0.34, m); },
  // spinosaurus: tıslayan derin kükreme
  spino: (m) => { noise({ filt: 'highpass', f: 3000, dur: 0.35, vol: 0.09, atk: 0.05 }, 0, m); voice({ type: 'sawtooth', f: [[0, 105], [0.4, 165], [1, 75]], dur: 0.8, vol: 0.26, atk: 0.1, filt: { type: 'lowpass', Q: 2, f: [[0, 500], [0.4, 900], [1, 350]] }, trem: [22, 0.4] }, 0.1, m); },
  // brachiosaurus: uzaktan gelen, balina gibi uzun çağrı
  brakyo: (m) => voice({ type: 'triangle', f: [[0, 130], [0.35, 260], [0.7, 230], [1, 120]], dur: 1.3, vol: 0.28, atk: 0.16, hold: 0.65, vib: [4, 5] }, 0, m),
};
// Sesi tanımlanmamış hayvan için yedek ses
const bubble = (m) => { for (const d of [0, 0.1, 0.2]) voice({ type: 'sine', f: [[0, 400 + d * 900], [1, 900 + d * 900]], dur: 0.08, vol: 0.12, hold: 0.2 }, d, m); };
export const animalSound = (L, loud = 1) => { const lv = S.LEVELS[L]; if (lv) (SND[lv.e] || bubble)(loud); };

// ---- Müzik notaları (music.js çağırır) ----
export const musicClock = () => (actx && actx.state === 'running' && S.audioOn && !S.paused ? actx.currentTime : null);
// tını: [dalga, üst ses oranı, üst ses gücü, vuruş (sn), kesme frekansı]
const VOICE = { pluck: ['triangle', 2, 0.25, 0.006, 4200], wood: ['sine', 3.9, 0.3, 0.004, 5000], soft: ['sine', 2, 0.12, 0.05, 3000], bell: ['sine', 2.76, 0.3, 0.004, 7000], bass: ['triangle', 2, 0.1, 0.012, 700] };
export function playNote(name, f, t, dur, vol) {
  const [type, ratio, hv, atk, cut] = VOICE[name], g = actx.createGain(), lp = actx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const [r, v] of [[1, 1], [ratio, hv]]) {
    const o = actx.createOscillator(), og = actx.createGain();
    o.type = type; o.frequency.value = f * r; og.gain.setValueAtTime(v, t);
    if (r !== 1) og.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.4);   // üst ses çabuk söner: vurma hissi
    o.connect(og).connect(lp); o.start(t); o.stop(t + dur + 0.02);
  }
  lp.connect(g).connect(bus.music);
}
export const playShaker = (t, vol) => noise({ filt: 'highpass', f: 6500, dur: 0.05, vol, atk: 0.004, bus: 'music' }, t - actx.currentTime);

// ---- Titreşim ----
export const canVibrate = typeof navigator !== 'undefined' && !!navigator.vibrate;
export function haptic(p) { if (canVibrate && S.save.opt.vib && !S.paused) { try { navigator.vibrate(p); } catch (e) {} } }

let lastHit = 0;
export const sfx = {
  sticker() { [880, 1320, 1760].forEach((f, i) => voice({ type: 'sine', f: [[0, f], [1, f * 1.02]], dur: 0.16, vol: 0.13, atk: 0.005 }, i * 0.07)); },   // albüme yeni hayvan
  // 81 Game Studio açılış akoru: [başlama, frekans, sönme, güç] (Offlineokey/tools/uret_studyo_acilis.py ile aynı)
  studio: () => {
    if (!actx || actx.state !== 'running' || !S.audioOn || S.paused) return;   // tarayıcı sesi kilitliyken sıraya koyma, sonra çalar
    for (const [at, f, decay, vol] of [[0, 130.81, 0.9, 0.55], [0, 196, 0.9, 0.35], [0, 329.63, 0.75, 0.38], [0.07, 392, 0.75, 0.36], [0.14, 493.88, 0.7, 0.3], [0.22, 659.25, 0.8, 0.34], [0.3, 987.77, 0.6, 0.14]])
      for (const [r, v] of [[1, 1], [2, 0.18], [1.003, 0.5]]) {
        const t = actx.currentTime + at, o = actx.createOscillator(), g = actx.createGain();
        o.frequency.value = f * r; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * v * 0.22, t + 0.012); g.gain.setTargetAtTime(0, t + 0.012, r === 2 ? 0.22 : decay * 0.7);
        o.connect(g).connect(bus.sfx); o.start(t); o.stop(t + 2.4);
      }
  },
  // çarpma: ağır hayvan kalın, hızlı çarpan yüksek; üst üste binmesin diye seyreltilir
  hit: (r, power) => {
    if (S.time - lastHit < 0.07) return;
    lastHit = S.time;
    tone(230 - r * 1.3, 0.09, 'sine', Math.min(0.2, 0.05 + power * 0.00016), 0.55);
  },
  drop: () => tone(330, 0.12, 'triangle', 0.12, 0.7),
  merge: (L) => { tone(260 + L * 12, 0.07, 'sine', 0.16, 2.6);   // "pop"
    tone(NOTES[L], 0.18, 'sine', 0.2); tone(NOTES[L] * 1.5, 0.22, 'sine', 0.1, 0, 0.06); },
  // kombo: sayı büyüdükçe daha uzun ve tiz bir merdiven
  combo: (n) => { for (let i = 0; i < Math.min(n + 1, 6); i++) tone([784, 880, 1047, 1175, 1319, 1568][i], 0.14, 'triangle', 0.12, 0, 0.08 + i * 0.06); },
  goal: () => [0, 0.08, 0.16].forEach((d, i) => tone([1047, 1319, 1568][i], 0.2, 'triangle', 0.16, 0, d)),
  star: (i) => tone([784, 988, 1319][i], 0.25, 'triangle', 0.18),
  tick: () => tone(1200, 0.05, 'square', 0.05),
  fail: () => [0, 0.15, 0.3].forEach((d, i) => tone([659, 587, 523][i], 0.3, 'triangle', 0.13, 0, d)),
  perfect: () => { tone(1319, 0.1, 'sine', 0.13); tone(1976, 0.16, 'sine', 0.11, 0, 0.07); },   // tam isabet: "tın-tın"
  record: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.26, 'triangle', 0.15, 0, i * 0.1)),   // yeni rekor
  power: (k) => {
    if (k === 'hop') tone(120, 0.3, 'sine', 0.35, 0.5);                         // güm
    else if (k === 'bring') { for (const d of [0, 0.15, 0.3]) noise({ filt: 'bandpass', f: 500, Q: 0.8, dur: 0.12, vol: 0.2, atk: 0.04 }, d); tone(520, 0.4, 'triangle', 0.12, 2); }   // kanat çırpma
    else if (k === 'dig') { for (const d of [0, 0.08, 0.16]) noise({ filt: 'bandpass', f: 900, Q: 1.2, dur: 0.07, vol: 0.25 }, d); tone(500, 0.2, 'triangle', 0.13, 2, 0.24); }   // hart hurt, hop
    else if (k === 'grow') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.1, 'triangle', 0.12, 0, i * 0.05));
    else tone(k === 'pull' ? 300 : 440, 0.35, 'triangle', 0.14, k === 'pull' ? 0.6 : 2);   // vınn
  },
  crack: (last) => { for (const d of last ? [0, 0.05, 0.1, 0.16] : [0, 0.05]) noise({ filt: 'bandpass', f: 1500 - d * 5000, Q: 1, dur: 0.07, vol: 0.32, atk: 0.003 }, d); tone(last ? 150 : 210, 0.18, 'triangle', 0.2, 0.5); if (last) tone(880, 0.25, 'sine', 0.12, 1.5, 0.15); },   // fosil: çatırt
  drum: (v) => { const k = Math.min(1, v / 700); tone(190, 0.28, 'sine', 0.12 + 0.24 * k, 0.45); tone(420, 0.06, 'triangle', 0.1 * k, 0.6); },   // davul: güm
  tap: () => tone(660, 0.08, 'sine', 0.12),
  starLoss: () => { tone(988, 0.12, 'triangle', 0.13, 0.7); tone(659, 0.2, 'triangle', 0.1, 0.7, 0.1); },
};

// Duraklatınca ya da YouTube'da ses kapatılınca çalmakta olan ses de anında susar
function syncAudio() { if (actx) { S.paused || !S.audioOn ? actx.suspend() : actx.resume(); } }
export function setPaused(v) { S.paused = v; syncAudio(); }
export function setAudioOn(v) { S.audioOn = v; syncAudio(); }

