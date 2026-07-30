/**
 * Web Audio API synthesizer for generating mood-based ambient music
 * Maps emotional parameters to musical elements
 */

// Musical scale definitions (semitone intervals from root)
const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  natural_minor: [0, 2, 3, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9],
  pentatonic_minor: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
};

// Note frequencies (A4 = 440Hz)
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function noteToFrequency(note: string, octave: number): number {
  const noteIndex = NOTE_NAMES.indexOf(note.replace('b', '').replace('#', ''));
  const adjustedIndex = note.includes('b')
    ? (NOTE_NAMES.indexOf(note.replace('b', '')) - 1 + 12) % 12
    : note.includes('#')
      ? NOTE_NAMES.indexOf(note)
      : noteIndex;
  const semitonesFromA4 = (adjustedIndex - 9) + (octave - 4) * 12;
  return 440 * Math.pow(2, semitonesFromA4 / 12);
}

function parseKey(key: string): { note: string; octave: number } {
  const match = key.match(/^([A-G][#b]?)\s*(\d)?/);
  if (!match) return { note: 'C', octave: 4 };
  return {
    note: match[1],
    octave: match[2] ? parseInt(match[2]) : 4,
  };
}

export interface MusicParams {
  tempo: number;
  key: string;
  mode: string;
  scale: string;
  timeSignature: string;
  dynamics: string;
  texture: string;
  instruments: string[];
  mood: string;
  genre: string;
  description: string;
}

export interface SynthState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
}

type StateCallback = (state: SynthState) => void;

export class MoodSynthesizer {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private startTime = 0;
  private scheduledNodes: AudioScheduledSourceNode[] = [];
  private animationFrameId: number | null = null;
  private stateCallback: StateCallback | null = null;
  private duration = 30; // seconds
  private params: MusicParams | null = null;

  onStateChange(callback: StateCallback): void {
    this.stateCallback = callback;
  }

  private updateState(): void {
    if (!this.stateCallback) return;
    const currentTime = this.isPlaying
      ? (this.audioCtx?.currentTime ?? 0) - this.startTime
      : 0;
    this.stateCallback({
      isPlaying: this.isPlaying,
      currentTime,
      duration: this.duration,
    });
  }

  private startAnimationLoop(): void {
    const loop = (): void => {
      if (!this.isPlaying) return;
      this.updateState();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    loop();
  }

  private stopAnimationLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  async play(params: MusicParams): Promise<void> {
    if (this.isPlaying) {
      this.stop();
    }

    this.params = params;
    this.audioCtx = new AudioContext();
    this.masterGain = this.audioCtx.createGain();
    this.masterGain.gain.value = this.dynamicsToGain(params.dynamics);
    this.masterGain.connect(this.audioCtx.destination);

    this.isPlaying = true;
    this.startTime = this.audioCtx.currentTime;

    // Schedule the musical pattern
    this.scheduleMusic(params);

    // Auto-stop after duration
    setTimeout(() => {
      if (this.isPlaying) {
        this.stop();
      }
    }, this.duration * 1000);

    this.startAnimationLoop();
    this.updateState();
  }

  stop(): void {
    this.isPlaying = false;
    this.stopAnimationLoop();

    this.scheduledNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        // ignore already stopped
      }
    });
    this.scheduledNodes = [];

    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }

    this.updateState();
  }

  private dynamicsToGain(dynamics: string): number {
    const map: Record<string, number> = {
      ppp: 0.05, pp: 0.1, p: 0.2, mp: 0.35,
      mf: 0.5, f: 0.7, ff: 0.85, fff: 1.0,
    };
    return map[dynamics] ?? 0.35;
  }

  private scheduleMusic(params: MusicParams): void {
    if (!this.audioCtx || !this.masterGain) return;

    const { note: rootNote, octave } = parseKey(params.key);
    const rootFreq = noteToFrequency(rootNote, octave);
    const scaleIntervals = SCALES[params.scale] || SCALES[params.mode] || SCALES.minor;
    const beatDuration = 60 / params.tempo; // seconds per beat
    const totalBeats = Math.floor(this.duration / beatDuration);

    // Create reverb via convolver (simple impulse)
    const reverb = this.createReverb(this.audioCtx);
    const reverbGain = this.audioCtx.createGain();
    reverbGain.gain.value = params.texture === 'dense' ? 0.4 : 0.25;
    reverb.connect(reverbGain);
    reverbGain.connect(this.masterGain);

    // Determine number of voices based on texture
    const voiceCount = params.texture === 'sparse' ? 1 : params.texture === 'dense' ? 3 : 2;

    // Schedule melody voice
    this.scheduleMelody(
      rootFreq, scaleIntervals, beatDuration, totalBeats, params, voiceCount
    );

    // Schedule bass/pad voice
    this.scheduleBass(rootFreq, scaleIntervals, beatDuration, totalBeats, params);

    // Schedule ambient texture
    if (params.texture !== 'sparse') {
      this.scheduleAmbient(rootFreq, scaleIntervals, params);
    }
  }

  private scheduleMelody(
    rootFreq: number,
    scale: number[],
    beatDuration: number,
    totalBeats: number,
    params: MusicParams,
    _voiceCount: number
  ): void {
    if (!this.audioCtx || !this.masterGain) return;

    // Generate a melodic pattern based on emotion
    const valence = params.description.includes('忧') || params.description.includes('悲')
      ? -0.5 : params.description.includes('欢') || params.description.includes('喜')
        ? 0.7 : 0;

    // Create melody notes
    let currentBeat = 0;
    const melodyNotes: { freq: number; start: number; dur: number }[] = [];

    // Seed a pseudo-random but deterministic pattern
    let seed = Math.abs(rootFreq * 100) % 1000;
    const nextRandom = (): number => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return (seed % 1000) / 1000;
    };

    while (currentBeat < totalBeats) {
      const scaleIndex = Math.floor(nextRandom() * scale.length);
      const octaveShift = nextRandom() > 0.7 ? 12 : 0;
      const freq = rootFreq * Math.pow(2, (scale[scaleIndex] + octaveShift) / 12);

      // Note duration varies with valence
      const baseDur = valence > 0 ? 1 : 2;
      const noteDur = (baseDur + Math.floor(nextRandom() * 3)) * beatDuration;
      const gap = (0.5 + nextRandom() * 1.5) * beatDuration;

      melodyNotes.push({ freq, start: currentBeat * beatDuration, dur: noteDur });
      currentBeat += noteDur / beatDuration + gap / beatDuration;
    }

    // Play melody notes
    melodyNotes.forEach(({ freq, start, dur }) => {
      if (start >= this.duration) return;
      this.playNote(freq, this.startTime + start, dur, 'sine', 0.3);
    });
  }

  private scheduleBass(
    rootFreq: number,
    scale: number[],
    beatDuration: number,
    totalBeats: number,
    params: MusicParams
  ): void {
    if (!this.audioCtx) return;

    // Bass follows root note with scale degrees
    const bassFreq = rootFreq / 2; // One octave lower
    const beatsPerMeasure = parseInt(params.timeSignature.split('/')[0]) || 4;

    let currentBeat = 0;
    while (currentBeat < totalBeats) {
      const scaleStep = scale[currentBeat % scale.length] || 0;
      const freq = bassFreq * Math.pow(2, scaleStep / 12);
      const dur = beatsPerMeasure * beatDuration;

      this.playNote(freq, this.startTime + currentBeat * beatDuration, dur * 0.8, 'triangle', 0.15);
      currentBeat += beatsPerMeasure;
    }
  }

  private scheduleAmbient(
    rootFreq: number,
    scale: number[],
    _params: MusicParams
  ): void {
    const ctx = this.audioCtx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    // Create a pad/chord texture
    const chordTones = [0, 2, 4].map((i) => {
      const semitone = scale[i % scale.length] || 0;
      return rootFreq * Math.pow(2, semitone / 12);
    });

    chordTones.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.value = freq;

      // Slow LFO for movement
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.1 + (freq % 1) * 0.2;
      lfoGain.gain.value = freq * 0.005;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      // Gentle envelope
      gain.gain.setValueAtTime(0, this.startTime);
      gain.gain.linearRampToValueAtTime(0.06, this.startTime + 2);
      gain.gain.setValueAtTime(0.06, this.startTime + this.duration - 3);
      gain.gain.linearRampToValueAtTime(0, this.startTime + this.duration);

      osc.connect(gain);
      gain.connect(master);

      // Also send to reverb
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.3;
      gain.connect(reverbSend);

      osc.start(this.startTime);
      osc.stop(this.startTime + this.duration);
      lfo.start(this.startTime);
      lfo.stop(this.startTime + this.duration);

      this.scheduledNodes.push(osc, lfo);
    });
  }

  private playNote(
    freq: number,
    startTime: number,
    duration: number,
    waveType: OscillatorType,
    volume: number
  ): void {
    const ctx = this.audioCtx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = waveType;
    osc.frequency.value = freq;

    // ADSR envelope
    const attack = Math.min(0.1, duration * 0.1);
    const release = Math.min(0.3, duration * 0.3);

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + attack);
    gain.gain.setValueAtTime(volume * 0.7, startTime + duration - release);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);

    osc.connect(gain);
    gain.connect(master);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.1);

    this.scheduledNodes.push(osc);
  }

  private createReverb(ctx: AudioContext): ConvolverNode {
    const convolver = ctx.createConvolver();
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const impulse = ctx.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.5);
      }
    }

    convolver.buffer = impulse;
    return convolver;
  }

  destroy(): void {
    this.stop();
    this.stateCallback = null;
  }
}
