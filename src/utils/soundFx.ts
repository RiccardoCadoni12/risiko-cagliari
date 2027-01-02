// Pure Web Audio API sound effects synthesizer (zero external audio files, works offline on iOS & Android)

const MUTE_STORAGE_KEY = 'risiko_cagliari_muted';
const VOLUME_STORAGE_KEY = 'risiko_cagliari_volume';

let audioCtx: AudioContext | null = null;
let masterGainNode: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

export function getMasterVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null) return 0.85;
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) return 0.85;
    return Math.max(0, Math.min(1, parsed));
  } catch {
    return 0.85;
  }
}

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === '1' || getMasterVolume() <= 0.001;
  } catch {
    return false;
  }
}

function syncActiveMasterGain(): void {
  const effective = isSoundMuted() ? 0 : getMasterVolume();
  if (masterGainNode && audioCtx && audioCtx.state !== 'closed') {
    try {
      masterGainNode.gain.setTargetAtTime(effective, audioCtx.currentTime, 0.015);
    } catch {
      masterGainNode.gain.value = effective;
    }
  }
  if (activeCustomAudio) {
    try {
      activeCustomAudio.volume = effective;
    } catch {
      // ignore
    }
  }
}

export function setMasterVolume(volume: number): void {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.85));
  try {
    localStorage.setItem(VOLUME_STORAGE_KEY, clamped.toFixed(2));
    localStorage.setItem(MUTE_STORAGE_KEY, clamped <= 0.001 ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  syncActiveMasterGain();
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    if (!muted && getMasterVolume() <= 0.001) {
      localStorage.setItem(VOLUME_STORAGE_KEY, '0.80');
    }
  } catch {
    // ignore storage errors
  }
  syncActiveMasterGain();
}

function getMasterOutput(ctx: AudioContext): AudioNode {
  if (!masterGainNode || masterGainNode.context !== ctx) {
    masterGainNode = ctx.createGain();
    masterGainNode.gain.value = isSoundMuted() ? 0 : getMasterVolume();
    masterGainNode.connect(ctx.destination);
  }
  return masterGainNode;
}

function ensureAudioSessionPlayback(): void {
  if (typeof navigator === 'undefined') return;
  try {
    const nav = navigator as unknown as { audioSession?: { type: string } };
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // ignore unsupported browsers
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (isSoundMuted()) return null;
  ensureAudioSessionPlayback();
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

/** Run audio synthesis only once AudioContext is actively running (sync if already running, awaited if resuming) */
function withRunningContext(fn: (ctx: AudioContext) => void): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'running') {
    try {
      fn(ctx);
    } catch {
      // ignore
    }
    return;
  }
  void ctx
    .resume()
    .then(() => {
      if (isSoundMuted() || ctx.state !== 'running') return;
      try {
        fn(ctx);
      } catch {
        // ignore
      }
    })
    .catch(() => {});
}

/** Unlock AudioContext cleanly on the very first user tap (required on iOS Safari & Android Chrome) */
export function unlockAudio(): void {
  if (typeof window === 'undefined') return;
  ensureAudioSessionPlayback();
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
  // Play 1-sample silent buffer to permanently unlock iOS Safari Web Audio hardware path
  try {
    const silent = audioCtx.createBuffer(1, 1, 22050);
    const src = audioCtx.createBufferSource();
    src.buffer = silent;
    src.connect(audioCtx.destination);
    src.start(0);
  } catch {
    // ignore
  }
  // Decode any already-downloaded zone MP3 clips into RAM for <5ms playback
  decodeAllFetchedClips();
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
  noiseGain.connect(getMasterOutput(ctx));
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
    g.connect(getMasterOutput(ctx));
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
      g.connect(getMasterOutput(ctx));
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
      g.connect(getMasterOutput(ctx));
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
    g.connect(getMasterOutput(ctx));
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
      g.connect(getMasterOutput(ctx));
      osc.start(t);
      osc.stop(t + 0.18);
    });
  } catch {
    // ignore
  }
}

