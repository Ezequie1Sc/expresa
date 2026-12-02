import fs from 'node:fs';
import { normalize, assess } from '../src/app/core/ai/dtw.ts';
const root = new URL('../public/assets/lsa64/', import.meta.url);
const { templates, limits } = JSON.parse(
  fs.readFileSync(new URL('index.json', root)),
);
const bytes = fs.readFileSync(new URL('templates.f32', root));
let offset = bytes.byteOffset;
const bank = templates.map((t) => {
  const seq = new Float32Array(bytes.buffer, offset, t.frames * 128);
  offset += seq.byteLength;
  return { ...t, seq };
});
const data = JSON.parse(fs.readFileSync(process.argv[2]));
const present = data.frames.map(normalize).filter((x) => x[63] || x[127]);
if (!present.length) throw Error('Secuencia vacía');
console.log(
  JSON.stringify(
    assess(
      Float32Array.from(present.flatMap((x) => Array.from(x))),
      bank,
      limits,
    ),
    null,
    2,
  ),
);
