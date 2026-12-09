import { NOTE_NAMES, SCALES, type ScaleId } from '../sequencer/euclidean';
import { PRESETS } from '../state/presets';
import type { StudioAction } from '../state/studioReducer';
import type { StudioDocument } from '../state/studioTypes';

interface HeaderBarProps {
  doc: StudioDocument;
  isPlaying: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onTogglePlay: () => void;
  onOpenPatchModal: () => void;
  dispatch: React.Dispatch<StudioAction>;
}

export function HeaderBar({
  doc,
  isPlaying,
  canUndo,
  canRedo,
  onTogglePlay,
  onOpenPatchModal,
  dispatch,
}: HeaderBarProps) {
  return (
    <header className="topbar panel">
      <div className="brand">
        <div className="brand-badge">HM</div>
        <div>
          <h1>Harmonia Modular</h1>
          <p>WebAudio Euclidean Polyrhythm &amp; Subtractive Synth Studio</p>
        </div>
      </div>

      <div className="transport-cluster">
        <button
          type="button"
          className={`transport-btn ${isPlaying ? 'playing' : ''}`}
          onClick={onTogglePlay}
        >
          {isPlaying ? '■ STOP' : '▶ PLAY'}
        </button>

        <label className="compact-field">
          <span>BPM</span>
          <input
            type="number"
            min={40}
            max={240}
            value={doc.bpm}
            onChange={(e) => dispatch({ type: 'SET_BPM', bpm: Number(e.target.value) })}
          />
        </label>

        <label className="compact-field">
          <span>Swing {doc.swing}%</span>
          <input
            type="range"
            min={0}
            max={75}
            value={doc.swing}
            onChange={(e) => dispatch({ type: 'SET_SWING', swing: Number(e.target.value) })}
          />
        </label>

        <label className="compact-field">
          <span>Root</span>
          <select
            value={doc.rootMidi}
            onChange={(e) => dispatch({ type: 'SET_ROOT_MIDI', rootMidi: Number(e.target.value) })}
          >
            {[36, 40, 43, 45, 48, 50, 52, 53, 55, 57].map((m) => (
              <option key={m} value={m}>
                {NOTE_NAMES[m % 12]}
                {Math.floor(m / 12) - 1}
              </option>
            ))}
          </select>
        </label>

        <label className="compact-field">
          <span>Scale</span>
          <select
            value={doc.scaleId}
            onChange={(e) => dispatch({ type: 'SET_SCALE', scaleId: e.target.value as ScaleId })}
          >
            {Object.values(SCALES).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="compact-field">
          <span>Preset</span>
          <select
            value={doc.activePresetId}
            onChange={(e) => dispatch({ type: 'LOAD_PRESET', presetId: e.target.value })}
          >
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="utility-cluster">
        <button
          type="button"
          className="ghost-btn"
          disabled={!canUndo}
          onClick={() => dispatch({ type: 'UNDO' })}
        >
          Undo
        </button>
        <button
          type="button"
          className="ghost-btn"
          disabled={!canRedo}
          onClick={() => dispatch({ type: 'REDO' })}
        >
          Redo
        </button>
        <button type="button" className="ghost-btn" onClick={onOpenPatchModal}>
          Patch JSON
        </button>
      </div>
    </header>
  );
}