/** Celebratory card-shimmer + brassy arpeggio chime when any player plays a Card Tris */
export function playTrisFanfare(): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.015;
    // Quick 3-card snap ticks followed by triumphant major-9th arpeggio
    const cardSnaps = [0, 0.075, 0.15];
    cardSnaps.forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + idx * 140, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.05);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);

      osc.connect(g);
      g.connect(getMasterOutput(ctx));
      osc.start(t);
      osc.stop(t + 0.07);
    });

    const fanfareNotes = [523.25, 659.25, 783.99, 987.77, 1046.5]; // C5 E5 G5 B5 C6
    fanfareNotes.forEach((freq, idx) => {
      const t = now + 0.18 + idx * 0.072;
      const osc = ctx.createOscillator();
      osc.type = idx === fanfareNotes.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(idx === fanfareNotes.length - 1 ? 0.2 : 0.15, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (idx === fanfareNotes.length - 1 ? 0.55 : 0.3));

      osc.connect(g);
      g.connect(getMasterOutput(ctx));
      osc.start(t);
      osc.stop(t + 0.58);
    });
  } catch {
    // ignore
  }
}

// =====================================================================
// CAGLIARI ZONE EASTER EGG AUDIO FX (Waterfall, Primo Molo, Checcheddu, Sgribaz)
// =====================================================================

let activeEasterGain: GainNode | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeCustomAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let pendingSpeechTimer: number | null = null;
let longNoiseBuffer: AudioBuffer | null = null;

interface DecodedClip {
  buffer: AudioBuffer;
  startOffsetSec: number;
}

const rawClipCache = new Map<string, ArrayBuffer>();
const rawClipInFlight = new Map<string, Promise<ArrayBuffer | null>>();
const decodedClipCache = new Map<string, DecodedClip>();
const decodeInFlight = new Set<string>();
const htmlAudioCache = new Map<string, HTMLAudioElement>();

/** Find the very first audible sample (skipping MP3 encoder padding / leading silence up to 0.9s) */
function computeTrimStartSec(buffer: AudioBuffer): number {
  try {
    const sr = buffer.sampleRate;
    const maxScan = Math.min(buffer.length, Math.floor(sr * 0.9));
    const channels = Math.min(buffer.numberOfChannels, 2);
    const threshold = 0.014;
    for (let i = 0; i < maxScan; i += 8) {
      for (let c = 0; c < channels; c++) {
        if (Math.abs(buffer.getChannelData(c)[i]) >= threshold) {
          return Math.max(0, i / sr - 0.012);
        }
      }
    }
  } catch {
    // ignore
  }
  return 0;
}

function fetchRawClip(url: string): Promise<ArrayBuffer | null> {
  const existing = rawClipCache.get(url);
  if (existing) return Promise.resolve(existing);
  const inflight = rawClipInFlight.get(url);
  if (inflight) return inflight;

  const p = fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((buf) => {
      if (buf) rawClipCache.set(url, buf);
      rawClipInFlight.delete(url);
      return buf;
    })
    .catch(() => {
      rawClipInFlight.delete(url);
      return null;
    });
  rawClipInFlight.set(url, p);
  return p;
}

function decodeClipIntoCache(url: string, ctx: AudioContext): Promise<DecodedClip | null> {
  const cached = decodedClipCache.get(url);
  if (cached) return Promise.resolve(cached);
  if (decodeInFlight.has(url)) return Promise.resolve(null);
  const raw = rawClipCache.get(url);
  if (!raw) return Promise.resolve(null);

  decodeInFlight.add(url);
  // Copy ArrayBuffer because decodeAudioData detaches the passed buffer
  const copy = raw.slice(0);
  return ctx
    .decodeAudioData(copy)
    .then((buffer) => {
      const entry: DecodedClip = {
        buffer,
        startOffsetSec: computeTrimStartSec(buffer),
      };
      decodedClipCache.set(url, entry);
      decodeInFlight.delete(url);
      return entry;
    })
    .catch(() => {
      decodeInFlight.delete(url);
      return null;
    });
}

function decodeAllFetchedClips(): void {
  if (!audioCtx || audioCtx.state === 'closed') return;
  const ctx = audioCtx;
  for (const url of rawClipCache.keys()) {
    if (!decodedClipCache.has(url)) {
      void decodeClipIntoCache(url, ctx);
    }
  }
}

