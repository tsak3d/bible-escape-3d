// =============================================================================
// ΘΕΜΑΤΙΚΟΣ ΗΧΟΣ & ΜΟΥΣΙΚΗ ΑΤΜΟΣΦΑΙΡΑ (100% Web Audio API — χωρίς εξωτερικά αρχεία)
// Κάθε δωμάτιο έχει τη δική του ζωντανή ηχητική ατμόσφαιρα + εφέ δράσης
// =============================================================================

class BibleAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambienceGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.volume = 0.65;
    this.currentMode = null;
    this.activeNodes = [];
    this.activeTimers = [];
    this.noiseBuffer = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.45;
    this.ambienceGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.75;
    this.sfxGain.connect(this.masterGain);

    // Δημιουργία buffer λευκού θορύβου για βροχή, ρυάκι, κύματα, άνεμο
    const bufferSize = this.ctx.sampleRate * 3;
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.initialized = true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  stopAmbience() {
    this.activeTimers.forEach(t => clearInterval(t));
    this.activeTimers = [];
    const now = this.ctx ? this.ctx.currentTime : 0;
    this.activeNodes.forEach(node => {
      try {
        if (node.gain && node.gain.setTargetAtTime) {
          node.gain.setTargetAtTime(0.0001, now, 0.25);
        }
        if (node.stop) {
          setTimeout(() => {
            try { node.stop(); } catch (e) {}
            try { node.disconnect(); } catch (e) {}
          }, 500);
        } else if (node.disconnect) {
          setTimeout(() => {
            try { node.disconnect(); } catch (e) {}
          }, 550);
        }
      } catch (e) {}
    });
    this.activeNodes = [];
  }

  createNoiseLoop(filterType, freq, q, gainVal) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal), this.ctx.currentTime + 1.1);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    src.start();

    this.activeNodes.push(src, filter, gain);
    return { src, filter, gain };
  }

  playSoftNote(freq, duration = 1.6, type = 'triangle', volume = 0.12, delay = 0) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playBirdChirp() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const base = 1800 + Math.random() * 1100;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.19);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playThunderRumble() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(45, now + 2.4);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    src.start(now);
    src.stop(now + 2.7);
  }

  setAmbience(mode) {
    if (!this.initialized) return;
    if (this.currentMode === mode) return;
    this.currentMode = mode;
    this.stopAmbience();

    const now = this.ctx.currentTime;

    if (mode === 'library') {
      // Ζεστή αίθουσα με απαλή μυστηριώδη άρπα
      this.createNoiseLoop('lowpass', 220, 0.7, 0.05);
      const notes = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63, 293.66];
      let idx = 0;
      this.playSoftNote(notes[0], 2.2, 'sine', 0.09);
      const timer = setInterval(() => {
        idx = (idx + 1) % notes.length;
        this.playSoftNote(notes[idx], 2.1, 'sine', 0.085);
      }, 1500);
      this.activeTimers.push(timer);
    }

    else if (mode === 'noah_rain') {
      // Κιβωτός του Νώε: Απαλή σταθερή βροχή + ζεστό τρίξιμο ξύλου + απαλές νότες
      this.createNoiseLoop('bandpass', 1100, 0.6, 0.22);
      this.createNoiseLoop('lowpass', 280, 0.8, 0.11);
      const arkScale = [220, 261.63, 293.66, 329.63, 392.0];
      let step = 0;
      const timer = setInterval(() => {
        const f = arkScale[step % arkScale.length];
        step++;
        this.playSoftNote(f, 2.5, 'triangle', 0.065);
      }, 2200);
      this.activeTimers.push(timer);
    }

    else if (mode === 'noah_rainbow') {
      // Μετά τη λύση στη Κιβωτό: Η βροχή σταματά, πουλιά & χαρούμενη άρπα
      this.createNoiseLoop('bandpass', 600, 1.0, 0.03);
      const majorArp = [261.63, 329.63, 392.0, 523.25, 659.25, 523.25];
      let step = 0;
      const timer = setInterval(() => {
        this.playSoftNote(majorArp[step % majorArp.length], 1.8, 'sine', 0.095);
        if (step % 2 === 0) setTimeout(() => this.playBirdChirp(), 300);
        step++;
      }, 1150);
      this.activeTimers.push(timer);
    }

    else if (mode === 'david_valley') {
      // Κοιλάδα του Δαβίδ: Κελάρυσμα ρυακιού + γλυκιά λύρα του Δαβίδ
      const stream = this.createNoiseLoop('bandpass', 850, 1.4, 0.14);
      // LFO για φυσικό κελάρυσμα νερού
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.6;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(stream.filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);

      // Πεντατονική λύρα του Δαβίδ
      const lyre = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 440.0, 392.0];
      let i = 0;
      this.playSoftNote(lyre[0], 1.9, 'triangle', 0.11);
      const timer = setInterval(() => {
        i = (i + 1) % lyre.length;
        this.playSoftNote(lyre[i], 1.7, 'triangle', 0.1);
        if (i % 4 === 0) {
          this.playSoftNote(lyre[i] * 0.5, 2.4, 'sine', 0.06);
        }
      }, 1100);
      this.activeTimers.push(timer);
    }

    else if (mode === 'galilee_storm') {
      // Τρικυμία στη Γαλιλαία: Κύματα + άνεμος + μακρινές βροντές
      const waves = this.createNoiseLoop('lowpass', 480, 0.9, 0.3);
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.22;
      lfoGain.gain.value = 220;
      lfo.connect(lfoGain);
      lfoGain.connect(waves.filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);

      this.createNoiseLoop('bandpass', 720, 2.2, 0.12);

      // Περιοδικές απαλές βροντές
      setTimeout(() => { if (this.currentMode === 'galilee_storm') this.playThunderRumble(); }, 1600);
      const timer = setInterval(() => {
        if (Math.random() < 0.7) this.playThunderRumble();
      }, 6500);
      this.activeTimers.push(timer);
    }

    else if (mode === 'galilee_calm') {
      // Γαλήνια Γαλιλαία μετά το θαύμα: Απαλά κυματάκια + φωτεινές συγχορδίες
      const calm = this.createNoiseLoop('lowpass', 320, 0.7, 0.09);
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain);
      lfoGain.connect(calm.filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);

      const peaceful = [261.63, 329.63, 392.0, 523.25, 493.88, 392.0];
      let i = 0;
      const timer = setInterval(() => {
        this.playSoftNote(peaceful[i % peaceful.length], 2.8, 'sine', 0.09);
        i++;
      }, 1700);
      this.activeTimers.push(timer);
    }

    else if (mode === 'jericho_road') {
      // Ο Δρόμος προς την Ιεριχώ: Θερμό αεράκι + γλυκιά μεσογειακή μελωδία
      this.createNoiseLoop('bandpass', 520, 1.5, 0.065);
      // Θερμή μεσογειακή κλίμακα (Δώρια / φρυγική απαλή)
      const med = [293.66, 329.63, 349.23, 440.0, 493.88, 440.0, 349.23, 329.63];
      let i = 0;
      this.playSoftNote(med[0], 1.6, 'triangle', 0.1);
      const timer = setInterval(() => {
        i = (i + 1) % med.length;
        this.playSoftNote(med[i], 1.5, 'triangle', 0.095);
      }, 1150);
      this.activeTimers.push(timer);
    }

    else if (mode === 'garden_morning') {
      // Φωτεινός Κήπος Ανάστασης: Πρωινό κελάηδισμα + λαμπερές φωτεινές καμπάνες
      this.createNoiseLoop('bandpass', 700, 1.2, 0.03);
      const lightChord = [329.63, 392.0, 493.88, 523.25, 659.25, 783.99];
      let i = 0;
      this.playBirdChirp();
      const timer = setInterval(() => {
        this.playSoftNote(lightChord[i % lightChord.length], 2.4, 'sine', 0.1);
        if (i % 2 === 0) setTimeout(() => this.playBirdChirp(), 420);
        if (i % 3 === 1) setTimeout(() => this.playBirdChirp(), 820);
        i++;
      }, 1350);
      this.activeTimers.push(timer);
    }

    else if (mode === 'garden_victory') {
      // Εορταστική ατμόσφαιρα νίκης στον Κήπο της Ανάστασης
      const joy = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 783.99];
      let i = 0;
      const timer = setInterval(() => {
        this.playSoftNote(joy[i % joy.length], 2.0, 'sine', 0.11);
        if (i % 2 === 0) this.playBirdChirp();
        i++;
      }, 900);
      this.activeTimers.push(timer);
    }
  }

  // ---- Ηχητικά Εφέ (SFX) ----
  playClick() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playStep() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260 + Math.random() * 120;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.08);
  }

  playStonePickup(count) {
    this.init();
    if (!this.ctx || this.muted) return;
    const base = 440 + count * 65;
    this.playSfxTone(base, 0.25, 'triangle', 0.22, 0);
    this.playSfxTone(base * 1.25, 0.35, 'sine', 0.18, 0.08);
  }

  playError() {
    this.init();
    if (!this.ctx || this.muted) return;
    this.playSfxTone(220, 0.18, 'sawtooth', 0.12, 0);
    this.playSfxTone(180, 0.26, 'sawtooth', 0.12, 0.13);
  }

  playSuccess() {
    this.init();
    if (!this.ctx || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playSfxTone(n, 0.45, 'triangle', 0.22, idx * 0.1);
    });
  }

  playDoorOpen() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Μεταλλικό κλικ ξεκλειδώματος λουκέτου («κλακ-κλινκ»)
    this.playSfxTone(1180, 0.09, 'square', 0.24, 0.0);
    this.playSfxTone(1640, 0.14, 'triangle', 0.28, 0.07);

    // 2. Ρεαλιστικό τρίξιμο βαριάς ξύλινης/πέτρινης πύλης που ανοίγει (0.18s - 1.55s)
    const creakOsc = this.ctx.createOscillator();
    const creakFilter = this.ctx.createBiquadFilter();
    const creakGain = this.ctx.createGain();
    creakOsc.type = 'sawtooth';
    creakOsc.frequency.setValueAtTime(145, now + 0.18);
    creakOsc.frequency.exponentialRampToValueAtTime(215, now + 0.55);
    creakOsc.frequency.exponentialRampToValueAtTime(125, now + 1.05);
    creakOsc.frequency.exponentialRampToValueAtTime(175, now + 1.48);

    creakFilter.type = 'bandpass';
    creakFilter.frequency.setValueAtTime(420, now + 0.18);
    creakFilter.Q.value = 5.5;

    creakGain.gain.setValueAtTime(0.0001, now + 0.18);
    creakGain.gain.linearRampToValueAtTime(0.24, now + 0.34);
    creakGain.gain.setValueAtTime(0.2, now + 1.15);
    creakGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

    creakOsc.connect(creakFilter);
    creakFilter.connect(creakGain);
    creakGain.connect(this.sfxGain);
    creakOsc.start(now + 0.18);
    creakOsc.stop(now + 1.6);

    // 3. Βαρύς ήχος κύλισης/μετακίνησης της πύλης + γδούπος όταν σταματάει ανοιχτή
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(320, now + 0.18);
      f.frequency.exponentialRampToValueAtTime(120, now + 1.55);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.18);
      g.gain.linearRampToValueAtTime(0.45, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      src.start(now + 0.18);
      src.stop(now + 1.7);
    }

    // 4. Βαθύς γδούπος ανοιχτής πόρτας + φωτεινή νότα επιβεβαίωσης
    this.playSfxTone(82, 0.28, 'sine', 0.4, 1.48);
    this.playSfxTone(523.25, 0.65, 'triangle', 0.22, 1.55);
  }

  playVictoryFanfare() {
    this.init();
    if (!this.ctx || this.muted) return;
    const fanfare = [
      { f: 523.25, d: 0.25, t: 0.0 },
      { f: 659.25, d: 0.25, t: 0.16 },
      { f: 783.99, d: 0.25, t: 0.32 },
      { f: 1046.5, d: 0.75, t: 0.48 },
      { f: 783.99, d: 0.22, t: 0.95 },
      { f: 1046.5, d: 1.3, t: 1.15 }
    ];
    fanfare.forEach(n => {
      this.playSfxTone(n.f, n.d, 'triangle', 0.26, n.t);
      this.playSfxTone(n.f * 0.5, n.d, 'sine', 0.14, n.t);
    });
  }

  playSfxTone(freq, duration, type, vol, delay) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }
}

window.audioEngine = new BibleAudioEngine();
