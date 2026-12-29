/* 월드마블 — Web Audio 효과음 (외부 음원 파일 없음) */
(function () {
  'use strict';
  const WM = (window.WM = window.WM || {});
  let ctx = null;
  let enabled = true;

  function ac() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }

  function tone(o) {
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.to), t0 + o.dur);
    const vol = (o.vol == null ? 0.12 : o.vol);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(t0); osc.stop(t0 + o.dur + 0.03);
  }

  function noise(o) {
    const c = ac(); if (!c) return;
    const dur = o.dur || 0.06;
    const t0 = c.currentTime + (o.delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = o.freq || 1800; f.Q.value = 0.9;
    const g = c.createGain(); g.gain.value = o.vol == null ? 0.16 : o.vol;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t0);
  }

  const S = {
    setEnabled(v) { enabled = !!v; },
    isEnabled() { return enabled; },
    unlock() { ac(); },
    click() { tone({ freq: 660, to: 520, dur: 0.05, type: 'triangle', vol: 0.06 }); },
    dice() {
      for (let i = 0; i < 5; i++) noise({ delay: i * 0.055, dur: 0.045, freq: 1400 + i * 220, vol: 0.14 });
      tone({ freq: 300, to: 190, dur: 0.14, type: 'square', vol: 0.05 });
    },
    step() { tone({ freq: 520, to: 640, dur: 0.045, type: 'triangle', vol: 0.055 }); },
    coin() {
      tone({ freq: 988, dur: 0.12, type: 'triangle', vol: 0.11 });
      tone({ freq: 1319, delay: 0.085, dur: 0.2, type: 'triangle', vol: 0.11 });
    },
    pay() {
      tone({ freq: 520, to: 330, dur: 0.16, type: 'sine', vol: 0.11 });
      tone({ freq: 330, to: 220, delay: 0.11, dur: 0.18, type: 'sine', vol: 0.08 });
    },
    build() {
      noise({ dur: 0.05, freq: 420, vol: 0.22 });
      tone({ freq: 220, to: 170, dur: 0.1, type: 'square', vol: 0.07 });
      noise({ delay: 0.16, dur: 0.05, freq: 480, vol: 0.2 });
      tone({ freq: 392, delay: 0.16, dur: 0.12, type: 'triangle', vol: 0.09 });
    },
    card() {
      [784, 880, 1047, 1319].forEach((f, i) => tone({ freq: f, delay: i * 0.065, dur: 0.16, type: 'triangle', vol: 0.09 }));
    },
    jail() {
      tone({ freq: 330, to: 110, dur: 0.42, type: 'sawtooth', vol: 0.09 });
      noise({ delay: 0.08, dur: 0.08, freq: 260, vol: 0.2 });
    },
    turn() {
      tone({ freq: 587, dur: 0.1, type: 'sine', vol: 0.07 });
      tone({ freq: 784, delay: 0.09, dur: 0.14, type: 'sine', vol: 0.07 });
    },
    space() {
      tone({ freq: 440, to: 1320, dur: 0.28, type: 'sine', vol: 0.09 });
      tone({ freq: 660, to: 1760, delay: 0.06, dur: 0.26, type: 'triangle', vol: 0.05 });
    },
    win() {
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => {
        tone({ freq: f, delay: i * 0.11, dur: 0.3, type: 'triangle', vol: 0.12 });
        tone({ freq: f / 2, delay: i * 0.11, dur: 0.3, type: 'sine', vol: 0.06 });
      });
    }
  };

  WM.audio = S;
})();
