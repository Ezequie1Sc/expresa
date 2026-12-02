import { describe, expect, it } from 'vitest';
import {
  BASE_FEATURES_PER_FRAME,
  FEATURES_PER_HAND,
  TOTAL_FEATURES_PER_FRAME,
  computeTemporalFrame,
  extractFrameBaseFeatures,
  extractSingleHandFeatures,
  normalizeSequence
} from './preprocessing';
import { HandLandmarkPoint } from '../models/ai.models';

function makeLandmarks(offset = 0): HandLandmarkPoint[] {
  return Array.from({ length: 21 }, (_, idx) => ({
    x: 0.1 + idx * 0.01 + offset,
    y: 0.2 + idx * 0.02 + offset,
    z: -0.05 + idx * 0.001
  }));
}

describe('AI Preprocessing Pipeline (504 features)', () => {
  it('extrae exactamente 126 características por mano y respeta [x, y, z, x_rel, y_rel, z_rel]', () => {
    const lm = makeLandmarks();
    const right = extractSingleHandFeatures(lm, 'Right');
    expect(right.length).toBe(FEATURES_PER_HAND);

    // Landmark 0 (muñeca) debe tener relativos en 0
    expect(right[3]).toBeCloseTo(0, 6);
    expect(right[4]).toBeCloseTo(0, 6);
    expect(right[5]).toBeCloseTo(0, 6);

    // Landmark 1: x_rel = lm[1].x - lm[0].x > 0
    expect(right[6 + 3]).toBeCloseTo(lm[1].x - lm[0].x, 6);
    expect(right[6 + 4]).toBeCloseTo(lm[1].y - lm[0].y, 6);
    expect(right[6 + 5]).toBeCloseTo(lm[1].z - lm[0].z, 6);
  });

  it('invierte EXCLUSIVAMENTE el signo de x_rel cuando handedness es Left', () => {
    const lm = makeLandmarks();
    const left = extractSingleHandFeatures(lm, 'Left');
    const right = extractSingleHandFeatures(lm, 'Right');

    for (let i = 1; i < 21; i++) {
      const o = i * 6;
      expect(left[o]).toBeCloseTo(right[o], 6); // x sin cambio
      expect(left[o + 1]).toBeCloseTo(right[o + 1], 6); // y sin cambio
      expect(left[o + 2]).toBeCloseTo(right[o + 2], 6); // z sin cambio
      expect(left[o + 3]).toBeCloseTo(-right[o + 3], 6); // x_rel invertido
      expect(left[o + 4]).toBeCloseTo(right[o + 4], 6); // y_rel sin cambio
      expect(left[o + 5]).toBeCloseTo(right[o + 5], 6); // z_rel sin cambio
    }
  });

  it('ordena [Left(126), Right(126)] y rellena con ceros la mano ausente', () => {
    const lmRight = makeLandmarks(0.05);
    const base = extractFrameBaseFeatures([
      { handedness: 'Right', landmarks: lmRight, score: 0.98 }
    ]);
    expect(base.length).toBe(BASE_FEATURES_PER_FRAME);
    for (let i = 0; i < FEATURES_PER_HAND; i++) {
      expect(base[i]).toBe(0);
    }
    expect(base[FEATURES_PER_HAND]).toBeCloseTo(lmRight[0].x, 6);
  });

  it('calcula delta = 252 ceros en el primer fotograma y current - previous en los siguientes', () => {
    const f1 = new Float32Array(BASE_FEATURES_PER_FRAME).fill(2);
    const f2 = new Float32Array(BASE_FEATURES_PER_FRAME).fill(5);

    const t1 = computeTemporalFrame(f1, null);
    expect(t1.length).toBe(TOTAL_FEATURES_PER_FRAME);
    expect(t1[0]).toBe(2);
    expect(t1[BASE_FEATURES_PER_FRAME]).toBe(0);

    const t2 = computeTemporalFrame(f2, f1);
    expect(t2[0]).toBe(5);
    expect(t2[BASE_FEATURES_PER_FRAME]).toBe(3);
  });

  it('normaliza posición a posición [45, 504] con (x - mean) / (std + 1e-7)', () => {
    const seq = Array.from({ length: 45 }, () => new Float32Array(504).fill(10));
    const mean = Array.from({ length: 45 }, () => Array(504).fill(4));
    const std = Array.from({ length: 45 }, () => Array(504).fill(2));

    const norm = normalizeSequence(seq, mean, std, 1e-7);
    expect(norm.length).toBe(45 * 504);
    expect(norm[0]).toBeCloseTo((10 - 4) / (2 + 1e-7), 5);
  });
});
