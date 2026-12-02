import { assess } from './dtw';
interface Entry {
  label: string;
  subject: string;
  frames: number;
}
let bank: { label: string; subject: string; seq: Float32Array }[] = [];
let limits: Record<string, { distance: number; margin: number }>;
addEventListener('message', async ({ data }) => {
  try {
    if (data.base) {
      const get = async (name: string) => {
        const r = await fetch(new URL(name, data.base));
        if (!r.ok) throw Error('Faltan las plantillas de LSA64');
        return r;
      };
      const [meta, buffer] = await Promise.all([
        get('index.json').then((r) => r.json()),
        get('templates.f32').then((r) => r.arrayBuffer()),
      ]);
      limits = meta.limits;
      let offset = 0;
      bank = meta.templates.map((t: Entry) => {
        const seq = new Float32Array(buffer, offset, t.frames * 128);
        offset += seq.byteLength;
        return { ...t, seq };
      });
      if (offset !== buffer.byteLength || bank.length !== 165)
        throw Error('Banco incompleto');
      postMessage({ ready: true });
      return;
    }
    const start = performance.now(),
      seq: Float32Array = data.seq;
    const result = assess(seq, bank, limits);
    postMessage({
      ...result,
      latency: performance.now() - start,
      epoch: data.epoch,
    });
  } catch (e) {
    postMessage({ error: String(e) });
  }
});
