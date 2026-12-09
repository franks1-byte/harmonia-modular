import type { StudioAction } from '../state/studioReducer';
import type { FilterType, LfoTarget, OscWaveform, SynthPatch } from '../state/studioTypes';

interface SynthRackProps {
  patch: SynthPatch;
  dispatch: React.Dispatch<StudioAction>;
  onAuditionNote: (midi: number) => void;
  rootMidi: number;
}

const WAVES: OscWaveform[] = ['sawtooth', 'square', 'triangle', 'sine'];
const FILTERS: FilterType[] = ['lowpass', 'bandpass', 'highpass'];
const LFO_TARGETS: { id: LfoTarget; label: string }[] = [
  { id: 'filterCutoff', label: 'Filter Cutoff' },
  { id: 'pitch', label: 'Osc Pitch' },
  { id: 'amp', label: 'Amplitude' },
];

export function SynthRack({ patch, dispatch, onAuditionNote, rootMidi }: SynthRackProps) {
  const update = (partial: Partial<SynthPatch>) =>
    dispatch({ type: 'UPDATE_PATCH', patch: partial });

  // Compute SVG points for ADSR preview
  const aX = 10 + Math.min(55, patch.attack * 140);
  const dX = aX + Math.min(65, patch.decay * 75);
  const sY = 72 - patch.sustain * 56;
  const rX = Math.min(210, dX + 26 + patch.release * 32);
  const adsrPath = `M 10 72 L ${aX.toFixed(1)} 14 L ${dX.toFixed(1)} ${sY.toFixed(
    1
  )} L ${(dX + 28).toFixed(1)} ${sY.toFixed(1)} L ${rX.toFixed(1)} 72`;

  return (
    <section className="rack-grid">
      {/* Oscillator Bank */}
      <div className="panel module-card">
        <div className="module-title">
          <span className="panel-eyebrow">MODULE 01</span>
          <h3>Dual Oscillator Bank</h3>
        </div>
        <div className="control-stack">
          <div className="select-row">
            <label>
              Osc 1 Wave
              <select
                value={patch.osc1Wave}
                onChange={(e) => update({ osc1Wave: e.target.value as OscWaveform })}
              >
                {WAVES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Osc 2 Wave
              <select
                value={patch.osc2Wave}
                onChange={(e) => update({ osc2Wave: e.target.value as OscWaveform })}
              >
                {WAVES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="slider-row">
            <span>Osc Mix: {Math.round(patch.oscMix * 100)}% Osc2</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(patch.oscMix * 100)}
              onChange={(e) => update({ oscMix: Number(e.target.value) / 100 })}
            />
          </label>
          <label className="slider-row">
            <span>Osc 2 Detune: {patch.osc2DetuneCents} cents</span>
            <input
              type="range"
              min={-50}
              max={50}
              value={patch.osc2DetuneCents}
              onChange={(e) => update({ osc2DetuneCents: Number(e.target.value) })}
            />
          </label>
          <label className="slider-row">
            <span>Sub Oscillator: {Math.round(patch.subLevel * 100)}%</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(patch.subLevel * 100)}
              onChange={(e) => update({ subLevel: Number(e.target.value) / 100 })}
            />
          </label>
        </div>
      </div>

      {/* ADSR Envelope */}
      <div className="panel module-card">
        <div className="module-title">
          <span className="panel-eyebrow">MODULE 02</span>
          <h3>ADSR Envelope Generator</h3>
        </div>
        <svg viewBox="0 0 220 82" className="adsr-svg" aria-label="ADSR envelope curve">
          <path d={adsrPath} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinejoin="round" />
          <path d={`${adsrPath} L 10 72 Z`} fill="rgba(56, 189, 248, 0.14)" />
        </svg>
        <div className="control-stack">
          <label className="slider-row">
            <span>Attack: {(patch.attack * 1000).toFixed(0)} ms</span>
            <input
              type="range"
              min={2}
              max={400}
              value={Math.round(patch.attack * 1000)}
              onChange={(e) => update({ attack: Number(e.target.value) / 1000 })}
            />
          </label>
          <label className="slider-row">
            <span>Decay: {(patch.decay * 1000).toFixed(0)} ms</span>
            <input
              type="range"
              min={30}
              max={900}
              value={Math.round(patch.decay * 1000)}
              onChange={(e) => update({ decay: Number(e.target.value) / 1000 })}
            />
          </label>
          <label className="slider-row">
            <span>Sustain: {Math.round(patch.sustain * 100)}%</span>
            <input
              type="range"
              min={5}
              max={100}
              value={Math.round(patch.sustain * 100)}
              onChange={(e) => update({ sustain: Number(e.target.value) / 100 })}
            />
          </label>
          <label className="slider-row">
            <span>Release: {(patch.release * 1000).toFixed(0)} ms</span>
            <input
              type="range"
              min={30}
              max={1400}
              value={Math.round(patch.release * 1000)}
              onChange={(e) => update({ release: Number(e.target.value) / 1000 })}
            />
          </label>
        </div>
      </div>

      {/* Filter & LFO */}
      <div className="panel module-card">
        <div className="module-title">
          <span className="panel-eyebrow">MODULE 03</span>
          <h3>Resonant Filter &amp; LFO</h3>
        </div>
        <div className="control-stack">
          <div className="select-row">
            <label>
              Filter Type
              <select
                value={patch.filterType}
                onChange={(e) => update({ filterType: e.target.value as FilterType })}
              >
                {FILTERS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label>
              LFO Target
              <select
                value={patch.lfoTarget}
                onChange={(e) => update({ lfoTarget: e.target.value as LfoTarget })}
              >
                {LFO_TARGETS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="slider-row">
            <span>Cutoff: {Math.round(patch.filterCutoff)} Hz</span>
            <input
              type="range"
              min={120}
              max={8500}
              value={Math.round(patch.filterCutoff)}
              onChange={(e) => update({ filterCutoff: Number(e.target.value) })}
            />
          </label>
          <label className="slider-row">
            <span>Resonance (Q): {patch.filterResonance.toFixed(1)}</span>
            <input
              type="range"
              min={1}
              max={180}
              value={Math.round(patch.filterResonance * 10)}
              onChange={(e) => update({ filterResonance: Number(e.target.value) / 10 })}
            />
          </label>
          <label className="slider-row">
            <span>LFO Rate: {patch.lfoRate.toFixed(2)} Hz</span>
            <input
              type="range"
              min={10}
              max={1200}
              value={Math.round(patch.lfoRate * 100)}
              onChange={(e) => update({ lfoRate: Number(e.target.value) / 100 })}
            />
          </label>
          <label className="slider-row">
            <span>LFO Depth: {Math.round(patch.lfoDepth * 100)}%</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(patch.lfoDepth * 100)}
              onChange={(e) => update({ lfoDepth: Number(e.target.value) / 100 })}
            />
          </label>
        </div>
      </div>

      {/* Space FX & Mini Audition Keys */}
      <div className="panel module-card">
        <div className="module-title">
          <span className="panel-eyebrow">MODULE 04</span>
          <h3>Space FX &amp; Audition</h3>
        </div>
        <div className="control-stack">
          <label className="slider-row">
            <span>Delay Time: {(patch.delayTime * 1000).toFixed(0)} ms</span>
            <input
              type="range"
              min={60}
              max={800}
              value={Math.round(patch.delayTime * 1000)}
              onChange={(e) => update({ delayTime: Number(e.target.value) / 1000 })}
            />
          </label>
          <label className="slider-row">
            <span>Delay Feedback: {Math.round(patch.delayFeedback * 100)}%</span>
            <input
              type="range"
              min={0}
              max={82}
              value={Math.round(patch.delayFeedback * 100)}
              onChange={(e) => update({ delayFeedback: Number(e.target.value) / 100 })}
            />
          </label>
          <label className="slider-row">
            <span>Delay Mix: {Math.round(patch.delayMix * 100)}%</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(patch.delayMix * 100)}
              onChange={(e) => update({ delayMix: Number(e.target.value) / 100 })}
            />
          </label>
          <label className="slider-row">
            <span>Convolution Reverb: {Math.round(patch.reverbMix * 100)}%</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(patch.reverbMix * 100)}
              onChange={(e) => update({ reverbMix: Number(e.target.value) / 100 })}
            />
          </label>

          <div className="audition-bar">
            <span className="panel-eyebrow">AUDITION KEYS</span>
            <div className="key-row">
              {[0, 2, 3, 5, 7, 10, 12].map((semitone) => (
                <button
                  key={semitone}
                  type="button"
                  className="audition-key"
                  onMouseDown={() => onAuditionNote(rootMidi + 12 + semitone)}
                >
                  +{semitone}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
