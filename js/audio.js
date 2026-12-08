/* 轻量 WebAudio 音效与背景音乐（无外部音频文件） */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};
  var A = {
    ctx: null, master: null, musicGain: null, sfxGain: null,
    musicOn: true, sfxOn: true, timer: null, step: 0, started: false,
    init: function () {
      if (this.ctx) return;
      try {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = 0.6;
        this.master.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.16;
        this.musicGain.connect(this.master);
        this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 0.4;
        this.sfxGain.connect(this.master);
      } catch (e) { this.ctx = null; }
    },
    resume: function () {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
      if (!this.started) { this.started = true; this.startMusic(); }
    },
    tone: function (freq, dur, type, gain, dest, delay) {
      if (!this.ctx || !dest) return;
      try {
        var t = this.ctx.currentTime + (delay || 0);
        var o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain || 0.2), t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
      } catch (e) {}
    },
    play: function (name) {
      if (!this.sfxOn) return;
      this.init();
      if (!this.ctx) return;
      var d = this.sfxGain;
      switch (name) {
        case 'click': this.tone(660, 0.08, 'sine', 0.18, d); break;
        case 'buy': this.tone(523, 0.1, 'triangle', 0.25, d); this.tone(784, 0.14, 'triangle', 0.2, d, 0.07); break;
        case 'merge': [523, 659, 784, 1046].forEach(function (f, i) { A.tone(f, 0.18, 'sine', 0.22, d, i * 0.06); }); break;
        case 'deploy': this.tone(392, 0.12, 'triangle', 0.22, d); this.tone(587, 0.16, 'triangle', 0.2, d, 0.08); break;
        case 'recall': this.tone(784, 0.12, 'sine', 0.2, d); this.tone(523, 0.16, 'sine', 0.18, d, 0.08); break;
        case 'attack': this.tone(880, 0.05, 'square', 0.08, d); break;
        case 'hit': this.tone(240, 0.07, 'square', 0.12, d); break;
        case 'kill': this.tone(440, 0.09, 'triangle', 0.18, d); this.tone(660, 0.12, 'triangle', 0.15, d, 0.06); break;
        case 'buff': [659, 880, 1174].forEach(function (f, i) { A.tone(f, 0.22, 'sine', 0.2, d, i * 0.08); }); break;
        case 'spin': this.tone(330, 0.08, 'square', 0.14, d); break;
        case 'gem': [784, 988, 1318].forEach(function (f, i) { A.tone(f, 0.25, 'sine', 0.22, d, i * 0.09); }); break;
        case 'win': [523, 659, 784, 1046, 1318].forEach(function (f, i) { A.tone(f, 0.3, 'triangle', 0.24, d, i * 0.1); }); break;
        case 'lose': [440, 349, 262].forEach(function (f, i) { A.tone(f, 0.35, 'sine', 0.22, d, i * 0.14); }); break;
      }
    },
    startMusic: function () {
      var self = this;
      if (this.timer) clearInterval(this.timer);
      var notes = [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880, 783.99,
        523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 587.33];
      this.timer = setInterval(function () {
        if (!self.musicOn || !self.ctx) return;
        var f = notes[self.step % notes.length];
        self.tone(f, 0.42, 'sine', 0.16, self.musicGain);
        if (self.step % 4 === 0) self.tone(f / 2, 0.6, 'triangle', 0.1, self.musicGain);
        self.step++;
      }, 420);
    },
    setMusic: function (on) {
      this.musicOn = !!on;
      if (this.musicGain) this.musicGain.gain.value = on ? 0.16 : 0;
    },
    setSfx: function (on) { this.sfxOn = !!on; if (this.sfxGain) this.sfxGain.gain.value = on ? 0.4 : 0; }
  };
  SG.audio = A;
})(typeof window !== 'undefined' ? window : globalThis);
