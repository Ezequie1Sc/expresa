import { describe, expect, it } from 'vitest';
import { TemporalPredictionFilter } from './temporal-filter';
import { BASE_FEATURES_PER_FRAME } from './preprocessing';

const CLASSES = ['A', 'B', 'C', 'Hola', 'L', 'LL', 'Tu', 'Z'] as const;

function makeFilter(): TemporalPredictionFilter {
  return new TemporalPredictionFilter({
    sequenceLength: 45,
    featuresPerFrame: 504,
    classes: CLASSES,
    confidenceThreshold: 0.7,
    marginThreshold: 0.15,
    minimumHandFrames: 20,
    predictionInterval: 5,
    historySize: 5,
    minimumVotes: 3,
    cooldownMs: 2000
  });
}

describe('TemporalPredictionFilter', () => {
  it('no dispara inferencia hasta completar 45 fotogramas y al menos 20 con manos', () => {
    const filter = makeFilter();
    const zeros = new Float32Array(BASE_FEATURES_PER_FRAME);

    for (let i = 0; i < 44; i++) {
      const step = filter.pushFrame(zeros, true);
      expect(step.shouldInfer).toBe(false);
    }

    const readyStep = filter.pushFrame(zeros, true);
    expect(readyStep.bufferLength).toBe(45);
    expect(readyStep.handFramesInBuffer).toBe(45);
    expect(readyStep.shouldInfer).toBe(true);
  });

  it('rechaza predicciones por debajo del umbral de confianza (0.70) o margen (0.15)', () => {
    const filter = makeFilter();
    const lowConf = filter.evaluateProbabilities([0.65, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05], 1000);
    expect(lowConf.candidate.accepted).toBe(false);

    const lowMargin = filter.evaluateProbabilities([0.72, 0.60, 0, 0, 0, 0, 0, 0], 1000);
    expect(lowMargin.candidate.accepted).toBe(false);
  });

  it('confirma una seña tras 3 votos válidos y bloquea repeticiones hasta una acción intencional', () => {
    const filter = makeFilter();
    const holaProbs = [0.01, 0.01, 0.01, 0.91, 0.01, 0.01, 0.02, 0.02];

    expect(filter.evaluateProbabilities(holaProbs, 1000).confirmedLabel).toBeNull();
    expect(filter.evaluateProbabilities(holaProbs, 1100).confirmedLabel).toBeNull();
    const third = filter.evaluateProbabilities(holaProbs, 1200);
    expect(third.confirmedLabel).toBe('Hola');

    // Dentro del cooldown (500ms después): bloqueado
    filter.evaluateProbabilities(holaProbs, 1300);
    filter.evaluateProbabilities(holaProbs, 1400);
    const blocked = filter.evaluateProbabilities(holaProbs, 1500);
    expect(blocked.confirmedLabel).toBeNull();
    expect(blocked.blockedByCooldown).toBe(true);

    // Mantener la misma seña incluso después de 10 segundos no debe repetirla.
    expect(filter.evaluateProbabilities(holaProbs, 12000).confirmedLabel).toBeNull();
    expect(filter.getSequenceSnapshot().length).toBe(0);

    // Tras permitir repetición explícita
    filter.allowImmediateRepeat();
    filter.evaluateProbabilities(holaProbs, 1600);
    filter.evaluateProbabilities(holaProbs, 1700);
    const repeated = filter.evaluateProbabilities(holaProbs, 1800);
    expect(repeated.confirmedLabel).toBe('Hola');
  });

  it('limpia historial y búfer con reset()', () => {
    const filter = makeFilter();
    const zeros = new Float32Array(BASE_FEATURES_PER_FRAME);
    for (let i = 0; i < 45; i++) {
      filter.pushFrame(zeros, true);
    }
    filter.reset();
    expect(filter.getSequenceSnapshot().length).toBe(0);
    expect(filter.getHandFramesCount()).toBe(0);
  });
  it('descarta votos obsoletos y controla la cadencia',()=>{
    const filter=makeFilter(), frame=new Float32Array(252);
    for(let i=0;i<45;i++) filter.pushFrame(frame,true);
    for(let i=0;i<4;i++) expect(filter.pushFrame(frame,true).shouldInfer).toBe(false);
    expect(filter.pushFrame(frame,true).shouldInfer).toBe(true);
    const hola=[0,0,0,1,0,0,0,0];
    filter.evaluateProbabilities(hola);filter.evaluateProbabilities(hola);
    for(let i=0;i<8;i++) filter.pushFrame(frame,false);
    expect(filter.evaluateProbabilities(hola).confirmedLabel).toBeNull();
    expect(()=>filter.evaluateProbabilities([NaN])).toThrow();
  });
});
