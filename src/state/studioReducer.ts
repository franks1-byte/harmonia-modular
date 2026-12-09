import { generateEuclideanPattern, type ScaleId } from '../sequencer/euclidean';
import { cloneStudioDocument, PRESETS } from './presets';
import type {
  SequencerTrack,
  StudioDocument,
  StudioHistoryState,
  SynthPatch,
} from './studioTypes';

const MAX_HISTORY = 30;

export type StudioAction =
  | { type: 'SET_BPM'; bpm: number }
  | { type: 'SET_SWING'; swing: number }
  | { type: 'SET_MASTER_GAIN'; masterGain: number }
  | { type: 'SET_SCALE'; scaleId: ScaleId }
  | { type: 'SET_ROOT_MIDI'; rootMidi: number }
  | { type: 'UPDATE_PATCH'; patch: Partial<SynthPatch> }
  | { type: 'LOAD_PRESET'; presetId: string }
  | { type: 'IMPORT_DOCUMENT'; document: StudioDocument }
  | { type: 'TOGGLE_STEP'; trackId: string; stepIndex: number }
  | { type: 'TOGGLE_STEP_ACCENT'; trackId: string; stepIndex: number }
  | { type: 'SET_STEP_DEGREE'; trackId: string; stepIndex: number; degreeOffset: number }
  | { type: 'SET_STEP_PROBABILITY'; trackId: string; stepIndex: number; probability: number }
  | {
      type: 'UPDATE_TRACK_EUCLIDEAN';
      trackId: string;
      stepsCount?: number;
      pulses?: number;
      rotation?: number;
    }
  | { type: 'UPDATE_TRACK_MIX'; trackId: string; patch: Partial<Pick<SequencerTrack, 'gain' | 'muted' | 'solo' | 'octaveOffset' | 'voiceMode'>> }
  | { type: 'UNDO' }
  | { type: 'REDO' };

export function createInitialStudioState(): StudioHistoryState {
  return {
    present: cloneStudioDocument(PRESETS[0].document),
    past: [],
    future: [],
  };
}

function pushPresent(
  state: StudioHistoryState,
  nextPresent: StudioDocument
): StudioHistoryState {
  const past = [...state.past, state.present].slice(-MAX_HISTORY);
  return {
    present: nextPresent,
    past,
    future: [],
  };
}

export function studioReducer(
  state: StudioHistoryState,
  action: StudioAction
): StudioHistoryState {
  if (action.type === 'UNDO') {
    if (state.past.length === 0) return state;
    const previous = state.past[state.past.length - 1];
    return {
      present: previous,
      past: state.past.slice(0, -1),
      future: [state.present, ...state.future].slice(0, MAX_HISTORY),
    };
  }

  if (action.type === 'REDO') {
    if (state.future.length === 0) return state;
    const next = state.future[0];
    return {
      present: next,
      past: [...state.past, state.present].slice(-MAX_HISTORY),
      future: state.future.slice(1),
    };
  }

  const cur = state.present;

  switch (action.type) {
    case 'SET_BPM':
      return pushPresent(state, {
        ...cur,
        bpm: Math.max(40, Math.min(240, Math.round(action.bpm))),
      });
    case 'SET_SWING':
      return pushPresent(state, {
        ...cur,
        swing: Math.max(0, Math.min(75, Math.round(action.swing))),
      });
    case 'SET_MASTER_GAIN':
      return pushPresent(state, {
        ...cur,
        masterGain: Math.max(0, Math.min(1, action.masterGain)),
      });
    case 'SET_SCALE':
      return pushPresent(state, { ...cur, scaleId: action.scaleId });
    case 'SET_ROOT_MIDI':
      return pushPresent(state, {
        ...cur,
        rootMidi: Math.max(24, Math.min(72, action.rootMidi)),
      });
    case 'UPDATE_PATCH':
      return pushPresent(state, {
        ...cur,
        patch: { ...cur.patch, ...action.patch },
      });
    case 'LOAD_PRESET': {
      const found = PRESETS.find((p) => p.id === action.presetId);
      if (!found) return state;
      return pushPresent(state, cloneStudioDocument(found.document));
    }
    case 'IMPORT_DOCUMENT':
      return pushPresent(state, cloneStudioDocument(action.document));
    case 'TOGGLE_STEP':
      return pushPresent(state, {
        ...cur,
        tracks: cur.tracks.map((trk) =>
          trk.id !== action.trackId
            ? trk
            : {
                ...trk,
                steps: trk.steps.map((s, idx) =>
                  idx === action.stepIndex ? { ...s, active: !s.active } : s
                ),
              }
        ),
      });
    case 'TOGGLE_STEP_ACCENT':
      return pushPresent(state, {
        ...cur,
        tracks: cur.tracks.map((trk) =>
          trk.id !== action.trackId
            ? trk
            : {
                ...trk,
                steps: trk.steps.map((s, idx) =>
                  idx === action.stepIndex ? { ...s, accent: !s.accent } : s
                ),
              }
        ),
      });
    case 'SET_STEP_DEGREE':
      return pushPresent(state, {
        ...cur,
        tracks: cur.tracks.map((trk) =>
          trk.id !== action.trackId
            ? trk
            : {
                ...trk,
                steps: trk.steps.map((s, idx) =>
                  idx === action.stepIndex
                    ? { ...s, degreeOffset: Math.max(-14, Math.min(14, action.degreeOffset)) }
                    : s
                ),
              }
        ),
      });
    case 'SET_STEP_PROBABILITY':
      return pushPresent(state, {
        ...cur,
        tracks: cur.tracks.map((trk) =>
          trk.id !== action.trackId
            ? trk
            : {
                ...trk,
                steps: trk.steps.map((s, idx) =>
                  idx === action.stepIndex
                    ? { ...s, probability: Math.max(0, Math.min(100, action.probability)) }
                    : s
                ),
              }
        ),
      });
    case 'UPDATE_TRACK_EUCLIDEAN':
      return pushPresent(state, {
        ...cur,
        tracks: cur.tracks.map((trk) => {
          if (trk.id !== action.trackId) return trk;
          const stepsCount = Math.max(1, Math.min(16, action.stepsCount ?? trk.stepsCount));
          const pulses = Math.max(0, Math.min(stepsCount, action.pulses ?? trk.pulses));
          const rotation = ((action.rotation ?? trk.rotation) % stepsCount + stepsCount) % stepsCount;
          const pattern = generateEuclideanPattern(stepsCount, pulses, rotation);
          return {
            ...trk,
            stepsCount,
            pulses,
            rotation,
            steps: trk.steps.map((s, idx) => ({
              ...s,
              active: idx < stepsCount ? pattern[idx] : false,
            })),
          };
        }),
      });
    case 'UPDATE_TRACK_MIX':
      return pushPresent(state, {
        ...cur,
        tracks: cur.tracks.map((trk) =>
          trk.id === action.trackId ? { ...trk, ...action.patch } : trk
        ),
      });
    default:
      return state;
  }
}
