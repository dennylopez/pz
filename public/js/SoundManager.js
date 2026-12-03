export class SoundManager {
    constructor() {
        this.enabled = true;
        this.audio = null;
        this.lastGroanAt = 0;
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
    playCrunch() { this.tone(145, 0.08, "sawtooth", 0.025); }
    playImpact() { this.tone(180, 0.07, "square", 0.03); }
    playMower() { this.tone(260, 0.35, "sawtooth", 0.035); }
    playZombieGroan() {
        const now = performance.now();
        if (now - this.lastGroanAt < 800) return;
        this.lastGroanAt = now;
        this.tone(112, 0.24, "sawtooth", 0.02);
    }
    playWaveAlert() {
        if (this.enabled && "speechSynthesis" in window) {
            const announcement = new SpeechSynthesisUtterance("A huge wave of zombies is approaching!");
            announcement.lang = "en-US";
            announcement.volume = 0.35;
            window.speechSynthesis.speak(announcement);
        }
        this.tone(440, 0.15, "square", 0.025);
        setTimeout(() => this.tone(660, 0.15, "square", 0.025), 170);
        setTimeout(() => this.tone(880, 0.24, "square", 0.03), 340);
    }
    toggle() { this.enabled = !this.enabled; return this.enabled; }
}
