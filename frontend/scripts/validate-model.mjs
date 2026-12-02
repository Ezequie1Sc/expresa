/**
 * Script de validación numérica oficial en Node.js con TensorFlow.js.
 * Ejecutar tras `pnpm install`:
 *   pnpm validate:model
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as tf from '@tensorflow/tfjs';

const modelsDir = path.resolve(process.cwd(), 'public/assets/models');
const metadata = JSON.parse(
  fs.readFileSync(path.join(modelsDir, 'metadata.json'), 'utf8'),
);
const validation = JSON.parse(
  fs.readFileSync(path.join(modelsDir, 'validation.json'), 'utf8'),
);
const modelJson = JSON.parse(
  fs.readFileSync(path.join(modelsDir, 'model.json'), 'utf8'),
);

const manifest = modelJson.weightsManifest[0];
const buffers = manifest.paths.map((p) =>
  fs.readFileSync(path.join(modelsDir, p)),
);
const weightData = Buffer.concat(buffers);

const ioHandler = tf.io.fromMemory({
  modelTopology: modelJson.modelTopology,
  weightSpecs: manifest.weights,
  weightData: weightData.buffer.slice(
    weightData.byteOffset,
    weightData.byteOffset + weightData.byteLength,
  ),
});

const model = await tf.loadLayersModel(ioHandler);
assert.deepEqual(model.inputs[0].shape, [null, 45, 504]);
assert.deepEqual(model.outputs[0].shape, [null, 8]);
assert.equal(model.countParams(), 1059400);
assert.equal(validation.inputs.length, 3);
assert.equal(validation.outputs.length, 3);
const tensorsBefore = tf.memory().numTensors;
let overallMaxErr = 0;

for (let i = 0; i < validation.inputs.length; i++) {
  const sample = validation.inputs[i];
  const expected = validation.outputs[i];
  const flat = new Float32Array(sample.flat());

  const predicted = tf.tidy(() => {
    const x = tf.tensor3d(
      flat,
      [1, metadata.sequenceLength, metadata.featuresPerFrame],
      'float32',
    );
    const y = model.predict(x);
    return Array.from(y.dataSync());
  });

  const maxErr = Math.max(
    ...predicted.map((p, idx) => Math.abs(p - expected[idx])),
  );
  assert(Number.isFinite(maxErr));
  assert.equal(tf.memory().numTensors, tensorsBefore);
  overallMaxErr = Math.max(overallMaxErr, maxErr);
  console.log(`Sample ${i}: maxAbsError=${maxErr.toExponential(6)}`);
}

model.dispose();
console.log(
  `Overall maxAbsError=${overallMaxErr.toExponential(6)} | Threshold < 0.0001 | PASS=${overallMaxErr < 0.0001}`,
);
if (overallMaxErr >= 0.0001) {
  process.exit(1);
}
