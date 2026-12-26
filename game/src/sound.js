// Tiny WebAudio chimes, created on first user gesture. No audio files,
// no network: a bell for warnings, a warm chord for the delivery.

let ctx = null;
function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, gain = 0.08, type = 'sine') {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

export const sound = {
  unlock() { audio(); },
  bell() { tone(880, 0, 1.1, 0.07); tone(1318, 0.02, 0.8, 0.04); },
  load() { tone(392, 0, 0.25, 0.07, 'triangle'); tone(523, 0.12, 0.35, 0.07, 'triangle'); },
  coin() { tone(988, 0, 0.15, 0.06); tone(1319, 0.09, 0.3, 0.06); },
  delivered() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.7, 0.07, 'triangle')); },
};
