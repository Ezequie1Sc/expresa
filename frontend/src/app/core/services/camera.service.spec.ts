import { expect, it, vi } from 'vitest';
import { CameraService } from './camera.service';
it('detiene una pista concedida después de abandonar la vista', async () => {
  const stop = vi.fn();
  let grant!: (s: MediaStream) => void;
  vi.stubGlobal('navigator', {
    mediaDevices: {
      getUserMedia: () =>
        new Promise<MediaStream>((resolve) => (grant = resolve)),
    },
  });
  try {
    const camera = new CameraService();
    const pending = camera.start();
    camera.stop();
    grant({ getTracks: () => [{ stop }] } as unknown as MediaStream);
    await expect(pending).rejects.toThrow();
    expect(stop).toHaveBeenCalledOnce();
    expect(camera.active()).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
