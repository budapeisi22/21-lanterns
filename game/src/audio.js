// Tiny WebAudio sound bank: every sound is synthesised, no audio files.
// Notes lean on a pentatonic scale so card draws chime pleasantly in a row.

let context = null;
let muted = false;
let drawStep = 0;

const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

function ensureContext() {
  if (!context) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    context = new Factory();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, { at = 0, length = 0.35, type = "sine", gain = 0.16 } = {}) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

// Each draw climbs one rung of the scale; a new round resets the ladder.
export function playDraw() {
  const freq = SCALE[Math.min(drawStep, SCALE.length - 1)];
  drawStep += 1;
  tone(freq, { length: 0.4 });
  tone(freq * 2, { length: 0.22, gain: 0.05 });
}

export function resetDrawLadder() {
  drawStep = 0;
}

export function playStand() {
  tone(392.0, { length: 0.3, type: "triangle" });
  tone(523.25, { at: 0.09, length: 0.38, type: "triangle" });
}

export function playSpecial() {
  tone(1318.5, { length: 0.5, gain: 0.1 });
  tone(1567.98, { at: 0.08, length: 0.55, gain: 0.08 });
}

export function playShieldSave() {
  tone(329.63, { length: 0.45, type: "triangle", gain: 0.2 });
  tone(659.25, { at: 0.07, length: 0.5, type: "triangle", gain: 0.16 });
}

export function playBust() {
  tone(220.0, { length: 0.55, type: "sawtooth", gain: 0.07 });
  tone(164.81, { at: 0.12, length: 0.7, type: "sawtooth", gain: 0.07 });
}

export function playRoundWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    tone(freq, { at: i * 0.11, length: 0.55, type: "triangle", gain: 0.18 });
  });
}

export function playRoundLoss() {
  [440.0, 349.23, 293.66].forEach((freq, i) => {
    tone(freq, { at: i * 0.14, length: 0.55, type: "triangle", gain: 0.15 });
  });
}

export function playMatchWin() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, i) => {
    tone(freq, { at: i * 0.13, length: 0.8, type: "triangle", gain: 0.18 });
    tone(freq / 2, { at: i * 0.13, length: 0.8, gain: 0.07 });
  });
}
