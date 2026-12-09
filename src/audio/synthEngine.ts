import {
  computeStepDurationSec,
  midiToFreq,
  quantizeDegreeToMidi,
} from '../sequencer/euclidean';
import type { SequencerTrack, StudioDocument, SynthPatch } from '../state/studioTypes';

export class ModularSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private dryBus: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedbackGain: GainNode | null = null;
  private delayWetGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private timerId: number | null = null;
  private nextStepTime = 0;
  private globalStepCount = 0;
  private doc: StudioDocument;
  private onStepTick?: (stepIndices: Record<string, number>) => void;

  constructor(initialDoc: StudioDocument, onStepTick?: (stepIndices: Record<string, number>) => void) {
    this.doc = initialDoc;
    this.onStepTick = onStepTick;
  }

  public updateDocument(doc: StudioDocument): void {
    this.doc = doc;
    this.syncMasterParams();
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public async ensureAudioReady(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.setupGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  private setupGraph(ctx: AudioContext): void {
    this.dryBus = ctx.createGain();
    this.masterGain = ctx.createGain();
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -10;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.18;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.82;

    // Delay loop
    this.delayNode = ctx.createDelay(2.0);
    this.delayFeedbackGain = ctx.createGain();
    this.delayWetGain = ctx.createGain();
    this.delayNode.connect(this.delayFeedbackGain);
    this.delayFeedbackGain.connect(this.delayNode);
    this.delayNode.connect(this.delayWetGain);

    // Algorithmic stereo reverb impulse response
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this.createImpulseResponse(ctx, 2.2, 2.6);
    this.reverbWetGain = ctx.createGain();
    this.reverbNode.connect(this.reverbWetGain);

    // Noise buffer for percussion
    this.noiseBuffer = this.createNoiseBuffer(ctx, 1.0);

    // Routing
    this.dryBus.connect(this.compressor);
    this.dryBus.connect(this.delayNode);
    this.dryBus.connect(this.reverbNode);
    this.delayWetGain.connect(this.compressor);
    this.reverbWetGain.connect(this.compressor);

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.syncMasterParams();
  }

  private createImpulseResponse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return buffer;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private syncMasterParams(): void {
    if (!this.ctx || !this.masterGain || !this.delayNode || !this.delayFeedbackGain || !this.delayWetGain || !this.reverbWetGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const { patch, masterGain } = this.doc;
    this.masterGain.gain.setTargetAtTime(masterGain, now, 0.02);
    this.delayNode.delayTime.setTargetAtTime(patch.delayTime, now, 0.03);
    this.delayFeedbackGain.gain.setTargetAtTime(Math.min(0.85, patch.delayFeedback), now, 0.03);
    this.delayWetGain.gain.setTargetAtTime(patch.delayMix * 0.7, now, 0.03);
    this.reverbWetGain.gain.setTargetAtTime(patch.reverbMix * 0.75, now, 0.03);
  }

  public async start(): Promise<void> {
    const ctx = await this.ensureAudioReady();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.globalStepCount = 0;
    this.nextStepTime = ctx.currentTime + 0.05;
    this.timerId = window.setInterval(() => this.schedulerTick(), 25);
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public async triggerManualNote(midiNote: number, velocity = 0.85): Promise<void> {
    const ctx = await this.ensureAudioReady();
    this.triggerLeadSynth(ctx, ctx.currentTime + 0.005, midiToFreq(midiNote), velocity, 0.35, this.doc.patch);
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.isPlaying) return;
    const lookaheadSec = 0.12;
    while (this.nextStepTime < this.ctx.currentTime + lookaheadSec) {
      this.scheduleStep(this.globalStepCount, this.nextStepTime);
      const stepDur = computeStepDurationSec(this.doc.bpm, this.doc.swing, this.globalStepCount);
      this.nextStepTime += stepDur;
      this.globalStepCount += 1;
    }
  }

  private scheduleStep(stepTick: number, when: number): void {
    const hasSolo = this.doc.tracks.some((t) => t.solo);
    const activePositions: Record<string, number> = {};

    for (const track of this.doc.tracks) {
      const localIndex = stepTick % Math.max(1, track.stepsCount);
      activePositions[track.id] = localIndex;

      if (track.muted || (hasSolo && !track.solo)) continue;
      const cell = track.steps[localIndex];
      if (!cell || !cell.active) continue;
      if (cell.probability < 100 && Math.random() * 100 > cell.probability) continue;

      this.triggerTrackCell(track, cell.degreeOffset, cell.accent, when);
    }

    if (this.onStepTick && this.ctx) {
      const delayMs = Math.max(0, (when - this.ctx.currentTime) * 1000);
      window.setTimeout(() => {
        if (this.isPlaying) {
          this.onStepTick?.(activePositions);
        }
      }, delayMs);
    }
  }

  private triggerTrackCell(
    track: SequencerTrack,
    degreeOffset: number,
    accent: boolean,
    when: number
  ): void {
    if (!this.ctx) return;
    const velocity = track.gain * (accent ? 1.18 : 0.85);
    const rootWithOctave = this.doc.rootMidi + track.octaveOffset * 12;
    const midi = quantizeDegreeToMidi(degreeOffset, rootWithOctave, this.doc.scaleId);
    const freq = midiToFreq(midi);

    switch (track.voiceMode) {
      case 'leadSynth':
        this.triggerLeadSynth(this.ctx, when, freq, velocity, 0.22, this.doc.patch);
        break;
      case 'fmBell':
        this.triggerFmBell(this.ctx, when, freq, velocity);
        break;
      case 'subKick':
        this.triggerSubKick(this.ctx, when, velocity, accent);
        break;
      case 'noiseHat':
        this.triggerNoiseHat(this.ctx, when, velocity, accent);
        break;
    }
  }

  private triggerLeadSynth(
    ctx: AudioContext,
    when: number,
    freq: number,
    velocity: number,
    gateSec: number,
    patch: SynthPatch
  ): void {
    if (!this.dryBus) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const gSub = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const vca = ctx.createGain();

    osc1.type = patch.osc1Wave;
    osc2.type = patch.osc2Wave;
    subOsc.type = 'sine';

    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq, when);
    osc2.detune.setValueAtTime(patch.osc2DetuneCents, when);
    subOsc.frequency.setValueAtTime(freq * 0.5, when);

    g1.gain.setValueAtTime(1 - patch.oscMix, when);
    g2.gain.setValueAtTime(patch.oscMix, when);
    gSub.gain.setValueAtTime(patch.subLevel * 0.6, when);

    filter.type = patch.filterType;
    filter.Q.setValueAtTime(patch.filterResonance, when);
    const baseCutoff = Math.max(80, Math.min(16000, patch.filterCutoff));
    const peakCutoff = Math.max(100, Math.min(18000, baseCutoff + patch.filterEnvAmount * velocity));
    filter.frequency.setValueAtTime(baseCutoff, when);
    filter.frequency.linearRampToValueAtTime(peakCutoff, when + patch.attack);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(80, baseCutoff + patch.filterEnvAmount * patch.sustain * 0.4),
      when + patch.attack + patch.decay
    );

    // Per-note LFO modulation
    let lfo: OscillatorNode | null = null;
    if (patch.lfoDepth > 0.01) {
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(patch.lfoRate, when);
      if (patch.lfoTarget === 'filterCutoff') {
        lfoGain.gain.setValueAtTime(patch.lfoDepth * 1400, when);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
      } else if (patch.lfoTarget === 'pitch') {
        lfoGain.gain.setValueAtTime(patch.lfoDepth * 45, when);
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.detune);
        lfoGain.connect(osc2.detune);
      } else {
        lfoGain.gain.setValueAtTime(patch.lfoDepth * 0.2, when);
        lfo.connect(lfoGain);
        lfoGain.connect(vca.gain);
      }
      lfo.start(when);
    }

    const peakAmp = 0.28 * velocity;
    const sustainAmp = Math.max(0.001, peakAmp * patch.sustain);
    const noteOff = when + Math.max(gateSec, patch.attack + 0.04);
    const stopAt = noteOff + patch.release + 0.05;

    vca.gain.setValueAtTime(0.0001, when);
    vca.gain.linearRampToValueAtTime(peakAmp, when + patch.attack);
    vca.gain.exponentialRampToValueAtTime(sustainAmp, when + patch.attack + patch.decay);
    vca.gain.setValueAtTime(sustainAmp, noteOff);
    vca.gain.exponentialRampToValueAtTime(0.0001, noteOff + patch.release);

    osc1.connect(g1);
    osc2.connect(g2);
    subOsc.connect(gSub);
    g1.connect(filter);
    g2.connect(filter);
    gSub.connect(filter);
    filter.connect(vca);
    vca.connect(this.dryBus);

    osc1.start(when);
    osc2.start(when);
    subOsc.start(when);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    subOsc.stop(stopAt);
    lfo?.stop(stopAt);
  }

  private triggerFmBell(ctx: AudioContext, when: number, freq: number, velocity: number): void {
    if (!this.dryBus) return;
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    const vca = ctx.createGain();

    carrier.type = 'sine';
    modulator.type = 'triangle';
    carrier.frequency.setValueAtTime(freq, when);
    modulator.frequency.setValueAtTime(freq * 2.41, when);

    modGain.gain.setValueAtTime(freq * 1.8 * velocity, when);
    modGain.gain.exponentialRampToValueAtTime(1.0, when + 0.32);

    vca.gain.setValueAtTime(0.0001, when);
    vca.gain.linearRampToValueAtTime(0.24 * velocity, when + 0.006);
    vca.gain.exponentialRampToValueAtTime(0.0001, when + 0.52);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(vca);
    vca.connect(this.dryBus);

    carrier.start(when);
    modulator.start(when);
    carrier.stop(when + 0.56);
    modulator.stop(when + 0.56);
  }

  private triggerSubKick(ctx: AudioContext, when: number, velocity: number, accent: boolean): void {
    if (!this.dryBus) return;
    const osc = ctx.createOscillator();
    const vca = ctx.createGain();
    osc.type = 'sine';
    const startFreq = accent ? 165 : 135;
    osc.frequency.setValueAtTime(startFreq, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.14);

    vca.gain.setValueAtTime(0.001, when);
    vca.gain.linearRampToValueAtTime(0.55 * velocity, when + 0.004);
    vca.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);

    osc.connect(vca);
    vca.connect(this.dryBus);
    osc.start(when);
    osc.stop(when + 0.3);
  }

  private triggerNoiseHat(ctx: AudioContext, when: number, velocity: number, accent: boolean): void {
    if (!this.dryBus || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(accent ? 6800 : 8200, when);

    const vca = ctx.createGain();
    const dur = accent ? 0.12 : 0.055;
    vca.gain.setValueAtTime(0.001, when);
    vca.gain.linearRampToValueAtTime(0.22 * velocity, when + 0.002);
    vca.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    src.connect(filter);
    filter.connect(vca);
    vca.connect(this.dryBus);
    src.start(when);
    src.stop(when + dur + 0.02);
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
