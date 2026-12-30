// เสียงสังเคราะห์จาก WebAudio — ไม่ต้องโหลดไฟล์เสียง
import { local } from './store.js';

let ac, muted = local.get('rtb.mute') === '1';
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; local.set('rtb.mute', muted ? '1' : '0'); return muted; }
addEventListener('pointerdown', () => {
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { /* ไม่มีเสียงก็เล่นได้ */ }
});

function tone(f, at, len, { type = 'triangle', vol = 0.14, to } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + len);
}
let noiseBuf;
function swish(at, len, vol = 0.12, freq = 2400) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(ac.destination);
  s.start(t); s.stop(t + len);
}
const S = {
  play() { swish(0, 0.1, 0.25, 1800); tone(190, 0.05, 0.09, { vol: 0.2, to: 90 }); },
  draw() { swish(0, 0.13, 0.16, 3200); },
  turn() { tone(660, 0, 0.12); tone(990, 0.1, 0.2); },
  shout() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.18, { type: 'square', vol: 0.06 })); },
  skip() { tone(420, 0, 0.18, { to: 180 }); },
  rev() { tone(300, 0, 0.16, { to: 600 }); tone(600, 0.14, 0.16, { to: 300 }); },
  hit() { tone(130, 0, 0.35, { type: 'sawtooth', vol: 0.16, to: 45 }); swish(0, 0.25, 0.25, 500); },
  out() { [330, 262, 196, 131].forEach((f, i) => tone(f, i * 0.13, 0.25, { type: 'sawtooth', vol: 0.09 })); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3)); },
  chip() { tone(2100, 0, 0.05, { vol: 0.07 }); tone(2900, 0.035, 0.07, { vol: 0.06 }); },
  peek() { swish(0, 0.09, 0.09, 4200); },
  lose() { tone(262, 0, 0.18, { to: 220 }); tone(196, 0.16, 0.3, { to: 147 }); },
  msg() { tone(880, 0, 0.05, { type: 'sine', vol: 0.045 }); },
  howl() { [[0, 1], [0.55, 0.45]].forEach(([at, v]) => { tone(270, at, 0.55, { type: 'sine', vol: 0.13 * v, to: 590 }); tone(590, at + 0.42, 1.5, { type: 'sine', vol: 0.13 * v, to: 400 }); tone(1180, at + 0.42, 0.9, { type: 'sine', vol: 0.02 * v, to: 800 }); }); },
  owl() { [0, 0.42, 0.62].forEach(t => tone(360, t, t ? 0.3 : 0.24, { type: 'sine', vol: 0.12, to: 320 })); },
  rooster() { [[620, 0, 0.12, 700], [700, 0.16, 0.12, 820], [820, 0.32, 0.2, 1050], [1050, 0.52, 0.6, 560]].forEach(([f, at, l, to]) => tone(f, at, l, { type: 'sawtooth', vol: 0.05, to })); },
  bell() { [0, 0.5].forEach(t => { tone(440, t, 0.9, { type: 'sine', vol: 0.14 }); tone(1108, t, 0.5, { type: 'sine', vol: 0.05 }); }); },
  gun() { swish(0, 0.3, 0.5, 900); tone(110, 0, 0.3, { type: 'square', vol: 0.14, to: 40 }); },
  tap() { tone(520, 0, 0.05, { vol: 0.06 }); },
};
const quiet = () => muted || !ac || ac.state !== 'running' || document.hidden;
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175];
/** เสียงโน้ตไล่ระดับ ใช้บอกความคืบหน้าในเกม */
export function note(i) { if (!quiet()) tone(SCALE[Math.abs(Math.round(i)) % SCALE.length], 0, 0.22, { vol: 0.11 }); }
export function sfx(name) {
  if (quiet()) return;
  try { S[name](); } catch { /* เสียงล้มเหลวไม่ควรหยุดเกม */ }
}
