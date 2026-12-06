// audio.js — Suara synth Kapal Arunika via WebAudio, tanpa file luar.
// Semua bunyi dibuat dari osilator: hum thrust, ping scan, chime collect,
// alarm fuel rendah, fanfare menang. Gagal membuat AudioContext tidak
// boleh menggagalkan game (try/catch di mana-mana).

let ctx = null;
let thrustOsc = null;
let thrustGain = null;
let muted = false;

/** Nyalakan audio (dipanggil dari gestur pertama pemain). */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    return true;
  } catch {
    return false;
  }
}

export function setMuted(m) {
  muted = m;
  if (thrustGain) thrustGain.gain.value = 0;
}

/** Bunyi pendek: osilator sine/triangle dengan envelope turun. */
function blip(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch { /* suara opsional */ }
}

export function playScan() {
  blip(880, 0.35, 'sine', 0.18, 1320);
  setTimeout(() => blip(1320, 0.3, 'sine', 0.12, 1760), 90);
}

export function playCollect() {
  blip(1046, 0.18, 'triangle', 0.16);
  setTimeout(() => blip(1568, 0.22, 'triangle', 0.14), 80);
}

export function playDiscovery() {
  [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.16), i * 110));
}

export function playAlarm() {
  blip(220, 0.25, 'square', 0.08, 180);
}

export function playWin() {
  [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => blip(f, 0.5, 'triangle', 0.18), i * 140));
}

/** Bunyi dock: dua nada naik saat kapal merapat ke stasiun. */
export function playDock() {
  blip(660, 0.25, 'sine', 0.14);
  setTimeout(() => blip(990, 0.35, 'sine', 0.14), 120);
}

export function playLose() {
  blip(330, 0.8, 'sawtooth', 0.1, 110);
}

/** Hum thrust menyala/mati mengikuti kapal. */
export function setThrustSound(on) {
  if (!ctx || muted) return;
  try {
    if (on && !thrustOsc) {
      thrustOsc = ctx.createOscillator();
      thrustOsc.type = 'sawtooth';
      thrustOsc.frequency.value = 55;
      thrustGain = ctx.createGain();
      thrustGain.gain.value = 0.045;
      thrustOsc.connect(thrustGain).connect(ctx.destination);
      thrustOsc.start();
    } else if (!on && thrustOsc) {
      const o = thrustOsc;
      const g = thrustGain;
      thrustOsc = null;
      thrustGain = null;
      g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
      setTimeout(() => { try { o.stop(); } catch { /* abaikan */ } }, 200);
    }
  } catch { /* suara opsional */ }
}
