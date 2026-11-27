// Gobble Run — all sound is synthesised with WebAudio: no audio files, no
// network. A little banjo-ish pluck loop for the run, plus one-shots for the
// gobble, the jump, the pickup, the stumble and the farmer's shout.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  // A cheerful autumn pluck line (A minor pentatonic-ish), one note per beat.
  const MELODY = [220, 262, 330, 262, 392, 330, 262, 196, 220, 262, 330, 392, 330, 262, 196, 0];

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, duration, type, volume, when = 0, slideTo = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  function noise(duration, volume, lowpass = 1200) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    gobble() {
      // Gobble-gobble: three quick descending clucks.
      tone(420, 0.09, 'square', 0.10, 0, 260);
      tone(380, 0.09, 'square', 0.10, 0.11, 240);
      tone(340, 0.14, 'square', 0.12, 0.22, 200);
    },
    jump() { tone(300, 0.16, 'sine', 0.12, 0, 620); },
    slide() { noise(0.18, 0.08, 900); },
    pickup() { tone(880, 0.1, 'sine', 0.12); tone(1320, 0.14, 'sine', 0.10, 0.07); },
    feather() { tone(660, 0.12, 'triangle', 0.14); tone(990, 0.12, 'triangle', 0.14, 0.09); tone(1320, 0.2, 'triangle', 0.14, 0.18); },
    hit() {
      noise(0.22, 0.22, 500);
      tone(160, 0.3, 'sawtooth', 0.16, 0, 60);
    },
    shout() {
      // The farmer: "HEY! GET BACK HERE!"
      tone(140, 0.35, 'sawtooth', 0.14, 0, 90);
      tone(180, 0.3, 'sawtooth', 0.12, 0.3, 110);
    },
    hide() { tone(520, 0.2, 'sine', 0.08, 0, 780); },
    escape() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, i * 0.13));
    },
    caught() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'sawtooth', 0.10, i * 0.18));
    },
    click() { tone(700, 0.05, 'sine', 0.08); },
    startMusic() {
      if (musicTimer) return;
      musicTimer = setInterval(() => {
        if (muted || !ctx) return;
        const note = MELODY[musicStep % MELODY.length];
        musicStep += 1;
        if (note) tone(note, 0.22, 'triangle', 0.05);
        if (musicStep % 4 === 1) tone(110, 0.3, 'sine', 0.05);
      }, 210);
    },
    stopMusic() {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    },
  };
}
