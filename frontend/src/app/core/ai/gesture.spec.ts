import { it, expect } from 'vitest';
import { normalize, dtw, vote } from './dtw';
import { Gesture } from './gesture';
const hand = (x: number) =>
  Array.from({ length: 21 }, (_, i) => [x + i * 0.01, i * 0.007, 0.001 * i]);
it('vacíos, lados, escala degenerada y valores inválidos', () => {
  expect(normalize({}).every((x) => x === 0)).toBe(true);
  expect(normalize({ Left: hand(NaN) })[63]).toBe(0);
  expect(normalize({ Right: Array(21).fill([0, 0, 0]) })[127]).toBe(0);
  const f = normalize({ Left: hand(0.2), Right: hand(0.5) });
  expect(f[63] + f[127]).toBe(2);
  expect(f[0]).toBeCloseTo(-f[64]);
});
it('incluye presencia y norma euclidiana en longitudes distintas', () => {
  const a = new Float32Array(128),
    b = new Float32Array(256);
  b[63] = 3;
  b[127] = 4;
  b[191] = 3;
  b[255] = 4;
  expect(dtw(a, b)).toBeCloseTo(10 / 3);
});
it('prefiere la primera clase empatada', () => {
  expect(
    vote(
      ['Agua', 'Hambre', 'Gracias'].map((label, i) => ({
        label,
        index: i,
        subject: '1',
        distance: i,
      })),
    ).label,
  ).toBe('Agua');
});
it('cierra una vez, tolera pérdidas breves y exige retirada antes de repetir', () => {
  const g = new Gesture();
  let accepted = 0;
  for (let i = 0; i < 185; i++) {
    const sample = g.push(
      i * 50,
      i === 6 || (i >= 100 && i < 125)
        ? {}
        : { Right: hand(0.2 + Math.min(i % 125, 20) * 0.01) },
    );
    if (sample && !sample.reason) accepted++;
  }
  expect(accepted).toBe(1);
  for (let i = 185; i < 213; i++) {
    const sample = g.push(i * 50, {});
    if (sample && !sample.reason) accepted++;
  }
  expect(accepted).toBe(2);
});
it('rechaza una pose inmóvil', () => {
  const g = new Gesture();
  for (let i = 0; i < 21; i++) g.push(i * 50, { Right: hand(0.4) });
  expect(g.push(1700, {})?.reason).toBe('Manos inmóviles');
});

it.skipIf(!process.env['EXPRESA_RAW'])(
  'reproduce clips RAW con reloj sintético y sujeto excluido',
  async () => {
    const { checkSegments } =
      await import('../../../../scripts/check-segments');
    const stats = checkSegments(
      process.env['EXPRESA_RAW']!,
      process.env['EXPRESA_TEMPLATES']!,
    );
    expect(stats).toEqual({clips:165,oneCorrect:131,empty:28,other:6,multiple:0});
    console.info('SEGMENTOS', JSON.stringify(stats));
  },
  60000,
);