/**
 * Preload & pre-decode all zone MP3 clips into RAM in the background so attacks
 * trigger audio in < 5ms with zero network lag and zero leading silence.
 */
export function preloadAudioClips(urls: string[]): void {
  if (typeof window === 'undefined' || urls.length === 0) return;
  for (const url of urls) {
    if (!htmlAudioCache.has(url)) {
      try {
        const el = new Audio();
        el.preload = 'auto';
        el.src = url;
        htmlAudioCache.set(url, el);
      } catch {
        // ignore
      }
    }
    void fetchRawClip(url).then((buf) => {
      if (buf && audioCtx && audioCtx.state !== 'closed') {
        void decodeClipIntoCache(url, audioCtx);
      }
    });
  }
}

function getLongNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (longNoiseBuffer && longNoiseBuffer.sampleRate === ctx.sampleRate) {
    return longNoiseBuffer;
  }
  const durationSec = 4.2;
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Pink-ish noise via Paul Kellet's 7-pole approximation for rich natural water sound
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.24));
    b6 = white * 0.115926;
  }
  longNoiseBuffer = buffer;
  return buffer;
}

/** Stop any currently playing zone Easter egg audio or speech synthesis */
export function stopEasterEggAudio(): void {
  if (pendingSpeechTimer !== null) {
    window.clearTimeout(pendingSpeechTimer);
    pendingSpeechTimer = null;
  }
  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore
    }
    activeBufferSource = null;
  }
  if (activeCustomAudio) {
    try {
      activeCustomAudio.pause();
      activeCustomAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeCustomAudio = null;
  }
  if (activeEasterGain && audioCtx) {
    try {
      activeEasterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      activeEasterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.03);
    } catch {
      // ignore
    }
    activeEasterGain = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }
  activeUtterance = null;
}

function playDecodedClip(ctx: AudioContext, clip: DecodedClip, onEnded?: () => void): void {
  stopEasterEggAudio();
  const src = ctx.createBufferSource();
  src.buffer = clip.buffer;
  const gain = ctx.createGain();
  gain.gain.value = 1.0;
  src.connect(gain);
  gain.connect(getMasterOutput(ctx));
  activeBufferSource = src;
  activeEasterGain = gain;
  src.onended = () => {
    if (activeBufferSource === src) activeBufferSource = null;
    if (activeEasterGain === gain) activeEasterGain = null;
    onEnded?.();
  };
  src.start(0, clip.startOffsetSec);
}

/** Play a local MP3 clip with <5ms latency via pre-decoded Web Audio buffer (falling back cleanly to HTMLAudio / synth) */
export function playOptionalClipOrFallback(
  clipUrl: string,
  onFallback: () => void,
  onEnded?: () => void,
): void {
  if (typeof window === 'undefined' || isSoundMuted()) return;
  ensureAudioSessionPlayback();
  stopEasterEggAudio();

  // Fast path A: already pre-decoded in RAM -> instant 0-latency Web Audio playback (with leading silence skipped!)
  const preDecoded = decodedClipCache.get(clipUrl);
  if (preDecoded) {
    withRunningContext((ctx) => {
      playDecodedClip(ctx, preDecoded, onEnded);
    });
    return;
  }

  // Fast path B: raw ArrayBuffer already fetched -> decode in ~15ms and play immediately
  if (rawClipCache.has(clipUrl)) {
    withRunningContext((ctx) => {
      void decodeClipIntoCache(clipUrl, ctx).then((decoded) => {
        if (decoded && !isSoundMuted()) {
          playDecodedClip(ctx, decoded, onEnded);
        } else {
          playViaHtmlAudio(clipUrl, onFallback, onEnded);
        }
      });
    });
    return;
  }

  // Path C: still downloading -> kick off background decode for next time & play via cached HTMLAudio now
  void fetchRawClip(clipUrl).then((buf) => {
    if (buf && audioCtx && audioCtx.state !== 'closed') {
      void decodeClipIntoCache(clipUrl, audioCtx);
    }
  });
  playViaHtmlAudio(clipUrl, onFallback, onEnded);
}

