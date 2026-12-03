// Small synthesised sounds, all WebAudio, all guarded: with no audio context
// the game simply stays silent. Nothing here loads a file or touches the network.
export function makeAudio() {
  return { context: null, engine: null, engineGain: null, muted: false };
}

/** Start the audio context on the first user gesture; silent when it cannot start. */
export function startAudio(audio) {
  if (audio.context !== null || typeof AudioContext === 'undefined') return;
  try {
    audio.context = new AudioContext();
    const oscillator = audio.context.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 55;
    const gain = audio.context.createGain();
    gain.gain.value = 0;
    const filter = audio.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(audio.context.destination);
    oscillator.start();
    audio.engine = oscillator;
    audio.engineGain = gain;
  } catch {
    audio.context = null;
  }
}

/** The engine hum follows the speed; off the throttle it idles low. */
export function engineSound(audio, speed, topSpeed, drifting) {
  if (audio.context === null || audio.engine === null) return;
  const ratio = Math.min(1, Math.abs(speed) / topSpeed);
  const target = 0.028 + ratio * 0.05 + (drifting ? 0.012 : 0);
  audio.engine.frequency.setTargetAtTime(52 + ratio * 165, audio.context.currentTime, 0.08);
  audio.engineGain.gain.setTargetAtTime(target, audio.context.currentTime, 0.1);
}

/** One short beep of `frequency` for `seconds`. */
export function beep(audio, frequency, seconds, volume = 0.12) {
  if (audio.context === null) return;
  try {
    const oscillator = audio.context.createOscillator();
    const gain = audio.context.createGain();
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(audio.context.destination);
    oscillator.start();
    oscillator.stop(audio.context.currentTime + seconds);
  } catch {
    // A beep that cannot play is not worth stopping the race for.
  }
}

/** The countdown beep, higher on the green light. */
export function countdownBeep(audio, go) {
  beep(audio, go ? 880 : 440, go ? 0.4 : 0.18, 0.14);
}

/** A soft whoosh when the boost fires. */
export function boostSound(audio) {
  if (audio.context === null) return;
  try {
    const length = audio.context.sampleRate * 0.5;
    const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.context.createBufferSource();
    source.buffer = buffer;
    const filter = audio.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const gain = audio.context.createGain();
    gain.gain.value = 0.16;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.context.destination);
    source.start();
  } catch {
    // Silence is fine.
  }
}
