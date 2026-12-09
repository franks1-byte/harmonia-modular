import { describe, expect, it } from 'vitest';
import {
  computeStepDurationSec,
  formatMidiNote,
  generateEuclideanPattern,
  midiToFreq,
  quantizeDegreeToMidi,
} from '../src/sequencer/euclidean';
import { createInitialStudioState, studioReducer } from '../src/state/studioReducer';

describe('Euclidean Rhythm & Scale Engine', () => {
  it('generates classic E(5,16) Bossa-style distribution with exact pulse count', () => {
    const pattern = generateEuclideanPattern(16, 5, 0);
    expect(pattern).toHaveLength(16);
    expect(pattern.filter(Boolean)).toHaveLength(5);
    // Bjorklund E(5,16) spaces pulses evenly (gaps of 3 or 4)
    const activeIndices = pattern
      .map((v, i) => (v ? i : -1))
      .filter((i) => i >= 0);
    for (let i = 1; i < activeIndices.length; i++) {
      const gap = activeIndices[i] - activeIndices[i - 1];
      expect(gap === 3 || gap === 4).toBe(true);
    }
  });

  it('rotates Euclidean patterns circularly without changing pulse count', () => {
    const base = generateEuclideanPattern(13, 5, 0);
    const rotated = generateEuclideanPattern(13, 5, 3);
    expect(rotated.filter(Boolean)).toHaveLength(5);
    expect(rotated[3]).toBe(base[0]);
  });

  it('converts MIDI 69 to 440Hz and formats note labels', () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 6);
    expect(midiToFreq(57)).toBeCloseTo(220, 6);
    expect(formatMidiNote(60)).toBe('C4');
  });

  it('quantizes positive and negative scale degrees into Hirajoshi intervals', () => {
    const root = 48; // C3
    expect(quantizeDegreeToMidi(0, root, 'hirajoshi')).toBe(48);
    expect(quantizeDegreeToMidi(5, root, 'hirajoshi')).toBe(60); // 1 octave up
    expect(quantizeDegreeToMidi(-1, root, 'hirajoshi')).toBe(44); // 12 - 4 = 8 -> 36 + 8
  });

  it('computes swing step durations preserving two-step pair sum', () => {
    const even = computeStepDurationSec(120, 50, 0);
    const odd = computeStepDurationSec(120, 50, 1);
    expect(even).toBeGreaterThan(odd);
    expect(even + odd).toBeCloseTo(0.25, 6); // two 16ths at 120 BPM = 0.25s
  });
});

describe('Studio State Reducer & History', () => {
  it('supports undo and redo across patch and sequencer edits', () => {
    let state = createInitialStudioState();
    const initialBpm = state.present.bpm;

    state = studioReducer(state, { type: 'SET_BPM', bpm: 142 });
    expect(state.present.bpm).toBe(142);
    expect(state.past).toHaveLength(1);

    state = studioReducer(state, { type: 'UNDO' });
    expect(state.present.bpm).toBe(initialBpm);
    expect(state.future).toHaveLength(1);

    state = studioReducer(state, { type: 'REDO' });
    expect(state.present.bpm).toBe(142);
  });

  it('updates track Euclidean pattern when steps or pulses change', () => {
    let state = createInitialStudioState();
    state = studioReducer(state, {
      type: 'UPDATE_TRACK_EUCLIDEAN',
      trackId: 'trk-lead',
      stepsCount: 11,
      pulses: 4,
      rotation: 2,
    });
    const lead = state.present.tracks.find((t) => t.id === 'trk-lead')!;
    expect(lead.stepsCount).toBe(11);
    expect(lead.steps.slice(0, 11).filter((s) => s.active)).toHaveLength(4);
    expect(lead.steps.slice(11).some((s) => s.active)).toBe(false);
  });
});
