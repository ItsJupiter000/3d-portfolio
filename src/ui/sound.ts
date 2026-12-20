let ctx: AudioContext | null = null;
let muted = false;
export const setMuted = (m: boolean) => { muted = m; };
export const isMuted = () => muted;

function tone(freqs: number[], dur = 0.12, type: OscillatorType = 'sine', gain = 0.06) {
  if (muted) return;
  try {
    ctx ??= new AudioContext();
    const t0 = ctx.currentTime;
    freqs.forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t0 + i * dur * 0.6);
      g.gain.linearRampToValueAtTime(gain, t0 + i * dur * 0.6 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * dur * 0.6 + dur);
      o.connect(g).connect(ctx!.destination);
      o.start(t0 + i * dur * 0.6);
      o.stop(t0 + i * dur * 0.6 + dur + 0.02);
    });
  } catch { /* audio unavailable */ }
}

export const blip = () => tone([880, 1320], 0.1, 'triangle');
export const chime = () => tone([523, 659, 784, 1046], 0.22, 'sine', 0.05);
export const click = () => tone([600], 0.05, 'square', 0.02);
