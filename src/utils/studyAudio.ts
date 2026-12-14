type AmbientSound = 'mute' | 'rain' | 'breeze';
type PlayingSound = Exclude<AmbientSound, 'mute'>;

const FADE_IN = 0.55;
const FADE_OUT = 0.4;
const MASTER_GAIN = 0.16;

interface AudioEngine {
  context: AudioContext;
  master: GainNode;
  voices: Set<Voice>;
  active?: Voice;
}

interface Voice {
  sound: PlayingSound;
  gain: GainNode;
  startedAt: number;
  stopTaps: () => void;
  disconnect: () => void;
  releaseTimer?: ReturnType<typeof setTimeout>;
}

let engine: AudioEngine | undefined;

function createEngine(): AudioEngine | undefined {
  if (typeof window === 'undefined') return;
  const AudioContextClass = window.AudioContext
    ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;

  let context: AudioContext;
  try {
    context = new AudioContextClass();
  } catch {
    return;
  }

  const master = context.createGain();
  master.gain.value = MASTER_GAIN;
  master.connect(context.destination);
  return { context, master, voices: new Set() };
}

function makeNoise(context: AudioContext, sound: PlayingSound) {
  const length = context.sampleRate * 8;
  const overlap = Math.round(context.sampleRate * 0.18);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  const sharedNoise = new Float32Array(length + overlap);
  for (let i = 0; i < sharedNoise.length; i++) sharedNoise[i] = Math.random() * 2 - 1;

  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    let p0 = 0;
    let p1 = 0;
    let p2 = 0;
    let p3 = 0;
    let p4 = 0;
    let p5 = 0;
    let p6 = 0;
    let brown = 0;

    // Settle the recursive filters before recording and blend the tail into the loop head.
    for (let i = -overlap; i < sharedNoise.length; i++) {
      const white = 0.73 * (sharedNoise[i] ?? 0) + 0.27 * (Math.random() * 2 - 1);
      p0 = 0.99886 * p0 + white * 0.0555179;
      p1 = 0.99332 * p1 + white * 0.0750759;
      p2 = 0.96900 * p2 + white * 0.1538520;
      p3 = 0.86650 * p3 + white * 0.3104856;
      p4 = 0.55000 * p4 + white * 0.5329522;
      p5 = -0.7616 * p5 - white * 0.0168980;
      const pink = (p0 + p1 + p2 + p3 + p4 + p5 + p6 + white * 0.5362) * 0.16;
      p6 = white * 0.115926;
      brown = brown * 0.995 + white * 0.042;
      const sample = sound === 'rain' ? pink : 0.53 * brown + 0.47 * pink;
      if (i < 0) continue;
      if (i < length) {
        samples[i] = sample;
      } else {
        const head = i - length;
        const blend = 0.5 - 0.5 * Math.cos(Math.PI * head / overlap);
        samples[head] = sample * (1 - blend) + samples[head] * blend;
      }
    }
  }

  return buffer;
}

