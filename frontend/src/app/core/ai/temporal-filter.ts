import { ModelMetadata, PredictionCandidate } from '../models/ai.models';
import { computeTemporalFrame } from './preprocessing';

export interface TemporalFilterOptions {
  readonly sequenceLength: number;
  readonly featuresPerFrame: number;
  readonly classes: readonly string[];
  readonly confidenceThreshold: number;
  readonly marginThreshold: number;
  readonly minimumHandFrames: number;
  readonly predictionInterval: number;
  readonly historySize: number;
  readonly minimumVotes: number;
  readonly cooldownMs?: number;
  readonly maxEmptyFramesBeforeClear?: number;
}

export interface BufferStepResult {
  readonly shouldInfer: boolean;
  readonly bufferLength: number;
  readonly handFramesInBuffer: number;
  readonly handsCleared: boolean;
}

export interface VoteEvaluationResult {
  readonly candidate: PredictionCandidate;
  readonly confirmedLabel: string | null;
  readonly confirmedConfidence: number;
  readonly voteCount: number;
  readonly blockedByCooldown: boolean;
}

export class TemporalPredictionFilter {
  private readonly sequenceLength: number;
  private readonly classes: readonly string[];
  private readonly confidenceThreshold: number;
  private readonly marginThreshold: number;
  private readonly minimumHandFrames: number;
  private readonly predictionInterval: number;
  private readonly historySize: number;
  private readonly minimumVotes: number;
  private readonly maxEmptyFramesBeforeClear: number;

  private frameBuffer: Float32Array[] = [];
  private handPresenceBuffer: boolean[] = [];
  private previousBase: Float32Array | null = null;
  private framesSinceLastInference = 0;
  private consecutiveEmptyFrames = 0;

  private predictionHistory: (string | null)[] = [];
  private lastConfirmedLabel: string | null = null;
  private sawPauseSinceLastConfirm = false;

  constructor(options: TemporalFilterOptions) {
    this.sequenceLength = options.sequenceLength;
    this.classes = options.classes;
    this.confidenceThreshold = options.confidenceThreshold;
    this.marginThreshold = options.marginThreshold;
    this.minimumHandFrames = options.minimumHandFrames;
    this.predictionInterval = options.predictionInterval;
    this.historySize = options.historySize;
    this.minimumVotes = options.minimumVotes;
    this.maxEmptyFramesBeforeClear = options.maxEmptyFramesBeforeClear ?? 8;
  }

  static fromMetadata(metadata: ModelMetadata, cooldownMs = 2000): TemporalPredictionFilter {
    return new TemporalPredictionFilter({
      sequenceLength: metadata.sequenceLength,
      featuresPerFrame: metadata.featuresPerFrame,
      classes: metadata.classes,
      confidenceThreshold: metadata.confidenceThreshold,
      marginThreshold: metadata.marginThreshold,
      minimumHandFrames: metadata.minimumHandFrames,
      predictionInterval: metadata.predictionInterval,
      historySize: metadata.historySize,
      minimumVotes: metadata.minimumVotes,
      cooldownMs
    });
  }

  pushFrame(baseFeatures252: Float32Array, hasHands: boolean): BufferStepResult {
    let handsCleared = false;

    if (!hasHands) {
      this.consecutiveEmptyFrames++;
      if (this.consecutiveEmptyFrames >= this.maxEmptyFramesBeforeClear) {
        if (this.predictionHistory.length > 0) {
          this.predictionHistory = [];
          handsCleared = true;
        }
        if (this.consecutiveEmptyFrames === this.maxEmptyFramesBeforeClear) {
          this.clearSequence();
        }
        this.sawPauseSinceLastConfirm = true;
      }
    } else {
      this.consecutiveEmptyFrames = 0;
    }

    const temporalFrame = computeTemporalFrame(baseFeatures252, this.previousBase);
    this.previousBase = baseFeatures252.slice();

    this.frameBuffer.push(temporalFrame);
    this.handPresenceBuffer.push(hasHands);

    if (this.frameBuffer.length > this.sequenceLength) {
      this.frameBuffer.shift();
      this.handPresenceBuffer.shift();
    }

    this.framesSinceLastInference++;
    const handFramesInBuffer = this.getHandFramesCount();
    const shouldInfer =
      hasHands &&
      this.frameBuffer.length === this.sequenceLength &&
      handFramesInBuffer >= this.minimumHandFrames &&
      this.framesSinceLastInference >= this.predictionInterval;

    if (shouldInfer) {
      this.framesSinceLastInference = 0;
    }

    return {
      shouldInfer,
      bufferLength: this.frameBuffer.length,
      handFramesInBuffer,
      handsCleared
    };
  }

