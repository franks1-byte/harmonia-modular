export type ScaleId =
  | 'dorian'
  | 'phrygianDominant'
  | 'lydian'
  | 'minorPentatonic'
  | 'hirajoshi'
  | 'harmonicMinor'
  | 'major';

export interface ScaleDefinition {
  id: ScaleId;
  name: string;
  intervals: readonly number[];
}

export const SCALES: Record<ScaleId, ScaleDefinition> = {
  dorian: { id: 'dorian', name: 'Dorian', intervals: [0, 2, 3, 5, 7, 9, 10] },
  phrygianDominant: {
    id: 'phrygianDominant',
    name: 'Phrygian Dominant',
    intervals: [0, 1, 4, 5, 7, 8, 10],
  },
  lydian: { id: 'lydian', name: 'Lydian', intervals: [0, 2, 4, 6, 7, 9, 11] },
  minorPentatonic: {
    id: 'minorPentatonic',
    name: 'Minor Pentatonic',
    intervals: [0, 3, 5, 7, 10],
  },
  hirajoshi: { id: 'hirajoshi', name: 'Hirajoshi', intervals: [0, 2, 3, 7, 8] },
  harmonicMinor: {
    id: 'harmonicMinor',
    name: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
  },
  major: { id: 'major', name: 'Ionian (Major)', intervals: [0, 2, 4, 5, 7, 9, 11] },
};

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export function formatMidiNote(midi: number): string {
  const clamped = Math.max(0, Math.min(127, Math.round(midi)));
  const octave = Math.floor(clamped / 12) - 1;
  return `${NOTE_NAMES[clamped % 12]}${octave}`;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Generates a Euclidean rhythm using Bjorklund's algorithm and applies rotation.
 * Distributes `pulses` active triggers as evenly as possible across `steps`.
 */
export function generateEuclideanPattern(
  steps: number,
  pulses: number,
  rotation = 0
): boolean[] {
  const safeSteps = Math.max(1, Math.min(32, Math.floor(steps)));
  const safePulses = Math.max(0, Math.min(safeSteps, Math.floor(pulses)));

  if (safePulses === 0) {
    return Array.from({ length: safeSteps }, () => false);
  }
  if (safePulses === safeSteps) {
    return Array.from({ length: safeSteps }, () => true);
  }

  let groups: boolean[][] = [];
  for (let i = 0; i < safeSteps; i++) {
    groups.push([i < safePulses]);
  }

  let left = safePulses;
  let right = safeSteps - safePulses;

  while (right > 1) {
    const minCount = Math.min(left, right);
    const nextGroups: boolean[][] = [];
    for (let i = 0; i < minCount; i++) {
      const tail = groups.pop()!;
      nextGroups.push([...groups[i], ...tail]);
    }
    const remaining = groups.slice(minCount);
    groups = [...nextGroups, ...remaining];
    left = minCount;
    right = remaining.length;
    if (left === 0 || right === 0) break;
  }

  const pattern = groups.flat();
  const normalizedRot = ((Math.floor(rotation) % safeSteps) + safeSteps) % safeSteps;
  if (normalizedRot === 0) return pattern;

  return pattern.map((_, idx) => pattern[(idx - normalizedRot + safeSteps) % safeSteps]);
}

/**
 * Maps a signed scale-degree offset into a quantized MIDI note number.
 */
export function quantizeDegreeToMidi(
  degreeOffset: number,
  rootMidi: number,
  scaleId: ScaleId
): number {
  const scale = SCALES[scaleId].intervals;
  const len = scale.length;
  const octaveShift = Math.floor(degreeOffset / len);
  const index = ((degreeOffset % len) + len) % len;
  return Math.max(24, Math.min(108, rootMidi + octaveShift * 12 + scale[index]));
}

/**
 * Computes the duration in seconds of a 16th-note step with swing applied on odd steps.
 */
export function computeStepDurationSec(
  bpm: number,
  swingPercent: number,
  stepIndex: number
): number {
  const clampedBpm = Math.max(40, Math.min(240, bpm));
  const clampedSwing = Math.max(0, Math.min(75, swingPercent));
  const baseSixteenth = 60 / clampedBpm / 4;
  const swingFactor = (clampedSwing / 100) * 0.5;
  const isOdd = stepIndex % 2 === 1;
  return isOdd ? baseSixteenth * (1 - swingFactor) : baseSixteenth * (1 + swingFactor);
}
