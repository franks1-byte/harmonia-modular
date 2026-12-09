import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ModularSynthEngine } from './audio/synthEngine';
import { HeaderBar } from './components/HeaderBar';
import { OscilloscopeCanvas } from './components/OscilloscopeCanvas';
import { PolyrhythmWheel } from './components/PolyrhythmWheel';
import { StepMatrix } from './components/StepMatrix';
import { SynthRack } from './components/SynthRack';
import { quantizeDegreeToMidi } from './sequencer/euclidean';
import { createInitialStudioState, studioReducer } from './state/studioReducer';
import type { StudioDocument } from './state/studioTypes';

const KEYBOARD_DEGREES: Record<string, number> = {
  a: 0,
  s: 1,
  d: 2,
  f: 3,
  g: 4,
  h: 5,
  j: 6,
  k: 7,
};

export function App() {
  const [history, dispatch] = useReducer(studioReducer, undefined, createInitialStudioState);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSteps, setActiveSteps] = useState<Record<string, number>>({});
  const [patchModalOpen, setPatchModalOpen] = useState(false);
  const [patchText, setPatchText] = useState('');
  const [patchError, setPatchError] = useState<string | null>(null);

  const engineRef = useRef<ModularSynthEngine | null>(null);

  if (!engineRef.current) {
    engineRef.current = new ModularSynthEngine(history.present, (steps) => {
      setActiveSteps(steps);
    });
  }

  useEffect(() => {
    engineRef.current?.updateDocument(history.present);
  }, [history.present]);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
    };
  }, []);

  const handleTogglePlay = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
      setActiveSteps({});
    } else {
      await engine.start();
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const handleAuditionNote = useCallback((midi: number) => {
    void engineRef.current?.triggerManualNote(midi);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? 'REDO' : 'UNDO' });
        return;
      }
      const deg = KEYBOARD_DEGREES[e.key.toLowerCase()];
      if (deg !== undefined && !e.repeat) {
        const midi = quantizeDegreeToMidi(deg, history.present.rootMidi + 12, history.present.scaleId);
        void engineRef.current?.triggerManualNote(midi);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, history.present.rootMidi, history.present.scaleId]);

  const openPatchModal = () => {
    setPatchText(JSON.stringify(history.present, null, 2));
    setPatchError(null);
    setPatchModalOpen(true);
  };

  const applyImportedPatch = () => {
    try {
      const parsed = JSON.parse(patchText) as StudioDocument;
      if (!parsed.patch || !Array.isArray(parsed.tracks) || typeof parsed.bpm !== 'number') {
        throw new Error('Invalid Harmonia patch schema');
      }
      dispatch({ type: 'IMPORT_DOCUMENT', document: parsed });
      setPatchModalOpen(false);
    } catch (err) {
      setPatchError(err instanceof Error ? err.message : 'Failed to parse JSON');
    }
  };

  return (
    <div className="app-shell">
      <HeaderBar
        doc={history.present}
        isPlaying={isPlaying}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onTogglePlay={() => void handleTogglePlay()}
        onOpenPatchModal={openPatchModal}
        dispatch={dispatch}
      />

      <main className="studio-main">
        <div className="viz-row">
          <OscilloscopeCanvas
            getAnalyser={() => engineRef.current?.getAnalyser() ?? null}
            isPlaying={isPlaying}
          />
          <PolyrhythmWheel
            tracks={history.present.tracks}
            activeSteps={activeSteps}
            isPlaying={isPlaying}
          />
        </div>

        <StepMatrix
          tracks={history.present.tracks}
          rootMidi={history.present.rootMidi}
          scaleId={history.present.scaleId}
          activeSteps={activeSteps}
          isPlaying={isPlaying}
          dispatch={dispatch}
        />

        <SynthRack
          patch={history.present.patch}
          dispatch={dispatch}
          onAuditionNote={handleAuditionNote}
          rootMidi={history.present.rootMidi}
        />
      </main>

      <footer className="studio-footer">
        <span>Space: Play/Stop · Keys A-K: Scale-quantized synth audition · Ctrl+Z: Undo</span>
        <span>Master Output: {Math.round(history.present.masterGain * 100)}%</span>
      </footer>

      {patchModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card panel">
            <div className="panel-header">
              <h2>Export / Import Studio Patch JSON</h2>
              <button type="button" className="ghost-btn" onClick={() => setPatchModalOpen(false)}>
                Close
              </button>
            </div>
            <textarea
              className="patch-textarea"
              value={patchText}
              onChange={(e) => setPatchText(e.target.value)}
              spellCheck={false}
            />
            {patchError && <p className="error-text">{patchError}</p>}
            <div className="modal-actions">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => void navigator.clipboard?.writeText(patchText)}
              >
                Copy JSON
              </button>
              <button type="button" className="transport-btn" onClick={applyImportedPatch}>
                Load Patch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
