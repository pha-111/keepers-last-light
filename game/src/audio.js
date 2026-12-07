// Procedural sound: no audio files, everything is synthesised with WebAudio.
// A soft pad hums under the scene; actions play short chimes.
export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.padOn = false;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.context.destination);
  }

  /** Start the low lamp-room hum (only after a user gesture). */
  startPad() {
    this.ensure();
    if (!this.context || this.padOn) return;
    this.padOn = true;
    const osc = this.context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 55;
    const gain = this.context.createGain();
    gain.gain.value = 0.05;
    const osc2 = this.context.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 110.3;
    const gain2 = this.context.createGain();
    gain2.gain.value = 0.02;
    osc.connect(gain).connect(this.master);
    osc2.connect(gain2).connect(this.master);
    osc.start();
    osc2.start();
  }

  tone(frequency, startAt, duration, type = 'sine', volume = 0.22) {
    if (!this.context) return;
    const osc = this.context.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const gain = this.context.createGain();
    const t = this.context.currentTime + startAt;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  play(name) {
    this.ensure();
    if (!this.context) return;
    switch (name) {
      case 'pickup':
        this.tone(660, 0, 0.14);
        this.tone(880, 0.08, 0.18);
        break;
      case 'use':
        this.tone(523, 0, 0.16);
        this.tone(659, 0.09, 0.16);
        this.tone(784, 0.18, 0.24);
        break;
      case 'error':
        this.tone(180, 0, 0.22, 'sawtooth', 0.1);
        break;
      case 'gull':
        this.tone(1200, 0, 0.09, 'triangle', 0.16);
        this.tone(1500, 0.1, 0.09, 'triangle', 0.16);
        this.tone(1100, 0.2, 0.12, 'triangle', 0.14);
        break;
      case 'unlock':
        this.tone(392, 0, 0.12, 'square', 0.1);
        this.tone(587, 0.1, 0.2, 'square', 0.1);
        break;
      case 'beam':
        this.tone(262, 0, 0.9, 'sine', 0.16);
        this.tone(330, 0.05, 0.9, 'sine', 0.14);
        this.tone(392, 0.1, 0.9, 'sine', 0.14);
        this.tone(523, 0.15, 1.1, 'sine', 0.16);
        break;
      case 'step':
        this.tone(140, 0, 0.05, 'sine', 0.05);
        break;
      default:
        break;
    }
  }
}
