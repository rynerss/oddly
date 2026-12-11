/**
 * Builds the five short interface sounds used by the app. Fully synthesized,
 * so the app ships no third-party audio and the files stay tiny.
 *
 *   node scripts/generate-sounds.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 32000;
const OUT_DIR = path.join(process.cwd(), 'assets', 'sounds');

function decay(t, attack, length) {
  const attackGain = Math.min(1, t / Math.max(0.001, attack));
  const decayCurve = Math.exp((-3.2 * t) / length);
  return attackGain * decayCurve;
}

function note({ freq, start, length, gain = 0.5, attack = 0.006, harmonic = 0.22, pitchDrop = 0 }) {
  return (t) => {
    if (t < start || t > start + length) return 0;
    const local = t - start;
    const f = freq * (1 - pitchDrop * (local / length));
    const env = decay(local, attack, length);
    return (
      gain *
      env *
      (Math.sin(2 * Math.PI * f * local) + harmonic * Math.sin(4 * Math.PI * f * local) + 0.08 * Math.sin(6 * Math.PI * f * local))
    );
  };
}

function render(notes, length) {
  const frames = Math.floor(SAMPLE_RATE * length);
  const samples = new Float32Array(frames);
  for (const fn of notes) {
    for (let i = 0; i < frames; i += 1) {
      samples[i] += fn(i / SAMPLE_RATE);
    }
  }
  // gentle soft-clip so nothing crackles
  for (let i = 0; i < frames; i += 1) {
    samples[i] = Math.tanh(samples[i] * 1.1) * 0.9;
  }
  return samples;
}

function toWav(samples) {
  const dataLength = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataLength);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataLength, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataLength, 40);
  for (let i = 0; i < samples.length; i += 1) {
    const value = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(value * 32767), 44 + i * 2);
  }
  return buffer;
}

const SOUNDS = {
  tap: {
    length: 0.12,
    notes: [note({ freq: 880, start: 0, length: 0.09, gain: 0.32, attack: 0.002, harmonic: 0.1, pitchDrop: 0.15 })],
  },
  reveal: {
    length: 0.6,
    notes: [
      note({ freq: 523.25, start: 0, length: 0.5, gain: 0.4 }),
      note({ freq: 783.99, start: 0.07, length: 0.45, gain: 0.34 }),
      note({ freq: 1046.5, start: 0.14, length: 0.4, gain: 0.24 }),
    ],
  },
  win: {
    length: 1.05,
    notes: [
      note({ freq: 523.25, start: 0, length: 0.7, gain: 0.4 }),
      note({ freq: 659.25, start: 0.1, length: 0.7, gain: 0.38 }),
      note({ freq: 783.99, start: 0.2, length: 0.7, gain: 0.38 }),
      note({ freq: 1046.5, start: 0.32, length: 0.65, gain: 0.34 }),
      note({ freq: 1567.98, start: 0.32, length: 0.5, gain: 0.14, harmonic: 0.05 }),
    ],
  },
  lose: {
    length: 0.8,
    notes: [
      note({ freq: 392, start: 0, length: 0.5, gain: 0.36, pitchDrop: 0.1 }),
      note({ freq: 311.13, start: 0.16, length: 0.55, gain: 0.34, pitchDrop: 0.12 }),
    ],
  },
  tick: {
    length: 0.1,
    notes: [note({ freq: 1320, start: 0, length: 0.06, gain: 0.16, attack: 0.001, harmonic: 0.05 })],
  },
};

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const [name, config] of Object.entries(SOUNDS)) {
  const samples = render(config.notes, config.length);
  const wav = toWav(samples);
  const file = path.join(OUT_DIR, `${name}.wav`);
  fs.writeFileSync(file, wav);
  console.log(`${name}.wav  ${(wav.length / 1024).toFixed(1)} KB`);
}
