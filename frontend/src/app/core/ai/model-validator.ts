import type * as tf from '@tensorflow/tfjs';
import {
  ModelValidationReport,
  TfBackendName,
  ValidationData,
  ValidationSampleResult
} from '../models/ai.models';

export const NUMERICAL_EQUIVALENCE_THRESHOLD = 0.0001;

function argmax(values: readonly number[] | Float32Array): number {
  let maxIdx = 0;
  let maxVal = -Infinity;
  for (let i = 0; i < values.length; i++) {
    if (values[i] > maxVal) {
      maxVal = values[i];
      maxIdx = i;
    }
  }
  return maxIdx;
}

/**
 * Ejecuta la validación numérica contra validation.json.
 * IMPORTANTE: Las entradas de validation.json ya pertenecen al espacio de entrada del modelo;
 * NO deben normalizarse nuevamente.
 */
export async function validateModelEquivalence(
  tfLib: typeof tf,
  model: tf.LayersModel,
  validation: ValidationData,
  backend: TfBackendName
): Promise<ModelValidationReport> {
  if (!validation.inputs.length || validation.inputs.length !== validation.outputs.length) throw new Error('Muestras incompletas.');
  const samples: ValidationSampleResult[] = [];
  let overallMaxAbsError = 0;

  for (let idx = 0; idx < validation.inputs.length; idx++) {
    const sampleInput = validation.inputs[idx];
    const expectedOutput = validation.outputs[idx];
    const seqLen = sampleInput.length;
    const featLen = sampleInput[0]?.length ?? 0;

    if (seqLen !== 45 || featLen !== 504 || expectedOutput.length !== 8) throw new Error('Dimensiones incompatibles.');
    const flat = new Float32Array(seqLen * featLen);
    for (let t = 0; t < seqLen; t++) {
      const row = sampleInput[t];
      const offset = t * featLen;
      for (let f = 0; f < featLen; f++) {
        flat[offset + f] = row[f];
      }
    }

    const predicted = tfLib.tidy(() => {
      const inputTensor = tfLib.tensor3d(flat, [1, seqLen, featLen], 'float32');
      const outputTensor = model.predict(inputTensor) as tf.Tensor;
      return Array.from(outputTensor.dataSync());
    });

    let maxAbsError = 0;
    for (let c = 0; c < expectedOutput.length; c++) {
      const diff = Math.abs(predicted[c] - expectedOutput[c]);
      if (!Number.isFinite(diff)) throw new Error('Comparación no finita.');
      if (diff > maxAbsError) {
        maxAbsError = diff;
      }
    }

    if (maxAbsError > overallMaxAbsError) {
      overallMaxAbsError = maxAbsError;
    }

    samples.push({
      sampleIndex: idx,
      expectedArgmax: argmax(expectedOutput),
      predictedArgmax: argmax(predicted),
      maxAbsError,
      passed: maxAbsError < NUMERICAL_EQUIVALENCE_THRESHOLD
    });
  }

  return {
    passed: overallMaxAbsError < NUMERICAL_EQUIVALENCE_THRESHOLD,
    threshold: NUMERICAL_EQUIVALENCE_THRESHOLD,
    overallMaxAbsError,
    backend,
    samples,
    executedAt: new Date().toISOString()
  };
}
