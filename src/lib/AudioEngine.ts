// Procedural Audio Engine using Web Audio API
// No external audio files needed - everything is synthesized

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;

// Persistent oscillators
let engineOsc: OscillatorNode | null = null;
let engineGain: GainNode | null = null;
let engineLfo: OscillatorNode | null = null;
let engineLfoGain: GainNode | null = null;

let isInitialized = false;

function getAudioCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.3;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

export function initAudio() {
  if (isInitialized) return;
  const ctx = getAudioCtx();
  if (ctx.state === 'suspended') ctx.resume();

  // Engine drone (continuous sawtooth)
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 80;
  
  engineGain = ctx.createGain();
  engineGain.gain.value = 0.08;

  // LFO for engine rumble
  engineLfo = ctx.createOscillator();
  engineLfo.type = 'sine';
  engineLfo.frequency.value = 6;
  engineLfoGain = ctx.createGain();
  engineLfoGain.gain.value = 15;
  
  engineLfo.connect(engineLfoGain);
  engineLfoGain.connect(engineOsc.frequency);
  
  // Low pass filter for warmth
  const lpf = ctx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 800;
  lpf.Q.value = 2;
  
  engineOsc.connect(lpf);
  lpf.connect(engineGain);
  engineGain.connect(masterGain!);
  
  engineOsc.start();
  engineLfo.start();
  isInitialized = true;
}

// Update engine sound per frame
export function updateEngineSound(speed: number, acceleration: number, isBoosting: boolean) {
  if (!engineOsc || !engineGain || !engineLfo || !audioCtx) return;
  
  const now = audioCtx.currentTime;
  
  // Map speed to RPM frequency (80Hz idle -> 250Hz at max speed)
  const targetFreq = 80 + speed * 7 + (isBoosting ? 40 : 0);
  engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.1);
  
  // Volume: louder when accelerating
  const targetVol = 0.04 + acceleration * 0.06 + (isBoosting ? 0.04 : 0);
  engineGain.gain.setTargetAtTime(Math.min(targetVol, 0.15), now, 0.1);
  
  // LFO speed follows RPM
  const lfoFreq = 4 + speed * 0.3;
  engineLfo.frequency.setTargetAtTime(lfoFreq, now, 0.15);
}

// One-shot sound effects
function playOneShot(freq: number, duration: number, type: OscillatorType, volume: number, rampDown = true) {
  if (!audioCtx || !masterGain) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  if (rampDown) {
    gain.gain.setTargetAtTime(0, audioCtx.currentTime + duration * 0.3, duration * 0.3);
  }
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playNoise(duration: number, volume: number) {
  if (!audioCtx || !masterGain) return;
  const bufferSize = audioCtx.sampleRate * duration;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * volume;
  }
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  
  const gain = audioCtx.createGain();
  gain.gain.value = volume;
  gain.gain.setTargetAtTime(0, audioCtx.currentTime + duration * 0.2, duration * 0.4);
  
  const lpf = audioCtx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = 2000;
  
  source.connect(lpf);
  lpf.connect(gain);
  gain.connect(masterGain);
  source.start();
}

export function playCollisionSound() {
  playNoise(0.3, 0.12);
  playOneShot(150, 0.15, 'square', 0.08);
}

export function playBoostSound() {
  playOneShot(400, 0.4, 'sawtooth', 0.06);
  playOneShot(600, 0.3, 'sine', 0.04);
}

export function playBrakeSound() {
  if (!audioCtx || !masterGain) return;
  // High-pitched squeal
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 1200 + Math.random() * 400;
  gain.gain.value = 0.03;
  gain.gain.setTargetAtTime(0, audioCtx.currentTime + 0.1, 0.15);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.4);
}

export function playConeHitSound() {
  playOneShot(800, 0.1, 'triangle', 0.05);
  playOneShot(400, 0.15, 'sine', 0.03);
}

export function playLapSound() {
  // Ascending chord
  playOneShot(523, 0.3, 'sine', 0.06); // C5
  setTimeout(() => playOneShot(659, 0.3, 'sine', 0.06), 100); // E5
  setTimeout(() => playOneShot(784, 0.4, 'sine', 0.06), 200); // G5
}
