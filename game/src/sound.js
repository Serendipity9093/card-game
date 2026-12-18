// Nine Lanterns — WebAudio synth sound, no audio assets.
'use strict';
const Sound = (() => {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('nine-lanterns-muted') === '1'; } catch (e) { /* private mode */ }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, gain, freq, when) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 1800;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t);
  }

  return {
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('nine-lanterns-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      return muted;
    },
    unlock() { if (!muted) ensure(); },
    deal() { noise(0.09, 0.07, 2400); },
    flip() { noise(0.12, 0.12, 1600); tone(320, 0.08, 'triangle', 0.04); },
    illegal() { tone(140, 0.16, 'square', 0.05, 0, 110); },
    bid() { tone(660, 0.14, 'sine', 0.1); tone(880, 0.2, 'sine', 0.1, 0.09); },
    stake() { tone(520, 0.1, 'triangle', 0.09); tone(780, 0.14, 'triangle', 0.09, 0.06); },
    trickWin() { tone(784, 0.16, 'sine', 0.11); tone(1046, 0.26, 'sine', 0.11, 0.1); },
    trickLose() { tone(392, 0.2, 'sine', 0.09); tone(311, 0.3, 'sine', 0.09, 0.12); },
    lantern() { // the Ninth Lantern bell
      tone(1318, 0.7, 'sine', 0.12); tone(1975, 0.55, 'sine', 0.05, 0.02);
      tone(2637, 0.4, 'sine', 0.03, 0.04);
    },
    damage() { noise(0.3, 0.14, 320); tone(98, 0.4, 'sine', 0.16, 0, 65); },
    roundGood() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, i * 0.11)); },
    roundBad() { [440, 349, 293, 220].forEach((f, i) => tone(f, 0.34, 'triangle', 0.09, i * 0.13)); },
    win() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.55, 'sine', 0.11, i * 0.15)); },
    lose() { [392, 370, 349, 311, 262].forEach((f, i) => tone(f, 0.6, 'sine', 0.1, i * 0.2)); },
  };
})();
