import { Injectable, signal } from '@angular/core';
import type * as tf from '@tensorflow/tfjs';
import { environment } from '../../../environments/environment';
import {
  ModelMetadata,
  ModelStatus,
  ModelValidationReport,
  NormalizationData,
  TfBackendName,
  ValidationData
} from '../models/ai.models';
import { normalizeSequence } from '../ai/preprocessing';
import { validateModelEquivalence } from '../ai/model-validator';

@Injectable({ providedIn: 'root' })
export class TfModelService {
  readonly status = signal<ModelStatus>('idle');
  readonly backend = signal<TfBackendName>('unknown');
  readonly metadata = signal<ModelMetadata | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly validationReport = signal<ModelValidationReport | null>(null);

  private tfLib: typeof tf | null = null;
  private model: tf.LayersModel | null = null;
  private normalization: NormalizationData | null = null;
  private loadPromise: Promise<void> | null = null;
  private inferenceInFlight = false;

  async ensureLoaded(): Promise<void> {
    if (this.status() === 'ready' && this.model && this.metadata() && this.normalization) {
      return;
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }
    this.loadPromise = this.loadInternal();
    try {
      await this.loadPromise;
    } finally {
      this.loadPromise = null;
    }
  }

  private async loadInternal(): Promise<void> {
    this.status.set('loading');
    this.errorMessage.set(null);

    try {
      const base = environment.modelBasePath;
      const [tfModule, metaResp, normResp] = await Promise.all([
        import('@tensorflow/tfjs'),
        fetch(`${base}/metadata.json`),
        fetch(`${base}/normalization.json`)
      ]);

      if (!metaResp.ok) {
        throw new Error(`No se pudo cargar metadata.json (HTTP ${metaResp.status}).`);
      }
      if (!normResp.ok) {
        throw new Error(`No se pudo cargar normalization.json (HTTP ${normResp.status}).`);
      }

      const [meta, norm] = (await Promise.all([
        metaResp.json(),
        normResp.json()
      ])) as [ModelMetadata, NormalizationData];

      this.tfLib = tfModule;
      const selectedBackend = await this.selectBestBackend(tfModule);
      this.backend.set(selectedBackend);

      const loadedModel = await tfModule.loadLayersModel(`${base}/model.json`);

      this.model = loadedModel;
      // Warmup controlado con liberación inmediata de tensores
      tfModule.tidy(() => {
        const dummy = tfModule.zeros([1, meta.sequenceLength, meta.featuresPerFrame], 'float32');
        const out = loadedModel.predict(dummy) as tf.Tensor;
        out.dataSync();
      });

      this.metadata.set(meta);
      this.normalization = norm;
      this.status.set('ready');
    } catch (err) {
      this.dispose();
      const msg =
        err instanceof Error
          ? err.message
          : 'Error inesperado al inicializar el modelo neuronal TensorFlow.js.';
      this.errorMessage.set(msg);
      this.status.set('error');
      throw err;
    }
  }

  private async selectBestBackend(tfModule: typeof tf): Promise<TfBackendName> {
    const candidates: TfBackendName[] = ['webgl', 'wasm', 'cpu'];
    for (const candidate of candidates) {
      try {
        if (candidate === 'wasm') {
          const wasm = await import('@tensorflow/tfjs-backend-wasm');
          wasm.setWasmPaths('/assets/tf/');
        }
        const ok = await tfModule.setBackend(candidate);
        if (ok) {
          await tfModule.ready();
          return candidate;
        }
      } catch {
        // Intenta el siguiente backend compatible.
      }
    }
    await tfModule.ready();
    return (tfModule.getBackend() as TfBackendName) ?? 'cpu';
  }

  /**
   * Ejecuta inferencia real sobre una secuencia de 45 fotogramas × 504 características.
   * Evita inferencias concurrentes y libera todos los tensores con tf.tidy().
   */
  predictSequence(sequence: readonly Float32Array[]): Float32Array | null {
    if (
      this.inferenceInFlight ||
      !this.tfLib ||
      !this.model ||
      !this.normalization ||
      !this.metadata()
    ) {
      return null;
    }

    const meta = this.metadata()!;
    this.inferenceInFlight = true;
    try {
      const normalized = normalizeSequence(
        sequence,
        this.normalization.mean,
        this.normalization.std,
        meta.epsilon
      );

      const tfLib = this.tfLib;
      const model = this.model;
      return tfLib.tidy(() => {
        const input = tfLib.tensor3d(
          normalized,
          [1, meta.sequenceLength, meta.featuresPerFrame],
          'float32'
        );
        const output = model.predict(input) as tf.Tensor;
        return new Float32Array(output.dataSync());
      });
    } finally {
      this.inferenceInFlight = false;
    }
  }

  /** Ejecuta la prueba real de equivalencia numérica con /assets/models/validation.json. */
  async runValidationCheck(): Promise<ModelValidationReport> {
    await this.ensureLoaded();
    const base = environment.modelBasePath;
    const resp = await fetch(`${base}/validation.json`);
    if (!resp.ok) {
      throw new Error(`No se pudo cargar validation.json (HTTP ${resp.status}).`);
    }
    const validation = (await resp.json()) as ValidationData;
    const report = await validateModelEquivalence(
      this.tfLib!,
      this.model!,
      validation,
      this.backend()
    );
    this.validationReport.set(report);
    return report;
  }

  dispose(): void {
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
    this.status.set('idle');
  }
}
