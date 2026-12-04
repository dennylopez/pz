const MUSIC_PATTERNS = [
    [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23],
    [196, 246.94, 293.66, 246.94, 174.61, 220, 261.63, 220],
    [220, 293.66, 329.63, 440, 329.63, 293.66, 246.94, 293.66],
    [233.08, 277.18, 349.23, 311.13, 233.08, 261.63, 349.23, 311.13],
    [293.66, 369.99, 440, 587.33, 440, 369.99, 329.63, 392],
];

export class SoundManager {
    constructor() {
        this.enabled = localStorage.getItem("game.soundEnabled") !== "false";
        this.musicEnabled = localStorage.getItem("game.musicEnabled") !== "false";
        this.soundVolume = this.readVolume("game.soundVolume", 0.75);
        this.musicVolume = this.readVolume("game.musicVolume", 0.35);
        this.audio = null;
        this.musicTimer = null;
        this.musicIndex = 0;
        this.musicWorld = 0;
        this.musicVoices = new Set();
        this.paused = false;
        this.lastGroanAt = 0;
    }

    readVolume(key, fallback) {
        const stored = localStorage.getItem(key);
        const value = stored === null ? fallback : Number(stored);
        return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
    }

    getAudioContext() {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return null;
        this.audio ??= new AudioContext();
        return this.audio;
    }

    unlock() {
        const audio = this.getAudioContext();
        if (audio?.state === "suspended") {
            audio.resume().catch((error) => console.error("No se pudo reanudar el audio.", error));
        }
        if (this.musicEnabled && !this.paused) this.startMusic();
    }

    tone(frequency, duration = 0.09, type = "sine", volume = 0.045) {
        if (!this.enabled || this.soundVolume === 0) return;
        const audio = this.getAudioContext();
        if (!audio) return;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
        gain.gain.setValueAtTime(volume * this.soundVolume, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start();
        oscillator.stop(audio.currentTime + duration);
    }

    playMusicNote() {
        if (this.musicVolume === 0) return;
        const notes = MUSIC_PATTERNS[this.musicWorld] ?? MUSIC_PATTERNS[0];
        const audio = this.getAudioContext();
        if (!audio) return;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const now = audio.currentTime;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(notes[this.musicIndex % notes.length], now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.04 * this.musicVolume, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        this.musicVoices.add(oscillator);
        oscillator.addEventListener("ended", () => this.musicVoices.delete(oscillator), { once: true });
        oscillator.start(now);
        oscillator.stop(now + 0.56);
        this.musicIndex += 1;
    }

    startMusic() {
        if (!this.musicEnabled || this.musicVolume === 0 || this.paused || this.musicTimer !== null) return;
        if (!this.getAudioContext()) return;
        this.playMusicNote();
        this.musicTimer = window.setInterval(() => this.playMusicNote(), 700);
    }

    stopMusic() {
        if (this.musicTimer !== null) {
            window.clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
        for (const voice of this.musicVoices) voice.stop();
        this.musicVoices.clear();
    }

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        localStorage.setItem("game.musicEnabled", String(this.musicEnabled));
        if (this.musicEnabled) this.unlock();
        else this.stopMusic();
        return this.musicEnabled;
    }

    setPaused(paused) {
        this.paused = paused;
        if (paused) this.stopMusic();
        else this.unlock();
    }

    setWorld(worldIndex) {
        const index = Number(worldIndex);
        if (!Number.isInteger(index) || index < 0 || index >= MUSIC_PATTERNS.length) {
            throw new RangeError("El mundo musical no es válido.");
        }
        const nextWorld = index;
        if (nextWorld === this.musicWorld) return;
        this.musicWorld = nextWorld;
        this.musicIndex = 0;
        const shouldRestart = this.musicTimer !== null;
        this.stopMusic();
        if (shouldRestart) this.startMusic();
    }

    setSoundVolume(volume) {
        const value = Number(volume);
        if (!Number.isFinite(value)) throw new TypeError("El volumen de efectos debe ser numérico.");
        this.soundVolume = Math.min(1, Math.max(0, value));
        localStorage.setItem("game.soundVolume", String(this.soundVolume));
    }

    setMusicVolume(volume) {
        const value = Number(volume);
        if (!Number.isFinite(value)) throw new TypeError("El volumen de música debe ser numérico.");
        this.musicVolume = Math.min(1, Math.max(0, value));
        localStorage.setItem("game.musicVolume", String(this.musicVolume));
        if (this.musicVolume === 0) this.stopMusic();
        else if (this.musicEnabled && !this.paused) this.startMusic();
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
        this.tone(440, 0.28, "triangle", 0.025);
        this.tone(554.37, 0.32, "triangle", 0.02);
        this.tone(659.25, 0.36, "sine", 0.02);
    }
    playVictory() {
        this.tone(523.25, 0.3, "sine", 0.04);
        this.tone(659.25, 0.36, "sine", 0.035);
        this.tone(783.99, 0.48, "triangle", 0.035);
    }
    playDefeat() {
        this.tone(392, 0.35, "triangle", 0.03);
        this.tone(293.66, 0.45, "sine", 0.03);
        this.tone(220, 0.6, "sine", 0.025);
    }
    toggle() {
        this.enabled = !this.enabled;
        localStorage.setItem("game.soundEnabled", String(this.enabled));
        return this.enabled;
    }
}
