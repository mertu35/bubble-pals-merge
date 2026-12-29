// Müzik: notaları burada yazılı, anında çalınan kısa döngüler (ses dosyası yok). Menü + altı dünya.
// Zamanlama oyun döngüsünden yürür: oyun durunca müzik de kendiliğinden susar.

import { S } from './state.js';
import { LOW_MOVES } from './config.js';
import { playNote, playShaker, musicClock } from './audio.js';

const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
// mel: 8 ölçü, ölçüde 8 sekizlik; rakam dizideki basamak, nokta sus. chords: ölçünün akoru (basamak)
const SONGS = {
  menu: { bpm: 112, root: 60, scale: MAJOR, voice: 'pluck', chords: [1, 5, 6, 4, 1, 5, 4, 1],
    mel: '5.3.5.6.|5...2.3.|1.3.6.5.|4...6.5.|5.3.5.8.|7.5.2.3.|4.6.5.4.|3...1...' },
  w0: { bpm: 122, root: 55, scale: MAJOR, voice: 'pluck', chords: [1, 4, 1, 5, 1, 4, 5, 1],      // Çiftlik: neşeli
    mel: '1.3.5.3.|4.6.4.1.|3.5.3.1.|2...5...|1.3.5.8.|6.4.6.8.|7.5.4.2.|1...1...' },
  w1: { bpm: 104, root: 57, scale: MINOR, voice: 'wood', chords: [1, 7, 6, 7, 1, 4, 5, 1],       // Orman: tahta, merak
    mel: '1..3..5.|7..5..2.|6..3..1.|2..4..7.|5..3..1.|4..6..8.|5..4..2.|1.......' },
  w2: { bpm: 86, root: 62, scale: MAJOR, voice: 'soft', chords: [1, 6, 4, 5, 1, 3, 4, 5],        // Okyanus: süzülen
    mel: '5...3...|1...6...|6...4...|5...2...|3...5...|7...5...|6...8...|7...5...' },
  w3: { bpm: 94, root: 52, scale: MINOR, voice: 'bell', chords: [1, 6, 3, 7, 1, 6, 4, 5],        // Kutup gecesi: çan
    mel: '5.1.3.5.|6...3.1.|5.3.7.5.|4...2...|8.5.3.5.|6...8.6.|4.6.5.4.|5...2...' },
  w4: { bpm: 116, root: 58, scale: MAJOR, voice: 'wood', chords: [1, 4, 5, 1, 6, 4, 5, 1],       // Safari: marimba, sallanan
    mel: '1.35.3.5|6.46.4..|7.57.2.5|8.5.3...|6.68.6.3|4.46.8.6|5.75.4.2|1..1....' },
  w5: { bpm: 98, root: 53, scale: MINOR, voice: 'pluck', chords: [1, 1, 6, 7, 4, 1, 5, 1],       // Dinozorlar: ağır adımlı, gizemli
    mel: '1.1.3.4.|5...4.3.|6.6.5.3.|7...5...|4.4.6.8.|5...3.1.|5.4.2.7.|1...1...' },
};
const freq = (m) => 440 * 2 ** ((m - 69) / 12);
const deg = (s, d) => s.root + 12 * Math.floor((d - 1) / 7) + s.scale[(d - 1) % 7];

let song = null, step = 0, nextT = 0;
// Bir sekizlik: melodi + kırık akor + bas + hafif vurmalı
export function playStep(s, n, t) {
  const bar = (n >> 3) % 8, k = n % 8, len = 30 / s.bpm, ch = s.chords[bar], m = s.mel.split('|')[bar][k];
  if (m !== '.') playNote(s.voice, freq(deg(s, +m) + 12), t, len * 3, 0.17);
  playNote('soft', freq(deg(s, ch + [0, 2, 4, 2][k % 4])), t, len * 1.6, 0.05);
  if (k === 0 || k === 4) playNote('bass', freq(deg(s, ch + (k ? 4 : 0)) - 12), t, len * 3.4, 0.16);
  if (k % 2) playShaker(t, k % 4 === 3 ? 0.03 : 0.018);
}
export function updateMusic() {
  const now = musicClock();
  if (now === null) return;
  const want = S.state === 'play' ? 'w' + S.curW : ['menu', 'map', 'album', 'worlds'].includes(S.state) ? 'menu' : null;   // sonuç ekranında susar
  if (want !== song) { song = want; step = 0; nextT = now + 0.12; }
  if (!song || !S.save.opt.music) { nextT = now + 0.05; return; }
  if (nextT < now) nextT = now + 0.05;                              // sekme uyuduysa kaçırılan notaları yığma
  const s = SONGS[song];
  const hurry = S.state === 'play' && S.started && S.movesLeft <= LOW_MOVES ? 1.12 : 1;   // hak azaldı: tempo artar
  while (nextT < now + 0.2) { playStep(s, step++, nextT); nextT += 30 / s.bpm / hurry; }
}
export const songs = SONGS;
