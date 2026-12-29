/* =====================================================================
   에이지 원더스 — Web Audio 효과음 (외부 오디오 파일 없음, 합성음)
   ===================================================================== */
(function () {
  'use strict';
  const AW = window.AW;
  let ctx = null;
  let enabled = true;
  try { enabled = localStorage.getItem('aw.sound') !== 'off'; } catch (e) { /* ignore */ }

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* ignore */ } }
    return ctx;
  }

  function tone(freq, start, dur, type, gain, slideTo) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (start || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  function noise(start, dur, gain, filterFreq) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (start || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = c.createGain(); g.gain.setValueAtTime(gain || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t0);
  }

  const S = {
    select: function () { tone(660, 0, 0.07, 'triangle', 0.07); },
    build: function () {
      tone(523.25, 0, 0.12, 'triangle', 0.12);
      tone(659.25, 0.07, 0.16, 'triangle', 0.11);
      noise(0, 0.06, 0.05, 900);
    },
    coin: function () {
      tone(1318.5, 0, 0.06, 'square', 0.04);
      tone(1760, 0.05, 0.09, 'square', 0.035);
    },
    discard: function () { tone(330, 0, 0.12, 'sawtooth', 0.06, 180); noise(0, 0.1, 0.05, 700); },
    wonder: function () {
      tone(196, 0, 0.5, 'sine', 0.16);
      tone(293.66, 0.05, 0.5, 'sine', 0.12);
      tone(392, 0.1, 0.6, 'triangle', 0.1);
      tone(587.33, 0.18, 0.55, 'triangle', 0.08);
    },
    conflictWin: function () {
      tone(392, 0, 0.14, 'sawtooth', 0.09);
      tone(523.25, 0.12, 0.2, 'triangle', 0.12);
      noise(0, 0.16, 0.1, 500);
    },
    conflictLose: function () {
      tone(220, 0, 0.25, 'sawtooth', 0.09, 130);
      noise(0, 0.2, 0.1, 350);
    },
    turn: function () { tone(440, 0, 0.08, 'sine', 0.06); },
    error: function () { tone(180, 0, 0.14, 'square', 0.05, 140); },
    fanfare: function () {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      notes.forEach(function (n, i) {
        tone(n, i * 0.11, i === notes.length - 1 ? 0.5 : 0.16, 'triangle', 0.12);
        tone(n / 2, i * 0.11, i === notes.length - 1 ? 0.5 : 0.16, 'sine', 0.06);
      });
    }
  };

  AW.audio = {
    play: function (name) { try { if (S[name]) S[name](); } catch (e) { /* ignore */ } },
    isEnabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem('aw.sound', enabled ? 'on' : 'off'); } catch (e) { /* ignore */ }
      if (enabled) ensure();
    },
    toggle: function () { this.setEnabled(!enabled); return enabled; }
  };
})();
