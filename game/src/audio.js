// Synthesised sound, no files: waves that breathe, a cast whoosh, the bobber's plip, the bite
// alarm, reel clicks under tension, a line that sings before it snaps, and a small harbour
// melody that surfaces at dusk. Everything is WebAudio oscillators and filtered noise, started
// on the first input so the browser lets it play. M mutes.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let waveGain = null;
  let melodyTimer = 0;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    startWaves();
    return true;
  }

  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** The bay itself: looped noise through a slow-breathing lowpass. */
  function startWaves() {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(4);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    waveGain = ctx.createGain();
    waveGain.gain.value = 0.05;
    source.connect(filter).connect(waveGain).connect(master);
    source.start();
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(waveGain.gain);
    lfo.start();
  }

  function tone(freq, dur, { type = 'sine', gain = 0.18, slide = 0, delay = 0 } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, { freq = 900, gain = 0.2, q = 0.8, slide = 0, delay = 0 } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(dur + 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t0);
    if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t0 + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    source.connect(filter).connect(env).connect(master);
    source.start(t0);
    source.stop(t0 + dur + 0.05);
  }

  // A five-note harbour tune in D, played a note at a time when the light goes.
  const MELODY = [293.7, 370, 440, 554.4, 440, 370, 329.6, 293.7];
  let melodyStep = 0;

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    /** Called each frame with the mood; keeps waves and the dusk melody in step with the sky. */
    ambience(dt, mood) {
      if (!ctx || muted) return;
      if (waveGain) waveGain.gain.value = mood === 'night' ? 0.035 : 0.05;
      melodyTimer -= dt;
      if ((mood === 'dusk' || mood === 'night') && melodyTimer <= 0) {
        melodyTimer = 2.6;
        tone(MELODY[melodyStep % MELODY.length], 1.6, { type: 'triangle', gain: 0.045 });
        tone(MELODY[melodyStep % MELODY.length] / 2, 1.8, { type: 'sine', gain: 0.03 });
        melodyStep += 1;
      }
    },
    cast() { noise(0.45, { freq: 500, slide: 1600, gain: 0.12, q: 1.4 }); },
    splash(big = false) { noise(big ? 0.6 : 0.3, { freq: big ? 700 : 1100, slide: -500, gain: big ? 0.3 : 0.16 }); },
    plip() { tone(620, 0.16, { slide: -340, gain: 0.14 }); noise(0.12, { freq: 1500, gain: 0.06 }); },
    nibble() { tone(880, 0.09, { gain: 0.07 }); },
    bite() { tone(1174, 0.14, { type: 'triangle', gain: 0.22 }); tone(1568, 0.22, { type: 'triangle', gain: 0.22, delay: 0.09 }); },
    hook() { noise(0.25, { freq: 900, slide: 900, gain: 0.18 }); tone(220, 0.2, { slide: 180, gain: 0.12 }); },
    reelClick(tension) { tone(1400 + tension * 14, 0.03, { type: 'square', gain: 0.035 }); },
    lineSing(tension) { tone(300 + tension * 9, 0.3, { type: 'sawtooth', gain: 0.02 + tension / 4000 }); },
    snap() { noise(0.18, { freq: 2600, gain: 0.3, q: 2 }); tone(180, 0.4, { slide: -120, gain: 0.16 }); },
    escape() { noise(0.5, { freq: 800, slide: -500, gain: 0.14 }); tone(392, 0.5, { slide: -150, gain: 0.08 }); },
    caught(rarity) {
      const base = rarity === 'Legendary' ? 523 : rarity === 'Epic' ? 466 : 392;
      [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.55, { type: 'triangle', gain: 0.16, delay: i * 0.11 }));
      noise(0.5, { freq: 900, slide: -400, gain: 0.16 });
    },
    coin() { tone(1568, 0.12, { type: 'square', gain: 0.06 }); tone(2093, 0.2, { type: 'square', gain: 0.06, delay: 0.07 }); },
    buy() { tone(784, 0.15, { type: 'triangle', gain: 0.16 }); tone(1047, 0.3, { type: 'triangle', gain: 0.16, delay: 0.1 }); },
    denied() { tone(196, 0.25, { type: 'square', gain: 0.07 }); },
    bell() { tone(659, 1.4, { type: 'sine', gain: 0.16 }); tone(1318, 1.0, { gain: 0.05 }); },
    gull() { tone(1350, 0.28, { slide: -500, gain: 0.045, type: 'sawtooth' }); },
  };
}