function scheduleRainTaps(context: AudioContext, output: GainNode, noise: AudioBuffer) {
  const taps = new Map<AudioBufferSourceNode, () => void>();
  let timer: ReturnType<typeof setTimeout>;

  function schedule(first = false) {
    const delay = first ? 420 + Math.random() * 900 : 540 + Math.random() ** 1.5 * 2300;
    timer = setTimeout(() => {
      if (context.state === 'running') tap();
      schedule();
    }, delay);
  }

  function tap() {
    const start = context.currentTime + 0.012;
    const duration = 0.13 + Math.random() * 0.13;
    const drop = context.createBufferSource();
    drop.buffer = noise;

    const muffler = context.createBiquadFilter();
    muffler.type = 'bandpass';
    muffler.frequency.value = 380 + Math.random() * 360;
    muffler.Q.value = 0.9;

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(0.13 + Math.random() * 0.19, start + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    envelope.gain.linearRampToValueAtTime(0, start + duration + 0.012);

    drop.connect(muffler).connect(envelope).connect(output);
    const disconnect = () => {
      drop.onended = null;
      drop.disconnect();
      muffler.disconnect();
      envelope.disconnect();
      taps.delete(drop);
    };
    drop.onended = disconnect;
    taps.set(drop, disconnect);
    drop.start(start, Math.random() * (noise.duration - duration - 0.012), duration + 0.012);
  }

  schedule(true);
  return {
    stopScheduling: () => clearTimeout(timer),
    disconnect: () => {
      clearTimeout(timer);
      for (const [drop, disconnect] of taps) {
        drop.stop();
        disconnect();
      }
    },
  };
}

function play(owner: AudioEngine, sound: PlayingSound): Voice {
  const { context, master } = owner;
  const noise = makeNoise(context, sound);
  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;

  const lowpass = context.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = sound === 'rain' ? 1450 : 550;
  lowpass.Q.value = -3;
  source.connect(lowpass);

  const gain = context.createGain();
  gain.connect(master);
  const nodes: AudioNode[] = [source, lowpass, gain];
  const oscillators: OscillatorNode[] = [];
  let rainTaps: ReturnType<typeof scheduleRainTaps> | undefined;

  if (sound === 'rain') {
    const bed = context.createGain();
    bed.gain.value = 0.64;
    lowpass.connect(bed).connect(gain);

    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 750;
    band.Q.value = 0.62;
    const bandLevel = context.createGain();
    bandLevel.gain.value = 0.39;
    lowpass.connect(band).connect(bandLevel).connect(gain);
    nodes.push(bed, band, bandLevel);
    rainTaps = scheduleRainTaps(context, gain, noise);
  } else {
    lowpass.connect(gain);
    for (const [rate, depth] of [[0.11, 155], [0.065, 75]]) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = rate;

      const modulation = context.createGain();
      modulation.gain.value = depth;
      oscillator.connect(modulation).connect(lowpass.frequency);
      oscillator.start();
      oscillators.push(oscillator);
      nodes.push(oscillator, modulation);
    }
  }

  const startedAt = context.currentTime;
  gain.gain.setValueAtTime(0, startedAt);
  gain.gain.linearRampToValueAtTime(1, startedAt + FADE_IN);
  source.start(startedAt);

  return {
    sound,
    gain,
    startedAt,
    stopTaps: () => rainTaps?.stopScheduling(),
    disconnect: () => {
      rainTaps?.disconnect();
      source.stop();
      for (const oscillator of oscillators) oscillator.stop();
      for (const node of nodes) node.disconnect();
    },
  };
}

function release(owner: AudioEngine, voice: Voice) {
  clearTimeout(voice.releaseTimer);
  voice.disconnect();
  owner.voices.delete(voice);
  if (owner.active === voice) owner.active = undefined;
}

function close(owner: AudioEngine) {
  if (engine === owner) engine = undefined;
  owner.master.disconnect();
  if (owner.context.state !== 'closed') void owner.context.close().catch(() => undefined);
}

function fadeOut(owner: AudioEngine, voice: Voice) {
  owner.active = undefined;
  voice.stopTaps();

  const now = owner.context.currentTime;
  const level = Math.min(1, Math.max(0, (now - voice.startedAt) / FADE_IN));
  voice.gain.gain.cancelScheduledValues(now);
  voice.gain.gain.setValueAtTime(level, now);
  voice.gain.gain.linearRampToValueAtTime(0, now + FADE_OUT);
  voice.releaseTimer = setTimeout(() => {
    release(owner, voice);
    if (!owner.voices.size) close(owner);
  }, (FADE_OUT + 0.03) * 1000);
}

