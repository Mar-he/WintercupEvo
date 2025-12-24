// Sound effects service using Web Audio API
class SoundService {
  private audioContext: AudioContext | null = null;

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.audioContext;
  }

  // Create a beep tone
  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.3) {
    const ctx = this.getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = type;

    gainNode.gain.setValueAtTime(volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  }

  // Dice roll sound - clicking/tumbling effect
  playRollSound() {
    // Create multiple rapid clicks to simulate dice tumbling
    for (let i = 0; i < 8; i++) {
      setTimeout(() => {
        const freq = 200 + Math.random() * 400;
        this.playTone(freq, 0.05, 'square', 0.1);
      }, i * 50);
    }
  }

  // Sound when dice is spinning - building anticipation
  playSpinSound() {
    const ctx = this.getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Rising pitch
    oscillator.frequency.setValueAtTime(200, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 1.5);
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 1.5);
  }

  // Celebration sound - fanfare when team is assigned
  playCelebrationSound() {
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

    notes.forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.3, 'sine', 0.2);
      }, index * 100);
    });

    // Add a shimmer effect
    setTimeout(() => {
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          this.playTone(1500 + i * 200, 0.1, 'sine', 0.05);
        }, i * 30);
      }
    }, 400);
  }

  // Final celebration when all teams are assigned
  playFinalCelebrationSound() {
    // Major chord progression
    const chords = [
      [261.63, 329.63, 392.00], // C major
      [293.66, 369.99, 440.00], // D major
      [329.63, 415.30, 493.88], // E major
      [349.23, 440.00, 523.25], // F major
      [392.00, 493.88, 587.33], // G major
      [523.25, 659.25, 783.99], // C major (octave up)
    ];

    chords.forEach((chord, chordIndex) => {
      setTimeout(() => {
        chord.forEach((freq) => {
          this.playTone(freq, 0.4, 'sine', 0.15);
        });
      }, chordIndex * 150);
    });
  }

  // Tick sound for dice number changes
  playTickSound() {
    this.playTone(600 + Math.random() * 200, 0.03, 'square', 0.08);
  }

  // Error/warning sound
  playErrorSound() {
    this.playTone(200, 0.3, 'sawtooth', 0.2);
    setTimeout(() => {
      this.playTone(150, 0.4, 'sawtooth', 0.15);
    }, 150);
  }
}

export const soundService = new SoundService();