  getSequenceSnapshot(): readonly Float32Array[] {
    return this.frameBuffer.slice();
  }

  getHandFramesCount(): number {
    let count = 0;
    for (const present of this.handPresenceBuffer) {
      if (present) count++;
    }
    return count;
  }

  evaluateProbabilities(
    probabilities: readonly number[] | Float32Array,
    _nowMs: number = Date.now()
  ): VoteEvaluationResult {
    const probs = Array.from(probabilities);
    if(probs.length!==this.classes.length || !probs.every(Number.isFinite)) {
      this.predictionHistory=[];
      throw new Error('Distribución de probabilidades inválida.');
    }
    let topIdx = 0;
    let topVal = -Infinity;
    let secondVal = -Infinity;

    for (let i = 0; i < probs.length; i++) {
      const val = probs[i];
      if (val > topVal) {
        secondVal = topVal;
        topVal = val;
        topIdx = i;
      } else if (val > secondVal) {
        secondVal = val;
      }
    }

    if (!Number.isFinite(secondVal)) {
      secondVal = 0;
    }

    const margin = topVal - secondVal;
    const label = this.classes[topIdx] ?? `Clase_${topIdx}`;
    const accepted = topVal > this.confidenceThreshold && margin > this.marginThreshold;

    const candidate: PredictionCandidate = {
      label,
      classIndex: topIdx,
      confidence: topVal,
      secondConfidence: secondVal,
      margin,
      probabilities: probs,
      accepted
    };

    this.predictionHistory.push(accepted ? label : null);
    if (this.predictionHistory.length > this.historySize) {
      this.predictionHistory.shift();
    }

    if (!accepted) {
      return {
        candidate,
        confirmedLabel: null,
        confirmedConfidence: 0,
        voteCount: 0,
        blockedByCooldown: false
      };
    }

    let votes = 0;
    for (const entry of this.predictionHistory) {
      if (entry === label) {
        votes++;
      }
    }

    if (votes < this.minimumVotes) {
      return {
        candidate,
        confirmedLabel: null,
        confirmedConfidence: 0,
        voteCount: votes,
        blockedByCooldown: false
      };
    }

    const isSameLabel = this.lastConfirmedLabel === label;
    const inCooldown = isSameLabel && !this.sawPauseSinceLastConfirm;

    if (inCooldown) {
      return {
        candidate,
        confirmedLabel: null,
        confirmedConfidence: 0,
        voteCount: votes,
        blockedByCooldown: true
      };
    }

    this.clearSequence();
    this.lastConfirmedLabel = label;
    this.sawPauseSinceLastConfirm = false;
    this.predictionHistory = [];

    return {
      candidate,
      confirmedLabel: label,
      confirmedConfidence: topVal,
      voteCount: votes,
      blockedByCooldown: false
    };
  }

  private clearSequence(): void {
    this.frameBuffer = [];
    this.handPresenceBuffer = [];
    this.previousBase = null;
    this.framesSinceLastInference = 0;
  }

  /** Permite repetir intencionalmente la misma seña. */
  allowImmediateRepeat(): void {
    this.clearSequence();
    this.sawPauseSinceLastConfirm = true;
    this.predictionHistory = [];
  }

  /** Limpia todo el estado temporal al reiniciar o detener la cámara. */
  reset(): void {
    this.frameBuffer = [];
    this.handPresenceBuffer = [];
    this.previousBase = null;
    this.framesSinceLastInference = 0;
    this.consecutiveEmptyFrames = 0;
    this.predictionHistory = [];
    this.lastConfirmedLabel = null;
    this.sawPauseSinceLastConfirm = false;
  }
}