/** Pre-warm Web Audio inside a user gesture handler before async responses trigger ambient sound. */
export function primeStudyAudio(): void {
  if (typeof window === 'undefined') return;
  const owner = engine ?? createEngine();
  if (!owner) return;
  engine = owner;
  if (owner.context.state === 'suspended') {
    void owner.context.resume().catch(() => undefined);
  }
}

/** Call from the sound control's user-gesture handler to allow browser audio playback. */
export function setAmbientSound(sound: AmbientSound): void {
  if (sound === 'mute') {
    if (engine?.active) fadeOut(engine, engine.active);
    return;
  }

  const owner = engine ?? createEngine();
  if (!owner) return;
  engine = owner;

  if (owner.active?.sound !== sound) {
    const previous = owner.active;
    const voice = play(owner, sound);
    if (previous) fadeOut(engine, previous);
    owner.voices.add(voice);
    owner.active = voice;
  }

  const voice = owner.active;
  if (owner.context.state !== 'running') {
    void owner.context.resume().catch(() => {
      if (engine === owner && owner.active === voice && owner.context.state !== 'running') {
        disposeStudyAudio();
      }
    });
  }
}

export async function setAmbientSoundChecked(sound: AmbientSound): Promise<boolean> {
  if (sound === 'mute') {
    setAmbientSound('mute');
    return true;
  }
  setAmbientSound(sound);
  const owner = engine;
  if (!owner) return false;
  if (owner.context.state === 'running') return true;
  try {
    await Promise.race([
      owner.context.resume(),
      new Promise<void>((resolve) => window.setTimeout(resolve, 220)),
    ]);
    const running = engine?.context.state === 'running';
    if (!running && engine === owner && owner.active?.sound === sound) {
      disposeStudyAudio();
    }
    return running;
  } catch {
    return false;
  }
}

export function disposeStudyAudio(): void {
  const owner = engine;
  if (!owner) return;

  for (const voice of owner.voices) release(owner, voice);
  close(owner);
}

/**
 * 专注结束提示音：温和的双音风铃（E5 → B5，轻柔收尾）。
 */
export function playFocusCompleteChime(): void {
  if (typeof window === 'undefined') return;
  const AudioContextClass =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;

  let ctx: AudioContext;
  try {
    ctx = new AudioContextClass();
  } catch {
    return;
  }

  const now = ctx.currentTime + 0.02;
  const notes = [
    { freq: 659.25, delay: 0, duration: 1.15, peak: 0.1 }, // E5
    { freq: 987.77, delay: 0.18, duration: 1.35, peak: 0.085 }, // B5
  ];

  notes.forEach(({ freq, delay, duration, peak }) => {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmonicGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + delay);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now + delay);
    harmonicGain.gain.setValueAtTime(0.16, now + delay);

    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(peak, now + delay + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);

    osc.connect(gain);
    harmonic.connect(harmonicGain).connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + delay);
    harmonic.start(now + delay);
    osc.stop(now + delay + duration + 0.04);
    harmonic.stop(now + delay + duration + 0.04);
  });

  window.setTimeout(() => {
    if (ctx.state !== 'closed') {
      void ctx.close().catch(() => undefined);
    }
  }, 1850);
}

/**
 * 休息结束提示音：清脆干练的单音铃（A5），与专注结束双音风铃明显区分。
 */
export function playBreakCompleteChime(): void {
  if (typeof window === 'undefined') return;
  const AudioContextClass =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;

  let ctx: AudioContext;
  try {
    ctx = new AudioContextClass();
  } catch {
    return;
  }

  const now = ctx.currentTime + 0.02;
  const duration = 0.85;
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  const overtoneGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, now); // A5

  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(1760, now); // A6 crisp sheen
  overtoneGain.gain.setValueAtTime(0.22, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  overtone.connect(overtoneGain).connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + duration + 0.04);
  overtone.stop(now + duration + 0.04);

  window.setTimeout(() => {
    if (ctx.state !== 'closed') {
      void ctx.close().catch(() => undefined);
    }
  }, 1150);
}
