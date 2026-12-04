// Starlight Cartographer — all sounds are synthesized with WebAudio, no audio files.
// A soft chime for discoveries, a blip for scans, a thud for impacts, a hum for thrust.

export function createAudio() {
  const audio = {
    context: null,
    muted: false,
    thrustNodes: null,
  };

  audio.ensure = function ensureAudio() {
    if (!audio.context) {
      try {
        audio.context = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        audio.context = null;
      }
    }
    if (audio.context && audio.context.state === 'suspended') audio.context.resume();
    return audio.context;
  };

  audio.tone = function playTone(frequency, duration, type, volume, slideTo) {
    if (audio.muted) return;
    const context = audio.ensure();
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + duration);
    gain.gain.setValueAtTime(volume || 0.12, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  };

  audio.scanBlip = function playScanBlip() {
    audio.tone(660, 0.12, 'sine', 0.08, 880);
  };

  audio.discovery = function playDiscovery() {
    audio.tone(523, 0.22, 'sine', 0.14);
    setTimeout(() => audio.tone(659, 0.22, 'sine', 0.14), 110);
    setTimeout(() => audio.tone(784, 0.4, 'sine', 0.16), 220);
  };

  audio.pickup = function playPickup() {
    audio.tone(440, 0.1, 'triangle', 0.12, 660);
    setTimeout(() => audio.tone(880, 0.14, 'triangle', 0.1), 80);
  };

  audio.impact = function playImpact() {
    audio.tone(120, 0.18, 'sawtooth', 0.16, 60);
  };

  audio.alarm = function playAlarm() {
    audio.tone(220, 0.3, 'square', 0.07, 180);
  };

  audio.victory = function playVictory() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((note, index) => {
      setTimeout(() => audio.tone(note, 0.35, 'sine', 0.15), index * 140);
    });
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    return audio.muted;
  };

  return audio;
}
