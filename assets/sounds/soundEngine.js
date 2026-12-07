/* ==========================================================================
   SPRING BRIDGE — Procedural Cartoon Sound Engine (Web Audio API)
   Zero external network requests; works reliably offline & over file://
   ========================================================================== */

(function (global) {
  const SpringBridge = (global.SpringBridge = global.SpringBridge || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this._lastAdjustTime = 0;
    }

    init() {
      if (this.ctx) return;
      try {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      } catch (_err) {
        this.ctx = null;
      }
    }

    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
    }

    isEnabled() {
      return this.enabled;
    }

    _playTone(opts) {
      if (!this.enabled) return;
      this.unlock();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime + (opts.delay || 0);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = opts.type || 'sine';
        osc.frequency.setValueAtTime(opts.freqStart || 440, now);
        if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
          if (opts.exp) {
            osc.frequency.exponentialRampToValueAtTime(
              Math.max(20, opts.freqEnd),
              now + (opts.duration || 0.15)
            );
          } else {
            osc.frequency.linearRampToValueAtTime(
              opts.freqEnd,
              now + (opts.duration || 0.15)
            );
          }
        }

        const vol = opts.volume != null ? opts.volume : 0.18;
        const dur = opts.duration || 0.15;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_err) {
        // Ignore audio errors safely
      }
    }

    playClick() {
      this._playTone({
        type: 'triangle',
        freqStart: 520,
        freqEnd: 740,
        duration: 0.06,
        volume: 0.12,
        exp: true
      });
    }

    playPlaceSpring() {
      this._playTone({
        type: 'triangle',
        freqStart: 280,
        freqEnd: 540,
        duration: 0.1,
        volume: 0.16,
        exp: true
      });
      this._playTone({
        type: 'sine',
        freqStart: 640,
        freqEnd: 780,
        duration: 0.08,
        delay: 0.04,
        volume: 0.12,
        exp: true
      });
    }

    playAdjustTick() {
      const nowMs = performance.now();
      if (nowMs - this._lastAdjustTime < 65) return;
      this._lastAdjustTime = nowMs;
      this._playTone({
        type: 'sine',
        freqStart: 620,
        freqEnd: 690,
        duration: 0.03,
        volume: 0.05
      });
    }

    playRemoveSpring() {
      this._playTone({
        type: 'triangle',
        freqStart: 460,
        freqEnd: 240,
        duration: 0.11,
        volume: 0.14,
        exp: true
      });
    }

    playInvalid() {
      this._playTone({
        type: 'sawtooth',
        freqStart: 190,
        freqEnd: 130,
        duration: 0.12,
        volume: 0.1
      });
    }

    playSpringBounce(strength = 'standard') {
      // Cartoon "BOING!" modulated pitch glide
      const base =
        strength === 'light' ? 290 : strength === 'power' ? 190 : 240;
      const peak =
        strength === 'light' ? 680 : strength === 'power' ? 920 : 760;

      if (!this.enabled) return;
      this.unlock();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(peak, now + 0.16);
        osc.frequency.exponentialRampToValueAtTime(peak * 0.78, now + 0.34);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(26, now);
        lfoGain.gain.setValueAtTime(34, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.38);
        lfo.stop(now + 0.38);
      } catch (_err) {}
    }

    playLand() {
      this._playTone({
        type: 'sine',
        freqStart: 175,
        freqEnd: 95,
        duration: 0.075,
        volume: 0.11,
        exp: true
      });
    }

    playStar() {
      this._playTone({
        type: 'sine',
        freqStart: 784,
        freqEnd: 1046.5,
        duration: 0.12,
        volume: 0.18,
        exp: true
      });
      this._playTone({
        type: 'triangle',
        freqStart: 1046.5,
        freqEnd: 1568,
        duration: 0.18,
        delay: 0.07,
        volume: 0.15,
        exp: true
      });
    }

    playCheckpoint() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._playTone({
          type: 'triangle',
          freqStart: n,
          freqEnd: n * 1.02,
          duration: 0.16,
          delay: i * 0.065,
          volume: 0.16
        });
      });
    }

    playHurt() {
      this._playTone({
        type: 'sawtooth',
        freqStart: 320,
        freqEnd: 95,
        duration: 0.26,
        volume: 0.18,
        exp: true
      });
      this._playTone({
        type: 'square',
        freqStart: 210,
        freqEnd: 75,
        duration: 0.28,
        delay: 0.04,
        volume: 0.1
      });
    }

    playLevelWin() {
      const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      melody.forEach((freq, idx) => {
        this._playTone({
          type: 'triangle',
          freqStart: freq,
          freqEnd: freq,
          duration: idx === melody.length - 1 ? 0.36 : 0.14,
          delay: idx * 0.085,
          volume: 0.18
        });
      });
    }

    playVictoryFanfare() {
      const notes = [
        { f: 523.25, d: 0.12, t: 0.0 },
        { f: 659.25, d: 0.12, t: 0.11 },
        { f: 783.99, d: 0.12, t: 0.22 },
        { f: 1046.5, d: 0.22, t: 0.34 },
        { f: 880.0, d: 0.14, t: 0.56 },
        { f: 1046.5, d: 0.45, t: 0.7 }
      ];
      notes.forEach((n) => {
        this._playTone({
          type: 'triangle',
          freqStart: n.f,
          freqEnd: n.f * 1.01,
          duration: n.d,
          delay: n.t,
          volume: 0.2
        });
      });
    }

    playGameOver() {
      const notes = [392.0, 349.23, 311.13, 246.94];
      notes.forEach((freq, idx) => {
        this._playTone({
          type: 'sawtooth',
          freqStart: freq,
          freqEnd: freq * 0.92,
          duration: idx === notes.length - 1 ? 0.38 : 0.16,
          delay: idx * 0.14,
          volume: 0.12
        });
      });
    }
  }

  SpringBridge.SoundEngine = SoundEngine;
})(window);
