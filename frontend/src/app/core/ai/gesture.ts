import { normalize, type RawFrame } from './dtw';
export class Gesture {
  samples: { time: number; frame: RawFrame }[] = [];
  state: 'esperando' | 'capturando' | 'retirar manos' = 'esperando';
  lastSeen = 0;
  push(time: number, frame: RawFrame) {
    const present = Object.keys(frame).length > 0;
    if (this.state === 'retirar manos') {
      if (present) this.lastSeen = time;
      else if (time - this.lastSeen >= 1000) this.state = 'esperando';
      return;
    }
    if (this.state === 'esperando' && !present) return;
    if (present) {
      this.lastSeen = time;
      this.state = 'capturando';
    }
    this.samples.push({ time, frame });
    const duration = time - this.samples[0].time;
    if (time - this.lastSeen < 650 && duration < 3500) return;
    const raw = this.samples.filter((s) => s.time <= this.lastSeen);
    this.samples = [];
    this.state =
      present || time - this.lastSeen < 1000 ? 'retirar manos' : 'esperando';
    const ms = this.lastSeen - raw[0].time;
    // Muestreo temporal uniforme con vecino más cercano, antes de descartar ausencias.
    const selected = Array.from({ length: 45 }, (_, i) => {
      const at = raw[0].time + (i * ms) / 44;
      return raw.reduce((best, s) =>
        Math.abs(s.time - at) < Math.abs(best.time - at) ? s : best,
      ).frame;
    });
    const normalized = selected.map(normalize).filter((f) => f[63] || f[127]);
    const moving = (['Left', 'Right'] as const).some((side) => {
      const hands = raw
        .map((s) => s.frame[side])
        .filter((h) => h !== undefined);
      return hands.some((h) =>
        h.some(
          (p, k) =>
            Math.hypot(p[0] - hands[0][k][0], p[1] - hands[0][k][1]) > 0.04,
        ),
      );
    });
    const reason =
      ms < 350 || raw.length < 6
        ? 'Gesto demasiado corto'
        : normalized.length < 27
          ? 'Detección insuficiente'
          : !moving
            ? 'Manos inmóviles'
            : '';
    return {
      raw,
      selected,
      ms,
      reason,
      seq: Float32Array.from(normalized.flatMap((f) => Array.from(f))),
    };
  }
}
