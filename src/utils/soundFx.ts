// Pure Web Audio API sound effects synthesizer (zero external audio files, works offline on iOS & Android)

const MUTE_STORAGE_KEY = 'risiko_cagliari_muted';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (isSoundMuted()) return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Unlock AudioContext cleanly on the very first user tap (required on iOS Safari) */
export function unlockAudio(): void {
  if (typeof window === 'undefined') return;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function triggerMetallicStrike(ctx: AudioContext, startAt: number, volume: number, pitchShift: number): void {
  // 1) Crisp high-pass steel scrape noise burst
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(3400 * pitchShift, startAt);
  filter.Q.setValueAtTime(2.6, startAt);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.001, startAt);
  noiseGain.gain.linearRampToValueAtTime(volume * 0.55, startAt + 0.008);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.16);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(startAt);
  noise.stop(startAt + 0.19);

  // 2) Inharmonic steel blade ringing partials
  const partials = [1180, 1890, 2940, 4420, 6120];
  partials.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
    const baseFreq = freq * pitchShift;
    osc.frequency.setValueAtTime(baseFreq * 1.04, startAt);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, startAt + 0.34);

    const g = ctx.createGain();
    const amp = (volume * 0.24) / (idx * 0.65 + 1);
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.linearRampToValueAtTime(amp, startAt + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.36 - idx * 0.035);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + 0.38);
  });
}

/** Realistic double sword-clash sound played immediately when an attack starts */
export function playSwordClash(): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.01;
    // Primary hard steel clash
    triggerMetallicStrike(ctx, now, 0.52, 1.0);
    // Quick secondary parry clash 115ms later
    triggerMetallicStrike(ctx, now + 0.115, 0.38, 1.14);
  } catch {
    // ignore audio playback errors
  }
}

/** Short wooden/plastic dice rattle clicks timed with the rolling animation */
export function playDiceRattle(durationMs = 1100): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.16;
    const clicks = Math.max(4, Math.min(9, Math.round(durationMs / 150)));
    for (let i = 0; i < clicks; i++) {
      const t = now + i * (durationMs / 1000 / (clicks + 1)) + Math.random() * 0.025;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420 + Math.random() * 320, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.035);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.045);
    }
  } catch {
    // ignore
  }
}

/** Bright victory/conquest chime when a territory is captured */
export function playConquestFanfare(): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.02;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    notes.forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  } catch {
    // ignore
  }
}

/** Soft shield thump + pop when reinforcements are placed on a territory */
export function playReinforcePop(): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.09);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // ignore
  }
}

/** Soft notification chime when another player sends a chat message */
export function playChatPing(): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.01;
    [660, 880].forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  } catch {
    // ignore
  }
}
