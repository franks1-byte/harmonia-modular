import { formatMidiNote, quantizeDegreeToMidi, type ScaleId } from '../sequencer/euclidean';
import type { StudioAction } from '../state/studioReducer';
import type { SequencerTrack } from '../state/studioTypes';

interface StepMatrixProps {
  tracks: SequencerTrack[];
  rootMidi: number;
  scaleId: ScaleId;
  activeSteps: Record<string, number>;
  isPlaying: boolean;
  dispatch: React.Dispatch<StudioAction>;
}

export function StepMatrix({
  tracks,
  rootMidi,
  scaleId,
  activeSteps,
  isPlaying,
  dispatch,
}: StepMatrixProps) {
  return (
    <section className="panel matrix-panel">
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">POLYMETRIC EUCLIDEAN SEQUENCER</span>
          <h2>Track Matrix &amp; Micro-Timing</h2>
        </div>
        <span className="hint-text">
          Click step to toggle · Shift+Click for accent · Drag pitch badge with +/-
        </span>
      </div>

      <div className="tracks-list">
        {tracks.map((track) => {
          const currentIdx = activeSteps[track.id] ?? -1;
          return (
            <div key={track.id} className="track-row" style={{ borderLeftColor: track.color }}>
              <div className="track-controls">
                <div className="track-title-row">
                  <span className="track-name" style={{ color: track.color }}>
                    {track.name}
                  </span>
                  <div className="ms-buttons">
                    <button
                      type="button"
                      className={`mini-btn ${track.muted ? 'warn' : ''}`}
                      onClick={() =>
                        dispatch({
                          type: 'UPDATE_TRACK_MIX',
                          trackId: track.id,
                          patch: { muted: !track.muted },
                        })
                      }
                    >
                      M
                    </button>
                    <button
                      type="button"
                      className={`mini-btn ${track.solo ? 'solo' : ''}`}
                      onClick={() =>
                        dispatch({
                          type: 'UPDATE_TRACK_MIX',
                          trackId: track.id,
                          patch: { solo: !track.solo },
                        })
                      }
                    >
                      S
                    </button>
                  </div>
                </div>

                <div className="euclid-sliders">
                  <label>
                    <span>Steps: {track.stepsCount}</span>
                    <input
                      type="range"
                      min={1}
                      max={16}
                      value={track.stepsCount}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_TRACK_EUCLIDEAN',
                          trackId: track.id,
                          stepsCount: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label>
                    <span>Pulses: {track.pulses}</span>
                    <input
                      type="range"
                      min={0}
                      max={track.stepsCount}
                      value={track.pulses}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_TRACK_EUCLIDEAN',
                          trackId: track.id,
                          pulses: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label>
                    <span>Rotate: {track.rotation}</span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, track.stepsCount - 1)}
                      value={track.rotation}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_TRACK_EUCLIDEAN',
                          trackId: track.id,
                          rotation: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label>
                    <span>Gain: {Math.round(track.gain * 100)}%</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(track.gain * 100)}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_TRACK_MIX',
                          trackId: track.id,
                          patch: { gain: Number(e.target.value) / 100 },
                        })
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="steps-grid">
                {track.steps.map((cell, idx) => {
                  const inRange = idx < track.stepsCount;
                  const isPlayhead = isPlaying && inRange && idx === currentIdx;
                  const midi = quantizeDegreeToMidi(
                    cell.degreeOffset,
                    rootMidi + track.octaveOffset * 12,
                    scaleId
                  );
                  const isMelodic = track.voiceMode === 'leadSynth' || track.voiceMode === 'fmBell';

                  return (
                    <div
                      key={idx}
                      className={`step-slot ${!inRange ? 'disabled' : ''} ${
                        isPlayhead ? 'playhead' : ''
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!inRange}
                        className={`step-pad ${cell.active ? 'active' : ''} ${
                          cell.accent ? 'accent' : ''
                        }`}
                        style={
                          cell.active
                            ? {
                                backgroundColor: track.color,
                                boxShadow: isPlayhead ? `0 0 14px ${track.color}` : undefined,
                              }
                            : undefined
                        }
                        onClick={(e) => {
                          if (e.shiftKey) {
                            dispatch({
                              type: 'TOGGLE_STEP_ACCENT',
                              trackId: track.id,
                              stepIndex: idx,
                            });
                          } else {
                            dispatch({
                              type: 'TOGGLE_STEP',
                              trackId: track.id,
                              stepIndex: idx,
                            });
                          }
                        }}
                        title={`Step ${idx + 1} (${cell.accent ? 'Accented' : 'Normal'})`}
                      >
                        <span className="step-num">{idx + 1}</span>
                        {cell.accent && <span className="accent-pip" />}
                      </button>

                      {inRange && isMelodic && (
                        <div className="degree-nudge">
                          <button
                            type="button"
                            onClick={() =>
                              dispatch({
                                type: 'SET_STEP_DEGREE',
                                trackId: track.id,
                                stepIndex: idx,
                                degreeOffset: cell.degreeOffset - 1,
                              })
                            }
                            aria-label="Lower note degree"
                          >
                            -
                          </button>
                          <span>{formatMidiNote(midi)}</span>
                          <button
                            type="button"
                            onClick={() =>
                              dispatch({
                                type: 'SET_STEP_DEGREE',
                                trackId: track.id,
                                stepIndex: idx,
                                degreeOffset: cell.degreeOffset + 1,
                              })
                            }
                            aria-label="Raise note degree"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