function playViaHtmlAudio(
  clipUrl: string,
  onFallback: () => void,
  onEnded?: () => void,
): void {
  try {
    const audio = htmlAudioCache.get(clipUrl) ?? new Audio(clipUrl);
    audio.preload = 'auto';
    audio.volume = isSoundMuted() ? 0 : getMasterVolume();
    try {
      audio.currentTime = 0;
    } catch {
      // ignore if metadata not loaded yet
    }
    activeCustomAudio = audio;
    let fellBack = false;
    const triggerFallback = () => {
      if (fellBack) return;
      fellBack = true;
      if (activeCustomAudio === audio) activeCustomAudio = null;
      onFallback();
    };
    audio.addEventListener('error', triggerFallback, { once: true });
    audio.addEventListener(
      'ended',
      () => {
        if (activeCustomAudio === audio) activeCustomAudio = null;
        onEnded?.();
      },
      { once: true },
    );
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(triggerFallback);
    }
  } catch {
    onFallback();
  }
}

/** Realistic layered waterfall roar for Pirri attacks (3.8s rushing cascade + mist spray) */
export function playWaterfallRoar(): void {
  stopEasterEggAudio();
  withRunningContext((ctx) => {
    const now = ctx.currentTime + 0.02;
    const dur = 3.8;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.82, now + 0.24);
    master.gain.setValueAtTime(0.76, now + dur - 0.85);
    master.gain.exponentialRampToValueAtTime(0.001, now + dur);
    master.connect(getMasterOutput(ctx));
    activeEasterGain = master;

    const buf = getLongNoiseBuffer(ctx);

    // Layer 1: Deep rumbling cascade base (lowpass 340Hz)
    const bassSrc = ctx.createBufferSource();
    bassSrc.buffer = buf;
    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.frequency.setValueAtTime(300, now);
    bassFilter.frequency.linearRampToValueAtTime(420, now + 1.2);
    bassFilter.frequency.linearRampToValueAtTime(260, now + dur);
    const bassGain = ctx.createGain();
    bassGain.gain.value = 0.82;
    bassSrc.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(master);
    bassSrc.start(now, 0, dur + 0.1);

    // Layer 2: Mid rushing torrent (bandpass 980Hz with gentle LFO surge)
    const midSrc = ctx.createBufferSource();
    midSrc.buffer = buf;
    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'bandpass';
    midFilter.frequency.setValueAtTime(980, now);
    midFilter.Q.setValueAtTime(0.8, now);
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(1.8, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(260, now);
    lfo.connect(lfoGain);
    lfoGain.connect(midFilter.frequency);
    const midGain = ctx.createGain();
    midGain.gain.value = 0.65;
    midSrc.connect(midFilter);
    midFilter.connect(midGain);
    midGain.connect(master);
    lfo.start(now);
    midSrc.start(now, 0.2, dur + 0.1);
    lfo.stop(now + dur + 0.1);

    // Layer 3: Sparkling white-water mist & splash (highpass 2600Hz)
    const spraySrc = ctx.createBufferSource();
    spraySrc.buffer = buf;
    const sprayFilter = ctx.createBiquadFilter();
    sprayFilter.type = 'highpass';
    sprayFilter.frequency.setValueAtTime(2600, now);
    const sprayGain = ctx.createGain();
    sprayGain.gain.value = 0.3;
    spraySrc.connect(sprayFilter);
    sprayFilter.connect(sprayGain);
    sprayGain.connect(master);
    spraySrc.start(now, 0.4, dur + 0.1);
  });
}

/** Coastal sunset lounge chord + glass clink for Primo Molo (Villasimius) */
export function playPrimoMoloChime(): void {
  stopEasterEggAudio();
  withRunningContext((ctx) => {
    const now = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.7, now);
    master.connect(getMasterOutput(ctx));
    activeEasterGain = master;

    // Warm Maj9 seaside electric-piano arpeggio (F4 - A4 - C5 - E5 - G5)
    const chord = [349.23, 440.0, 523.25, 659.25, 783.99];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.095;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 1.2);
    });

    // Cocktail glass clink at t + 0.55s
    [2480, 3720].forEach((freq, idx) => {
      const t = now + 0.55;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.18 : 0.1, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  });
}

