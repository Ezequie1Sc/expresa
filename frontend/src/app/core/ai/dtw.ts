export type RawFrame = Partial<Record<'Left' | 'Right', number[][]>>;
export function normalize(frame: RawFrame): Float32Array {
  const out = new Float32Array(128);
  const hands = (['Left', 'Right'] as const).filter((side) => {
    const p = frame[side];
    return (
      p?.length === 21 &&
      p.every((v) => v.length === 3 && v.every(Number.isFinite))
    );
  });
  if (!hands.length) return out;
  const f = Math.fround;
  const center = [0, 1, 2].map((k) =>
    f(hands.reduce((s, h) => s + f(frame[h]![0][k]), 0) / hands.length),
  );
  const scale = f(
    hands.reduce((s, h) => {
      const p = frame[h]!;
      return s + f(Math.hypot(...p[9].map((x, k) => f(f(x) - f(p[0][k])))));
    }, 0) / hands.length,
  );
  if (scale < 1e-6) return out;
  for (const side of hands) {
    const off = side === 'Left' ? 0 : 64;
    frame[side]!.flat().forEach(
      (x, k) => (out[off + k] = f(f(f(x) - center[k % 3]) / scale)),
    );
    out[off + 63] = 1;
  }
  return out;
}
export function dtw(a: Float32Array, b: Float32Array): number {
  const n = a.length / 128,
    m = b.length / 128,
    w = Math.max(10, Math.abs(n - m));
  if (!n || !m) return Infinity;
  let prev = new Float64Array(m + 1).fill(Infinity),
    row = prev.slice();
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    row.fill(Infinity);
    for (let j = Math.max(1, i - w); j <= Math.min(m, i + w); j++) {
      let sq = 0;
      const x = (i - 1) * 128,
        y = (j - 1) * 128;
      for (let k = 0; k < 128; k++) {
        const d = a[x + k] - b[y + k];
        sq += d * d;
      }
      row[j] = Math.sqrt(sq) + Math.min(prev[j], prev[j - 1], row[j - 1]);
    }
    [prev, row] = [row, prev];
  }
  return prev[m] / (n + m);
}
export interface Neighbor {
  label: string;
  subject: string;
  distance: number;
  index: number;
}
export function vote(ranked: Neighbor[]) {
  const sorted = ranked.slice().sort((a, b) => a.distance - b.distance),
    neighbors = sorted.slice(0, 3);
  const counts = (label: string) =>
    neighbors.filter((n) => n.label === label).length;
  const winner = neighbors
    .slice()
    .sort((a, b) => counts(b.label) - counts(a.label))[0];
  const other = sorted.find((n) => n.label !== winner.label)!;
  return {
    label: winner.label,
    distance: winner.distance,
    margin: other.distance - winner.distance,
    votes: counts(winner.label),
    neighbors,
  };
}

export interface Template {
  label: string;
  subject: string;
  seq: Float32Array;
}
export function classify(seq: Float32Array, bank: Template[]) {
  return vote(
    bank.map((t, index) => ({
      label: t.label,
      subject: t.subject,
      index,
      distance: dtw(seq, t.seq),
    })),
  );
}
export function assess(
  seq: Float32Array,
  bank: Template[],
  limits: Record<string, { distance: number; margin: number }>,
) {
  const result = classify(seq, bank),
    limit = limits[result.label];
  let reason = 'Aceptada';
  if (result.votes < 2) reason = 'Sin consenso';
  else if (result.distance > limit.distance) reason = 'Distancia excesiva';
  else if (result.margin < limit.margin) reason = 'Clases próximas';
  else {
    const prefix = seq.subarray(
      0,
      128 * Math.max(1, Math.floor((seq.length / 128) * 0.9)),
    );
    if (classify(prefix, bank).label !== result.label)
      reason = 'Candidata inestable';
  }
  return { ...result, reason };
}
