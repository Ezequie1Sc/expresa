import fs from 'node:fs';
import { dtw, vote, normalize, assess } from '../src/app/core/ai/dtw.ts';
const read = (p) => JSON.parse(fs.readFileSync(p));
const bank = read(process.argv[2]),
  raw = read(process.argv[3]);
const t = bank.templates.map((x) => ({
  ...x,
  seq: Float32Array.from(x.sequence.flat()),
}));
let maxError = 0;
for (const [i, x] of raw.samples.filter((x) => x.quality >= 0.6).entries()) {
  const seq = x.frames.map(normalize).filter((v) => v[63] || v[127]);
  const template = t[i];
  if (
    template.id !== x.id ||
    template.subject !== x.subject ||
    seq.length * 128 !== template.seq.length
  )
    throw Error('Orden o longitud incorrectos');
  seq.forEach((v, j) =>
    v.forEach(
      (d, k) =>
        (maxError = Math.max(
          maxError,
          Math.abs(d - template.seq[j * 128 + k]),
        )),
    ),
  );
}
const grid = t.map(() => new Float64Array(t.length));
for (let i = 0; i < t.length; i++)
  for (let j = 0; j < i; j++)
    if (t[i].subject !== t[j].subject)
      grid[i][j] = grid[j][i] = dtw(t[i].seq, t[j].seq);
const rows = t.map((x, i) => ({
  ...vote(
    t
      .map((y, j) => ({
        label: y.label,
        subject: y.subject,
        index: j,
        distance: grid[i][j],
      }))
      .filter((n) => n.subject !== x.subject),
  ),
  actual: x.label,
}));
const correct = rows.filter((x) => x.label === x.actual);
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
const limits = Object.fromEntries(
  bank.classes.map((c) => {
    const a = correct.filter(
      (x) => x.label === c && x.votes >= 2 && x.margin > 0,
    );
    return [
      c,
      {
        distance: q(
          a.map((x) => x.distance),
          0.95,
        ),
        margin: q(
          a.map((x) => x.margin),
          0.05,
        ),
      },
    ];
  }),
);
const live = t.map((x) => ({
  ...assess(
    x.seq,
    t.filter((y) => y.subject !== x.subject),
    limits,
  ),
  actual: x.label,
}));
const retained = live.filter((x) => x.reason === 'Aceptada');
console.log(
  JSON.stringify(
    {
      maxError,
      pair: dtw(t[0].seq, t.at(-1).seq),
      retained: retained.length,
      retainedCorrect: retained.filter((x) => x.label === x.actual).length,
      n: t.length,
      correct: correct.length,
      classes: bank.classes,
      matrix: bank.classes.map((c) =>
        bank.classes.map(
          (d) => rows.filter((x) => x.actual === c && x.label === d).length,
        ),
      ),
      limits,
      accepted: rows.filter(
        (x) =>
          x.votes >= 2 &&
          x.distance <= limits[x.label].distance &&
          x.margin >= limits[x.label].margin,
      ).length,
    },
    null,
    2,
  ),
);
