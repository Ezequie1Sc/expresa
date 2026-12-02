import { DetectedHand, HandednessLabel, HandLandmarkPoint } from '../models/ai.models';

export const LANDMARKS_PER_HAND = 21;
export const FEATURES_PER_LANDMARK = 6;
export const FEATURES_PER_HAND = LANDMARKS_PER_HAND * FEATURES_PER_LANDMARK; // 126
export const BASE_FEATURES_PER_FRAME = FEATURES_PER_HAND * 2; // 252
export const TOTAL_FEATURES_PER_FRAME = BASE_FEATURES_PER_FRAME * 2; // 504
export const DEFAULT_SEQUENCE_LENGTH = 45;
export const DEFAULT_EPSILON = 1e-7;

/**
 * Extrae exactamente 126 características de una mano (21 landmarks × 6):
 * [x, y, z, x_rel, y_rel, z_rel]
 * Referencia relativa: landmark 0 (muñeca).
 * Si MediaPipe identifica la mano como 'Left', invierte EXCLUSIVAMENTE el signo de x_rel.
 */
export function extractSingleHandFeatures(
  landmarks: readonly HandLandmarkPoint[],
  handedness: HandednessLabel
): Float32Array {
  const out = new Float32Array(FEATURES_PER_HAND);
  if (landmarks.length !== LANDMARKS_PER_HAND) {
    return out;
  }

  const wrist = landmarks[0];
  const invertXRel = handedness === 'Left';

  for (let i = 0; i < LANDMARKS_PER_HAND; i++) {
    const lm = landmarks[i];
    const baseOffset = i * FEATURES_PER_LANDMARK;
    const rawXRel = lm.x - wrist.x;
    const xRel = invertXRel ? -rawXRel : rawXRel;
    const yRel = lm.y - wrist.y;
    const zRel = lm.z - wrist.z;

    out[baseOffset] = lm.x;
    out[baseOffset + 1] = lm.y;
    out[baseOffset + 2] = lm.z;
    out[baseOffset + 3] = xRel;
    out[baseOffset + 4] = yRel;
    out[baseOffset + 5] = zRel;
  }

  return out;
}

/**
 * Organiza el vector base de 252 características por lateralidad:
 * [126 características Left, 126 características Right].
 * Si falta una mano, sus 126 posiciones permanecen en cero.
 */
export function extractFrameBaseFeatures(hands: readonly DetectedHand[]): Float32Array {
  const base = new Float32Array(BASE_FEATURES_PER_FRAME);
  let leftAssigned = false;
  let rightAssigned = false;

  for (const hand of hands) {
    if (hand.handedness === 'Left' && !leftAssigned) {
      base.set(extractSingleHandFeatures(hand.landmarks, 'Left'), 0);
      leftAssigned = true;
    } else if (hand.handedness === 'Right' && !rightAssigned) {
      base.set(extractSingleHandFeatures(hand.landmarks, 'Right'), FEATURES_PER_HAND);
      rightAssigned = true;
    }
  }

  return base;
}

/**
 * Calcula delta = currentFeatures - previousFeatures (252 ceros en el primer fotograma)
 * y concatena [currentFeatures, delta] → 504 características.
 */
export function computeTemporalFrame(
  currentBase: Float32Array,
  previousBase: Float32Array | null
): Float32Array {
  if (currentBase.length !== BASE_FEATURES_PER_FRAME) {
    throw new Error(
      `Se esperaban ${BASE_FEATURES_PER_FRAME} características base, se recibieron ${currentBase.length}.`
    );
  }
  if (previousBase !== null && previousBase.length !== BASE_FEATURES_PER_FRAME) {
    throw new Error(
      `Se esperaban ${BASE_FEATURES_PER_FRAME} características previas, se recibieron ${previousBase.length}.`
    );
  }

  const frame = new Float32Array(TOTAL_FEATURES_PER_FRAME);
  frame.set(currentBase, 0);

  if (previousBase !== null) {
    for (let i = 0; i < BASE_FEATURES_PER_FRAME; i++) {
      frame[BASE_FEATURES_PER_FRAME + i] = currentBase[i] - previousBase[i];
    }
  }

  return frame;
}

/**
 * Normaliza una secuencia [sequenceLength, featuresPerFrame] posición a posición usando
 * mean[t][f] y std[t][f] de normalization.json:
 *   normalized[t][f] = (sequence[t][f] - mean[t][f]) / (std[t][f] + epsilon)
 * Devuelve un Float32Array plano listo para crear un tensor [1, sequenceLength, featuresPerFrame].
 */
export function normalizeSequence(
  sequence: readonly Float32Array[],
  mean: readonly (readonly number[])[],
  std: readonly (readonly number[])[],
  epsilon: number = DEFAULT_EPSILON
): Float32Array {
  const sequenceLength = mean.length;
  const featuresPerFrame = mean[0]?.length ?? TOTAL_FEATURES_PER_FRAME;

  if (sequence.length !== sequenceLength) {
    throw new Error(
      `Longitud de secuencia inválida: se esperaban ${sequenceLength} fotogramas, se recibieron ${sequence.length}.`
    );
  }

  const normalized = new Float32Array(sequenceLength * featuresPerFrame);

  for (let t = 0; t < sequenceLength; t++) {
    const frame = sequence[t];
    const meanRow = mean[t];
    const stdRow = std[t];
    if (frame.length !== featuresPerFrame) {
      throw new Error(
        `Características inválidas en t=${t}: se esperaban ${featuresPerFrame}, se recibieron ${frame.length}.`
      );
    }
    const rowOffset = t * featuresPerFrame;
    for (let f = 0; f < featuresPerFrame; f++) {
      normalized[rowOffset + f] = (frame[f] - meanRow[f]) / (stdRow[f] + epsilon);
    }
  }

  return normalized;
}
