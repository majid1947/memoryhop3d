import { soundEngine } from '../audio/soundEngine';

let ctx: AudioContext | null = null;

/** Chhoti si beep awaaz (mute ho to kuch nahi bajta). */
export function beep(freq: number, dur = 0.18, type: OscillatorType = 'sine', vol = 0.14): void {
  if (soundEngine.isMuted()) return;
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = ctx ?? new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.connect(g);
    g.connect(ctx.destination);
    const t = ctx.currentTime;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {
    // audio na chale to game chalta rahe
  }
}
