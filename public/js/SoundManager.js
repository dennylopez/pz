export class SoundManager {
    constructor() {
        this.enabled = true;
        this.audio = null;
    }

    tone(frequency, duration = 0.09, type = "sine", volume = 0.045) {
        if (!this.enabled) return;
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.audio ??= new AudioContext();
        if (this.audio.state === "suspended") this.audio.resume();
        const oscillator = this.audio.createOscillator();
        const gain = this.audio.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, this.audio.currentTime);
        gain.gain.setValueAtTime(volume, this.audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.audio.currentTime + duration);
        oscillator.connect(gain);
        gain.connect(this.audio.destination);
        oscillator.start();
        oscillator.stop(this.audio.currentTime + duration);
    }

    playShot(frozen = false) { this.tone(frozen ? 760 : 520, 0.07, "triangle", 0.025); }
    playPop() { this.tone(220, 0.12, "sawtooth", 0.035); }
    playSun() { this.tone(880, 0.16, "sine", 0.05); }
    playPlant() { this.tone(390, 0.13, "triangle", 0.04); }
    toggle() { this.enabled = !this.enabled; return this.enabled; }
}
