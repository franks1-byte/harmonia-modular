import { useEffect, useRef, useState } from 'react';

interface OscilloscopeCanvasProps {
  getAnalyser: () => AnalyserNode | null;
  isPlaying: boolean;
}

type VizMode = 'scope' | 'spectrum' | 'dual';

export function OscilloscopeCanvas({ getAnalyser, isPlaying }: OscilloscopeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<VizMode>('dual');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(300, Math.floor(rect.width * dpr));
      const targetH = Math.max(140, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Background grid
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      for (let gx = 1; gx < 8; gx++) {
        const x = (w / 8) * gx;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let gy = 1; gy < 4; gy++) {
        const y = (h / 4) * gy;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const analyser = getAnalyser();

      if (analyser && (mode === 'spectrum' || mode === 'dual')) {
        const freqBins = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(freqBins);
        const barCount = 48;
        const barWidth = w / barCount;
        for (let i = 0; i < barCount; i++) {
          const binIndex = Math.floor(Math.pow(i / barCount, 1.55) * (freqBins.length * 0.45));
          const mag = freqBins[binIndex] / 255;
          const barH = mag * h * 0.85;
          const hue = 195 + (i / barCount) * 85;
          ctx.fillStyle = `hsla(${hue}, 90%, 60%, 0.35)`;
          ctx.fillRect(i * barWidth + 1, h - barH, Math.max(2, barWidth - 2), barH);
        }
      }

      if (mode === 'scope' || mode === 'dual') {
        ctx.beginPath();
        ctx.lineWidth = 2.2 * dpr;
        ctx.strokeStyle = isPlaying ? '#38bdf8' : '#64748b';

        if (analyser) {
          const timeData = new Uint8Array(analyser.fftSize);
          analyser.getByteTimeDomainData(timeData);

          // Find rising zero-crossing for trigger stability
          let triggerIdx = 0;
          for (let i = 1; i < timeData.length / 2; i++) {
            if (timeData[i - 1] < 128 && timeData[i] >= 128) {
              triggerIdx = i;
              break;
            }
          }

          const samplesToDraw = Math.min(512, timeData.length - triggerIdx);
          for (let i = 0; i < samplesToDraw; i++) {
            const x = (i / (samplesToDraw - 1)) * w;
            const norm = (timeData[triggerIdx + i] - 128) / 128;
            const y = h / 2 + norm * (h * 0.4);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
        }
        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [getAnalyser, isPlaying, mode]);

  return (
    <section className="panel scope-panel">
      <div className="panel-header">
        <div>
          <span className="panel-eyebrow">DSP TELEMETRY</span>
          <h2>Oscilloscope &amp; FFT Spectrum</h2>
        </div>
        <div className="pill-group" role="group" aria-label="Visualizer mode">
          {(['dual', 'scope', 'spectrum'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`pill-btn ${mode === m ? 'active' : ''}`}
              onClick={() => setMode(m)}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <canvas ref={canvasRef} className="scope-canvas" />
    </section>
  );
}