/** Punchy trap 808 + hi-hat beat drop (Genneruxi — Sgribaz vibe) */
export function playSgribazBeatDrop(): void {
  stopEasterEggAudio();
  withRunningContext((ctx) => {
    const now = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.75, now);
    master.connect(getMasterOutput(ctx));
    activeEasterGain = master;

    // 140 BPM trap bar (16th note = 0.107s)
    const step = 0.107;
    const kickSteps = [0, 3, 6, 10, 14, 16, 19, 22];
    const snareSteps = [4, 12, 20];
    const bassNotes = [
      { s: 0, f: 55.0 }, // A1
      { s: 6, f: 65.41 }, // C2
      { s: 10, f: 49.0 }, // G1
      { s: 16, f: 55.0 }, // A1
    ];

    bassNotes.forEach(({ s, f }) => {
      const t = now + s * step;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 1.4, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.48, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.5);
    });

    kickSteps.forEach((s) => {
      const t = now + s * step;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.13);
    });

    const nBuf = getNoiseBuffer(ctx);
    snareSteps.forEach((s) => {
      const t = now + s * step;
      const src = ctx.createBufferSource();
      src.buffer = nBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1900, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t, 0, 0.12);
    });

    for (let i = 0; i < 24; i++) {
      const t = now + i * step;
      const isRoll = i === 13 || i === 14 || i === 15;
      const hits = isRoll ? 2 : 1;
      for (let h = 0; h < hits; h++) {
        const ht = t + h * (step / 2);
        const src = ctx.createBufferSource();
        src.buffer = nBuf;
        const f = ctx.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.setValueAtTime(7500, ht);
        const g = ctx.createGain();
        g.gain.setValueAtTime(isRoll ? 0.14 : 0.09, ht);
        g.gain.exponentialRampToValueAtTime(0.001, ht + 0.032);
        src.connect(f);
        f.connect(g);
        g.connect(master);
        src.start(ht, 0, 0.04);
      }
    }

    const melody = [
      { s: 0, f: 440 },
      { s: 4, f: 523.25 },
      { s: 8, f: 493.88 },
      { s: 12, f: 392.0 },
      { s: 16, f: 440 },
      { s: 20, f: 523.25 },
    ];
    melody.forEach(({ s, f }) => {
      const t = now + s * step;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1600, t);
      filt.frequency.exponentialRampToValueAtTime(480, t + 0.25);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(filt);
      filt.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  });
}

/** Speak an Italian phrase energetically via Web Speech API (safe against Chrome/Safari cancel race & GC bug) */
export function speakItalianPhrase(
  text: string,
  options: { pitch?: number; rate?: number; preferFemale?: boolean } = {},
): void {
  if (typeof window === 'undefined' || isSoundMuted()) return;
  if (!('speechSynthesis' in window)) return;

  const fire = () => {
    if (isSoundMuted()) return;
    try {
      const synth = window.speechSynthesis;
      if (synth.paused) synth.resume();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'it-IT';
      utter.rate = options.rate ?? 1.05;
      utter.pitch = options.pitch ?? 0.94;
      utter.volume = 1.0;
      const voices = synth.getVoices();
      const itVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('it'));
      const picked = options.preferFemale
        ? itVoices.find((v) => /alice|elsa|federica|paola|silvia|female/i.test(v.name)) || itVoices[0]
        : itVoices.find((v) => /luca|diego|cosimo|giorgio|male/i.test(v.name)) || itVoices[0];
      if (picked) utter.voice = picked;
      activeUtterance = utter;
      utter.onend = () => {
        if (activeUtterance === utter) activeUtterance = null;
      };
      utter.onerror = () => {
        if (activeUtterance === utter) activeUtterance = null;
      };
      synth.speak(utter);
    } catch {
      // ignore speech synthesis restrictions
    }
  };

  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
      // Chrome/Safari bug: speaking in the same tick as cancel() silently drops the utterance!
      pendingSpeechTimer = window.setTimeout(() => {
        pendingSpeechTimer = null;
        fire();
      }, 85);
    } else {
      fire();
    }
  } catch {
    // ignore
  }
}

