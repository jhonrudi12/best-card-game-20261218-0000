// Procedural WebAudio: card thumps, chimes, clash drums, win and loss motifs.
let ctx = null;
let muted = false;
export const setMuted = (v) => { muted = v; };
export const isMuted = () => muted;

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + when;
  const osc = a.createOscillator(); const g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.1, when = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + when;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const g = a.createGain(); g.gain.value = gain;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  click: () => tone(620, 0.06, 'triangle', 0.05),
  select: () => tone(880, 0.07, 'triangle', 0.06),
  play: () => { noise(0.12, 0.14); tone(180, 0.14, 'sine', 0.16, 0, -70); },
  draw: () => tone(420, 0.16, 'sine', 0.05, 0, 320),
  combo: () => { tone(740, 0.12, 'triangle', 0.1); tone(1108, 0.16, 'triangle', 0.1, 0.07); },
  burn: () => { noise(0.3, 0.12); tone(240, 0.3, 'sawtooth', 0.05, 0, -140); },
  shield: () => tone(520, 0.2, 'sine', 0.09, 0, 180),
  heal: () => { tone(523, 0.18, 'sine', 0.08); tone(784, 0.22, 'sine', 0.08, 0.1); },
  clash: () => { noise(0.35, 0.2); tone(96, 0.4, 'sine', 0.22, 0, -30); tone(392, 0.2, 'triangle', 0.08, 0.05); },
  trump: () => { tone(659, 0.14, 'triangle', 0.1); tone(988, 0.2, 'triangle', 0.1, 0.09); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, i * 0.13)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.11, i * 0.16)),
  draft: () => { tone(784, 0.16, 'triangle', 0.1); tone(1175, 0.24, 'triangle', 0.1, 0.1); },
};
