import { generateEuclideanPattern } from '../sequencer/euclidean';
import type { StepCell, StudioDocument, TrackVoiceMode } from './studioTypes';

export interface StudioPreset {
  id: string;
  name: string;
  subtitle: string;
  document: StudioDocument;
}

function buildTrackSteps(
  stepsCount: number,
  pulses: number,
  rotation: number,
  degrees: number[]
): StepCell[] {
  const pattern = generateEuclideanPattern(stepsCount, pulses, rotation);
  return Array.from({ length: 16 }, (_, i) => ({
    active: i < stepsCount ? pattern[i] : false,
    accent: i % 4 === 0,
    degreeOffset: degrees[i % degrees.length] ?? 0,
    probability: 100,
  }));
}

function makeTrack(
  id: string,
  name: string,
  color: string,
  voiceMode: TrackVoiceMode,
  stepsCount: number,
  pulses: number,
  rotation: number,
  octaveOffset: number,
  gain: number,
  degrees: number[]
): StudioDocument['tracks'][number] {
  return {
    id,
    name,
    color,
    voiceMode,
    stepsCount,
    pulses,
    rotation,
    octaveOffset,
    gain,
    muted: false,
    solo: false,
    steps: buildTrackSteps(stepsCount, pulses, rotation, degrees),
  };
}

