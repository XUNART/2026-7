import { ElementData } from '../data/elements';
import { ReactionStyle } from '../data/reactions';

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Convert hue (0-360) and atomic number into a pleasant Lydian/Pentatonic frequency
function hueToFreq(hue: number, atomicNumber: number, voiceIdx: number): number {
  const pentatonicSemitones = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const baseMidi = 54 - Math.min(18, Math.floor(atomicNumber / 7)); // Lighter elements higher, heavier deeper
  const scaleIdx = Math.floor((hue / 360) * pentatonicSemitones.length) % pentatonicSemitones.length;
  const intervalOffset = voiceIdx === 0 ? 0 : voiceIdx === 1 ? 7 : 12;
  const midi = baseMidi + pentatonicSemitones[scaleIdx] + intervalOffset;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function playElementSpectrumChord(element: ElementData, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
  master.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, now);
  filter.frequency.exponentialRampToValueAtTime(650, now + 1.3);

  filter.connect(master);
  master.connect(ctx.destination);

  element.spectralHues.forEach((hue, i) => {
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = i === 0 ? 'sine' : 'triangle';
    const freq = hueToFreq(hue, element.number, i);
    osc.frequency.setValueAtTime(freq, now + i * 0.045);

    oscGain.gain.setValueAtTime(0.001, now + i * 0.045);
    oscGain.gain.exponentialRampToValueAtTime(i === 0 ? 0.5 : 0.25, now + i * 0.045 + 0.03);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

    osc.connect(oscGain);
    oscGain.connect(filter);

    osc.start(now + i * 0.045);
    osc.stop(now + 1.48);
  });
}

export function playReactionCollisionSound(style: ReactionStyle, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Sub-bass impact sweep
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(style === 'nuclear-fission' || style === 'nuclear-fusion' ? 140 : 110, now);
  sub.frequency.exponentialRampToValueAtTime(34, now + 0.55);

  subGain.gain.setValueAtTime(0.001, now);
  subGain.gain.exponentialRampToValueAtTime(0.24, now + 0.02);
  subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);

  sub.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.68);

  // Shimmering harmonic cascade
  const freqs =
    style === 'crystal-press'
      ? [523.25, 659.25, 783.99, 1046.5]
      : style === 'nuclear-fission'
        ? [293.66, 440, 554.37, 880, 1174.66]
        : [329.63, 493.88, 659.25, 987.77];

  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = style === 'crystal-press' ? 'sine' : 'triangle';
    const start = now + 0.04 + idx * 0.055;
    osc.frequency.setValueAtTime(f, start);
    g.gain.setValueAtTime(0.001, start);
    g.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, start + 1.1);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.15);
  });
}