/** Kekkeddu fallback ("Lillilalla al burro!" on San Michele) */
export function playKekkedduFallback(): void {
  if (typeof window === 'undefined' || isSoundMuted()) return;
  stopEasterEggAudio();
  withRunningContext((ctx) => {
    const now = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.linearRampToValueAtTime(440, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(getMasterOutput(ctx));
    osc.start(now);
    osc.stop(now + 0.22);
  });
  speakItalianPhrase('Lillilalla al burro!', { pitch: 0.86, rate: 1.06 });
}

/** Sconvolts Curva Nord stadium drum chant + crowd roar fallback (Sant'Elia) */
export function playSconvoltsStadiumChant(): void {
  stopEasterEggAudio();
  withRunningContext((ctx) => {
    const now = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.8, now);
    master.connect(getMasterOutput(ctx));
    activeEasterGain = master;

    // Classic Curva drum rhythm: BOOM - BOOM - CLAP! (x2)
    const beat = 0.26;
    const drumHits = [0, 1, 2.5, 4, 5, 6.5];
    const clapHits = [2, 6];
    const nBuf = getNoiseBuffer(ctx);

    drumHits.forEach((b) => {
      const t = now + b * beat;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.15);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.62, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.24);
    });

    clapHits.forEach((b) => {
      const t = now + b * beat;
      const src = ctx.createBufferSource();
      src.buffer = nBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1450, t);
      f.Q.setValueAtTime(1.0, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t, 0, 0.18);
    });

    const roarSrc = ctx.createBufferSource();
    roarSrc.buffer = getLongNoiseBuffer(ctx);
    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = 'bandpass';
    roarFilter.frequency.setValueAtTime(640, now);
    roarFilter.Q.setValueAtTime(0.9, now);
    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, now);
    roarGain.gain.linearRampToValueAtTime(0.36, now + 0.4);
    roarGain.gain.setValueAtTime(0.32, now + 1.8);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    roarSrc.connect(roarFilter);
    roarFilter.connect(roarGain);
    roarGain.connect(master);
    roarSrc.start(now, 0, 2.6);
  });
}

/** Cool Caddish summer coastal synth riff fallback (Torre delle Stelle) */
export function playCoolCaddishRiff(): void {
  stopEasterEggAudio();
  withRunningContext((ctx) => {
    const now = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.7, now);
    master.connect(getMasterOutput(ctx));
    activeEasterGain = master;

    const notes = [
      { t: 0.0, f: 523.25 }, // C5
      { t: 0.18, f: 659.25 }, // E5
      { t: 0.36, f: 783.99 }, // G5
      { t: 0.56, f: 880.0 }, // A5
      { t: 0.78, f: 783.99 }, // G5
      { t: 1.0, f: 659.25 }, // E5
      { t: 1.2, f: 587.33 }, // D5
      { t: 1.42, f: 659.25 }, // E5
    ];
    notes.forEach(({ t, f }) => {
      const start = now + t;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.28, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(g);
      g.connect(master);
      osc.start(start);
      osc.stop(start + 0.27);
    });
  });
}

/** Sonia 2 Euro fallback: metallic 2-euro coin clink + "Me li dai due euro?" (Bonaria) */
export function playSoniaFallback(): void {
  if (typeof window === 'undefined' || isSoundMuted()) return;
  stopEasterEggAudio();
  withRunningContext((ctx) => {
    const now = ctx.currentTime + 0.01;
    [
      { t: 0, f: 2637 },
      { t: 0.09, f: 3520 },
    ].forEach(({ t, f }) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + t);
      g.gain.linearRampToValueAtTime(0.24, now + t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.36);
      osc.connect(g);
      g.connect(getMasterOutput(ctx));
      osc.start(now + t);
      osc.stop(now + t + 0.38);
    });
  });
  speakItalianPhrase('Me li dai due euro?', { pitch: 1.08, rate: 1.02, preferFemale: true });
}
