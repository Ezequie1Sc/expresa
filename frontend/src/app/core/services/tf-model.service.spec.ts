import { expect, it, vi } from 'vitest';
import { TfModelService } from './tf-model.service';
it('comparte una carga pendiente y permite reintentar tras un error', async () => {
  const service = new TfModelService();
  let fail!: (e: Error) => void;
  const load = vi
    .spyOn(
      service as unknown as { loadInternal(): Promise<void> },
      'loadInternal',
    )
    .mockImplementationOnce(() => new Promise((_, reject) => (fail = reject)))
    .mockResolvedValue(undefined);
  const requests = [service.ensureLoaded(), service.ensureLoaded()];
  expect(load).toHaveBeenCalledTimes(1);
  fail(new Error('Sin modelo'));
  expect(
    (await Promise.allSettled(requests)).every((r) => r.status === 'rejected'),
  ).toBe(true);
  await service.ensureLoaded();
  expect(load).toHaveBeenCalledTimes(2);
});
it('rechaza la reentrada mientras hay una inferencia activa', () => {
  const svc = new TfModelService();
  Object.assign(svc, {
    inferenceInFlight: true,
    tfLib: {},
    model: {},
    normalization: {},
  });
  svc.metadata.set({
    name: 'LSA',
    language: 'LSA',
    architecture: 'BiLSTM',
    sequenceLength: 45,
    featuresPerFrame: 504,
    classes: ['A'],
    confidenceThreshold: 0.7,
    marginThreshold: 0.15,
    minimumHandFrames: 20,
    predictionInterval: 5,
    historySize: 5,
    minimumVotes: 3,
    epsilon: 1e-7,
  });
  expect(svc.predictSequence([])).toBeNull();
});
