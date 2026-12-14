const SFX = (() => {
  let ctx = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.25, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  return {
    unlock() { ensure(); },
    hit() {
      tone(880, 0.08, 'square', 0.3);
      tone(1200, 0.06, 'square', 0.2, 0.04);
    },
    bounce() { tone(420, 0.07, 'triangle', 0.28); },
    miss() {
      tone(220, 0.25, 'sawtooth', 0.22);
      tone(140, 0.3, 'sawtooth', 0.18, 0.05);
    },
    score() {
      tone(660, 0.12, 'sine', 0.25);
      tone(880, 0.16, 'sine', 0.22, 0.1);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.28, i * 0.13));
    },
    lose() {
      [440, 392, 330, 262].forEach((f, i) => tone(f, 0.24, 'triangle', 0.25, i * 0.15));
    },
    vibrate(p) {
      if (navigator.vibrate) { try { navigator.vibrate(p); } catch(e){} }
    }
  };
})();