# Harmonia Modular

A browser-based **WebAudio Modular Synthesizer, Polymetric Euclidean Sequencer, and Live Oscilloscope/FFT Studio** built with React 19, TypeScript, and Vite.

## Key Features
- **Polymetric Euclidean Sequencer (Bjorklund Algorithm)**: 4 independent tracks (`Lead Arp`, `FM Glass`, `Sub Pulse`, `Clock Hat`) with independent step lengths (1–16), pulse density, pattern rotation, mute/solo, accent toggles, and per-step scale-degree nudging.
- **Scale Quantizer**: Dorian, Phrygian Dominant, Lydian, Minor Pentatonic, Hirajoshi, Harmonic Minor, and Ionian scales.
- **Real-Time WebAudio Synthesis Engine**:
  - Lookahead sample-accurate step scheduler (`AudioContext.currentTime`) with swing support.
  - Dual-oscillator subtractive synth with detune, sub-oscillator, ADSR envelope, resonant multimode filter (`lowpass` / `bandpass` / `highpass`), and LFO modulation matrix.
  - FM Bell voice, Pitch-swept Sub Kick, and High-pass Noise Hi-Hat.
  - Master stereo feedback delay, algorithmic impulse-response convolution reverb, and dynamics compressor.
- **Live Telemetry & Visualizations**:
  - Rising-edge triggered Canvas **Oscilloscope & FFT Spectrum Analyzer** (`dual`, `scope`, `spectrum`).
  - Concentric SVG **Euclidean Phase Rings** showing live playhead alignment across polymetric tracks.
- **Workflow Features**: Curated presets, 30-step Undo/Redo (`Ctrl+Z`), JSON patch import/export, and QWERTY keyboard audition (`A`–`K`).

## Local Development & Verification

```bash
npm install
npm run test
npm run build
npm run dev
```

## Deployment
Configured for Vercel SPA hosting via `vercel.json` (`npm run build` -> `dist`).
