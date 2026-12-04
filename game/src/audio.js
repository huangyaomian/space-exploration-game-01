// audio.js — all sound is synthesised with WebAudio: no audio files, no network.
// Short oscillator blips for scans and discoveries, a soft filtered noise for thrust.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  let thrustNode = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type, gain, when = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopThrust();
      return muted;
    },
    get muted() { return muted; },
    scanTick() { blip(880, 0.07, 'sine', 0.05); },
    scanDone() {
      blip(523, 0.12, 'triangle', 0.09);
      blip(784, 0.16, 'triangle', 0.09, 0.09);
      blip(1046, 0.22, 'triangle', 0.08, 0.18);
    },
    refuel() {
      blip(392, 0.1, 'sine', 0.08);
      blip(523, 0.14, 'sine', 0.08, 0.1);
    },
    alarm() { blip(220, 0.25, 'square', 0.05); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.3, 'triangle', 0.09, i * 0.13));
    },
    startThrust() {
      if (muted || thrustNode) return;
      const c = ensure();
      if (!c) return;
      const src = c.createBufferSource();
      const buf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      src.buffer = buf;
      src.loop = true;
      const filt = c.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 320;
      const g = c.createGain();
      g.gain.value = 0.035;
      src.connect(filt).connect(g).connect(c.destination);
      src.start();
      thrustNode = { src, g };
    },
    stopThrust() {
      if (!thrustNode) return;
      try { thrustNode.src.stop(); } catch { /* already stopped */ }
      thrustNode = null;
    },
  };
}
