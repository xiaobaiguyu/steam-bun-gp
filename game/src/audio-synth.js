// audio-synth.js — every sound is synthesised with WebAudio: a puttering
// steamer engine that climbs with speed, countdown beeps, item chimes,
// boost whooshes, bumps and a little finish fanfare. M mutes.

export function createAudioSynth() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = 0, delay = 0) {
    if (!ensureContext() || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq, delay = 0) {
    if (!ensureContext() || muted) return;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    engine(speedPercent, racing) {
      if (!ctx || !engineOsc) return;
      const target = muted || !racing ? 0 : 0.028 + speedPercent * 0.05;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(62 + speedPercent * 210, ctx.currentTime, 0.06);
    },
    countdownBeep(final) { tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.12); },
    pickup() { tone(784, 0.12, 'sine', 0.18); tone(1175, 0.2, 'sine', 0.18, 0, 0.09); },
    boost() { noiseBurst(0.55, 0.22, 1400); tone(220, 0.5, 'sawtooth', 0.07, 660); },
    shield() { tone(523, 0.3, 'triangle', 0.16, 784); },
    shieldBump() { tone(392, 0.16, 'triangle', 0.14, 523); },
    bump() { noiseBurst(0.16, 0.2, 320); tone(120, 0.16, 'sine', 0.2, 70); },
    firework() { noiseBurst(0.3, 0.14, 2400); noiseBurst(0.5, 0.2, 700, 0.32); tone(1319, 0.4, 'sine', 0.08, 1760, 0.34); },
    lapChime() { tone(659, 0.16, 'sine', 0.16); tone(988, 0.26, 'sine', 0.16, 0, 0.12); },
    finalLap() { tone(659, 0.14, 'square', 0.1); tone(659, 0.14, 'square', 0.1, 0, 0.16); tone(988, 0.34, 'square', 0.12, 0, 0.32); },
    fanfare(won) {
      const notes = won ? [523, 659, 784, 1047, 784, 1047] : [523, 659, 784, 659];
      notes.forEach((n, i) => tone(n, 0.34, 'triangle', 0.18, 0, i * 0.17));
      if (won) noiseBurst(0.8, 0.1, 3000, 0.4);
    },
  };
}
