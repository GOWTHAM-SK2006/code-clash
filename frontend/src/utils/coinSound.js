// Lightweight Web Audio API sound synthesizer for Daily Check-in coin rewards.
// Zero external audio files required; respects mute preferences & autoplay policies.

let sharedAudioCtx = null;

function isMuted() {
  try {
    return (
      localStorage.getItem('cc_sound_muted') === 'true' ||
      localStorage.getItem('cc_mute') === 'true'
    );
  } catch {
    return false;
  }
}

function getContext() {
  if (isMuted() || typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/** Call synchronously inside the user's click handler to satisfy autoplay policies. */
export function unlockCoinAudio() {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function playTone(ctx, { freq, endFreq = null, start, dur, gain = 0.08, type = 'triangle' }) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
  }
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** Subtle activation chime right when the backend confirms the claim. */
export function playClaimSound() {
  const ctx = getContext();
  if (!ctx) return;
  const t = ctx.currentTime;
  playTone(ctx, { freq: 587.33, endFreq: 880, start: t, dur: 0.14, gain: 0.085, type: 'triangle' });
  playTone(ctx, { freq: 880, endFreq: 1174.66, start: t + 0.06, dur: 0.18, gain: 0.07, type: 'sine' });
}

/** Quick metallic coin burst sound during the scatter/explosion phase. */
export function playCoinBurstSound() {
  const ctx = getContext();
  if (!ctx) return;
  const t = ctx.currentTime;
  const freqs = [1567.98, 2093.0, 2637.02, 1975.53, 2349.32, 3135.96];
  freqs.forEach((f, i) => {
    const start = t + i * 0.028;
    playTone(ctx, { freq: f, endFreq: f * 1.04, start, dur: 0.12, gain: 0.055, type: 'sine' });
    playTone(ctx, { freq: f * 1.5, start, dur: 0.06, gain: 0.025, type: 'triangle' });
  });
}

/** Light airy sparkle whoosh as the scattered coins curve toward Total Coins. */
export function playCoinWhooshSound() {
  const ctx = getContext();
  if (!ctx) return;
  const t = ctx.currentTime;

  // Filtered noise shimmer
  const bufferSize = Math.floor(ctx.sampleRate * 0.36);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, t);
  filter.frequency.exponentialRampToValueAtTime(4200, t + 0.34);
  filter.Q.value = 3.2;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.055, t + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(t);
  noise.stop(t + 0.38);

  playTone(ctx, { freq: 987.77, endFreq: 1975.53, start: t + 0.03, dur: 0.28, gain: 0.035, type: 'sine' });
}

/** Ascending metallic chime when coins arrive inside the Total Coins wallet card. */
export function playCoinCollectSound(stepIndex = 0) {
  const ctx = getContext();
  if (!ctx) return;
  const scale = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0, 2349.32];
  const base = scale[Math.min(stepIndex, scale.length - 1)];
  const t = ctx.currentTime;
  playTone(ctx, { freq: base, start: t, dur: 0.16, gain: 0.068, type: 'sine' });
  playTone(ctx, { freq: base * 2, start: t, dur: 0.09, gain: 0.028, type: 'triangle' });
}