export const PRESETS: StudioPreset[] = [
  {
    id: 'cyberpunk-polyrhythm',
    name: 'Cyberpunk Polyrhythm',
    subtitle: '5/16 vs 7/16 vs 13/16 Dorian Euclidean',
    document: {
      bpm: 124,
      swing: 18,
      masterGain: 0.78,
      rootMidi: 48, // C3
      scaleId: 'dorian',
      activePresetId: 'cyberpunk-polyrhythm',
      patch: {
        osc1Wave: 'sawtooth',
        osc2Wave: 'square',
        osc2DetuneCents: 11,
        oscMix: 0.42,
        subLevel: 0.35,
        attack: 0.012,
        decay: 0.24,
        sustain: 0.32,
        release: 0.38,
        filterType: 'lowpass',
        filterCutoff: 1450,
        filterResonance: 4.8,
        filterEnvAmount: 2400,
        lfoRate: 1.8,
        lfoDepth: 0.28,
        lfoTarget: 'filterCutoff',
        delayTime: 0.28,
        delayFeedback: 0.42,
        delayMix: 0.28,
        reverbMix: 0.32,
      },
      tracks: [
        makeTrack('trk-lead', 'Lead Arp', '#38bdf8', 'leadSynth', 13, 5, 1, 1, 0.72, [
          0, 2, 4, 5, 7, 4, 3, 2,
        ]),
        makeTrack('trk-bell', 'FM Glass', '#a855f7', 'fmBell', 11, 4, 2, 2, 0.65, [
          4, 6, 7, 9, 7, 5,
        ]),
        makeTrack('trk-kick', 'Sub Pulse', '#f97316', 'subKick', 16, 4, 0, -1, 0.9, [
          0, 0, 0, 0,
        ]),
        makeTrack('trk-hat', 'Clock Hat', '#22c55e', 'noiseHat', 15, 9, 0, 0, 0.52, [
          0,
        ]),
      ],
    },
  },
  {
    id: 'tokyo-hirajoshi',
    name: 'Tokyo Midnight',
    subtitle: 'Hirajoshi FM chimes over swung 7/12 pulse',
    document: {
      bpm: 108,
      swing: 26,
      masterGain: 0.76,
      rootMidi: 50, // D3
      scaleId: 'hirajoshi',
      activePresetId: 'tokyo-hirajoshi',
      patch: {
        osc1Wave: 'triangle',
        osc2Wave: 'sine',
        osc2DetuneCents: 7,
        oscMix: 0.5,
        subLevel: 0.25,
        attack: 0.02,
        decay: 0.36,
        sustain: 0.4,
        release: 0.62,
        filterType: 'lowpass',
        filterCutoff: 2100,
        filterResonance: 2.2,
        filterEnvAmount: 1600,
        lfoRate: 0.65,
        lfoDepth: 0.22,
        lfoTarget: 'filterCutoff',
        delayTime: 0.36,
        delayFeedback: 0.54,
        delayMix: 0.38,
        reverbMix: 0.48,
      },
      tracks: [
        makeTrack('trk-lead', 'Warm Bass', '#38bdf8', 'leadSynth', 12, 5, 0, 0, 0.78, [
          0, 1, 3, 4, 2,
        ]),
        makeTrack('trk-bell', 'Koto FM', '#a855f7', 'fmBell', 16, 7, 3, 2, 0.74, [
          0, 2, 4, 5, 3, 1, 4,
        ]),
        makeTrack('trk-kick', 'Deep Kick', '#f97316', 'subKick', 16, 3, 0, -1, 0.88, [0]),
        makeTrack('trk-hat', 'Shaker Hat', '#22c55e', 'noiseHat', 12, 7, 1, 0, 0.48, [0]),
      ],
    },
  },
  {
    id: 'acid-euclidean',
    name: 'Acid Euclidean',
    subtitle: 'Resonant Phrygian Dominant 303 bassline',
    document: {
      bpm: 136,
      swing: 8,
      masterGain: 0.8,
      rootMidi: 45, // A2
      scaleId: 'phrygianDominant',
      activePresetId: 'acid-euclidean',
      patch: {
        osc1Wave: 'sawtooth',
        osc2Wave: 'sawtooth',
        osc2DetuneCents: 18,
        oscMix: 0.35,
        subLevel: 0.45,
        attack: 0.005,
        decay: 0.19,
        sustain: 0.16,
        release: 0.18,
        filterType: 'lowpass',
        filterCutoff: 780,
        filterResonance: 10.5,
        filterEnvAmount: 3400,
        lfoRate: 3.2,
        lfoDepth: 0.35,
        lfoTarget: 'filterCutoff',
        delayTime: 0.22,
        delayFeedback: 0.36,
        delayMix: 0.25,
        reverbMix: 0.2,
      },
      tracks: [
        makeTrack('trk-lead', '303 Acid', '#38bdf8', 'leadSynth', 16, 11, 2, 0, 0.82, [
          0, 0, 1, 3, 0, 4, 2, 1, 0, 5, 3,
        ]),
        makeTrack('trk-bell', 'Metal Ping', '#a855f7', 'fmBell', 10, 3, 1, 2, 0.56, [
          2, 4, 6,
        ]),
        makeTrack('trk-kick', '4x4 Kick', '#f97316', 'subKick', 16, 4, 0, -1, 0.92, [0]),
        makeTrack('trk-hat', 'Offbeat Hat', '#22c55e', 'noiseHat', 16, 8, 1, 0, 0.58, [0]),
      ],
    },
  },
  {
    id: 'ambient-lydian',
    name: 'Orbital Lydian',
    subtitle: 'Slow evolving polyrhythmic chimes & wash',
    document: {
      bpm: 88,
      swing: 12,
      masterGain: 0.74,
      rootMidi: 53, // F3
      scaleId: 'lydian',
      activePresetId: 'ambient-lydian',
      patch: {
        osc1Wave: 'triangle',
        osc2Wave: 'sawtooth',
        osc2DetuneCents: 14,
        oscMix: 0.38,
        subLevel: 0.2,
        attack: 0.09,
        decay: 0.55,
        sustain: 0.58,
        release: 1.1,
        filterType: 'lowpass',
        filterCutoff: 1680,
        filterResonance: 1.8,
        filterEnvAmount: 950,
        lfoRate: 0.35,
        lfoDepth: 0.4,
        lfoTarget: 'pitch',
        delayTime: 0.45,
        delayFeedback: 0.58,
        delayMix: 0.42,
        reverbMix: 0.62,
      },
      tracks: [
        makeTrack('trk-lead', 'Pad Voice', '#38bdf8', 'leadSynth', 14, 5, 0, 0, 0.68, [
          0, 2, 3, 4, 6,
        ]),
        makeTrack('trk-bell', 'Crystal Bell', '#a855f7', 'fmBell', 9, 4, 2, 2, 0.64, [
          3, 5, 6, 8,
        ]),
        makeTrack('trk-kick', 'Heartbeat', '#f97316', 'subKick', 16, 2, 0, -1, 0.76, [0]),
        makeTrack('trk-hat', 'Air Tick', '#22c55e', 'noiseHat', 13, 5, 3, 0, 0.38, [0]),
      ],
    },
  },
];

export function cloneStudioDocument(doc: StudioDocument): StudioDocument {
  return JSON.parse(JSON.stringify(doc)) as StudioDocument;
}
