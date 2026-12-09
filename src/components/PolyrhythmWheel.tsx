import type { SequencerTrack } from '../state/studioTypes';

interface PolyrhythmWheelProps {
  tracks: SequencerTrack[];
  activeSteps: Record<string, number>;
  isPlaying: boolean;
}

export function PolyrhythmWheel({
  tracks,
  activeSteps,
  isPlaying,
}: PolyrhythmWheelProps) {
  const cx = 130;
  const cy = 130;
  const baseRadius = 104;
  const ringStep = 20;

  return (
    <section className="panel wheel-panel">
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">GEOMETRIC POLYRHYTHM</span>
          <h2>Euclidean Phase Rings</h2>
        </div>
      </div>
      <div className="wheel-wrap">
        <svg viewBox="0 0 260 260" className="wheel-svg" aria-label="Euclidean Polyrhythm Rings">
          <circle cx={cx} cy={cy} r={18} fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="10"
            fontWeight="700"
          >
            {isPlaying ? 'LIVE' : 'IDLE'}
          </text>

          {tracks.map((track, ringIdx) => {
            const radius = baseRadius - ringIdx * ringStep;
            const total = Math.max(1, track.stepsCount);
            const currentIdx = activeSteps[track.id] ?? -1;

            const activePoints: string[] = [];
            const nodePositions = Array.from({ length: total }, (_, idx) => {
              const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
              const x = cx + Math.cos(angle) * radius;
              const y = cy + Math.sin(angle) * radius;
              if (track.steps[idx]?.active) {
                activePoints.push(`${x.toFixed(1)},${y.toFixed(1)}`);
              }
              return { x, y, active: Boolean(track.steps[idx]?.active), isCurrent: idx === currentIdx };
            });

            return (
              <g key={track.id} opacity={track.muted ? 0.32 : 1}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="none"
                  stroke="rgba(148,163,184,0.18)"
                  strokeWidth="1"
                />
                {activePoints.length >= 2 && (
                  <polygon
                    points={activePoints.join(' ')}
                    fill={track.color}
                    fillOpacity="0.09"
                    stroke={track.color}
                    strokeOpacity="0.7"
                    strokeWidth="1.4"
                  />
                )}
                {nodePositions.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.isCurrent && isPlaying ? 5.5 : pt.active ? 4 : 2.3}
                    fill={pt.active ? track.color : '#1e293b'}
                    stroke={pt.isCurrent && isPlaying ? '#ffffff' : track.color}
                    strokeWidth={pt.isCurrent && isPlaying ? 2 : pt.active ? 1 : 0.6}
                  />
                ))}
              </g>
            );
          })}
        </svg>
        <div className="wheel-legend">
          {tracks.map((t) => (
            <div key={t.id} className="legend-item">
              <span className="dot" style={{ backgroundColor: t.color }} />
              <span>{t.name}</span>
              <span className="mono">
                E({t.pulses},{t.stepsCount})
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
