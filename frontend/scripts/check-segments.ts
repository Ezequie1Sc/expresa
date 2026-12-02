// Ejecutar con el runner Vitest mediante el ensayo opcional de gesture.spec.ts.
import { Gesture } from '../src/app/core/ai/gesture';
import { assess, type RawFrame } from '../src/app/core/ai/dtw';
import { readFileSync } from 'node:fs';
export function checkSegments(rawPath: string, templatesPath: string) {
  const read = (file: string) => JSON.parse(readFileSync(file, 'utf-8'));
  const raw = read(rawPath).samples as {
    id: string;
    subject: string;
    frames: RawFrame[];
  }[];
  const templates = read(templatesPath).templates as {
    id: string;
    label: string;
    subject: string;
    sequence: number[][];
  }[];
  const bank = templates.map((x) => ({
    ...x,
    seq: Float32Array.from(x.sequence.flat()),
  }));
  const limits = read('public/assets/lsa64/index.json').limits;
  const stats = {
    clips: raw.length,
    oneCorrect: 0,
    empty: 0,
    other: 0,
    multiple: 0,
  };
  for (const sample of raw) {
    const gesture = new Gesture(),
      words: string[] = [];
    [...sample.frames, ...Array.from({ length: 25 }, () => ({}))].forEach(
      (frame, i) => {
        const result = gesture.push(i * 50, frame);
        if (result && !result.reason) {
          const prediction = assess(
            result.seq,
            bank.filter((x) => x.subject !== sample.subject),
            limits,
          );
          if (prediction.reason === 'Aceptada') words.push(prediction.label);
        }
      },
    );
    if (!words.length) stats.empty++;
    else if (words.length > 1) stats.multiple++;
    else if (words[0] === templates.find((x) => x.id === sample.id)?.label)
      stats.oneCorrect++;
    else stats.other++;
  }
  return stats;
}
