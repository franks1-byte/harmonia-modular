import type { ScaleId } from '../sequencer/euclidean';

export type OscWaveform = 'sawtooth' | 'square' | 'triangle' | 'sine';
export type FilterType = 'lowpass' | 'bandpass' | 'highpass';
export type LfoTarget = 'filterCutoff' | 'pitch' | 'amp';
export type TrackVoiceMode = 'leadSynth' | 'fmBell' | 'subKick' | 'noiseHat';

export interface StepCell {
  active: boolean;
  accent: boolean;
  degreeOffset: number;
  probability: number; // 0..100
}

export interface SequencerTrack {
  id: string;
  name: string;
  color: string;
  voiceMode: TrackVoiceMode;
  stepsCount: number; // 1..16 polymetric length
  pulses: number;
  rotation: number;
  octaveOffset: number;
  gain: number; // 0..1
  muted: boolean;
  solo: boolean;
  steps: StepCell[];
}

export interface SynthPatch {
  osc1Wave: OscWaveform;
  osc2Wave: OscWaveform;
  osc2DetuneCents: number;
  oscMix: number; // 0 (osc1) .. 1 (osc2)
  subLevel: number; // 0..1
  attack: number; // seconds
  decay: number;
  sustain: number; // 0..1
  release: number;
  filterType: FilterType;
  filterCutoff: number; // Hz
  filterResonance: number; // Q
  filterEnvAmount: number; // Hz
  lfoRate: number; // Hz
  lfoDepth: number; // 0..1
  lfoTarget: LfoTarget;
  delayTime: number; // seconds
  delayFeedback: number; // 0..0.85
  delayMix: number; // 0..1
  reverbMix: number; // 0..1
}

export interface StudioDocument {
  bpm: number;
  swing: number; // 0..75
  masterGain: number; // 0..1
  rootMidi: number;
  scaleId: ScaleId;
  activePresetId: string;
  patch: SynthPatch;
  tracks: SequencerTrack[];
}

export interface StudioHistoryState {
  present: StudioDocument;
  past: StudioDocument[];
  future: StudioDocument[];
}
