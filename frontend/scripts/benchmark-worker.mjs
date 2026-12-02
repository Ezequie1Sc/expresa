import { chromium } from 'playwright';
import { readdirSync } from 'node:fs';
const origin = process.env.EXPRESA_TEST_ORIGIN || 'http://localhost:4200';
const workerFile = readdirSync('dist/expresa-frontend/browser').find((n) =>
  /^worker-.*\.js$/.test(n),
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage();
  await page.goto(origin);
  const result = await page.evaluate(async (workerFile) => {
    const bank = await (await fetch('/assets/lsa64/index.json')).json();
    const buffer = await (
      await fetch('/assets/lsa64/templates.f32')
    ).arrayBuffer();
    const worker = new Worker('/' + workerFile, { type: 'module' });
    const ask = (data) =>
      new Promise((resolve, reject) => {
        worker.onmessage = (e) =>
          e.data.error ? reject(Error(e.data.error)) : resolve(e.data);
        worker.onerror = reject;
        worker.postMessage(data);
      });
    await ask({ base: location.origin + '/assets/lsa64/' });
    let pos = 0;
    const latency = [],
      mismatches = [];
    for (const [i, t] of bank.templates.entries()) {
      const seq = new Float32Array(buffer, pos, t.frames * 128);
      pos += seq.byteLength;
      if (i % 8) continue;
      const r = await ask({ seq });
      latency.push(r.latency);
      if (r.label !== t.label) mismatches.push(i);
    }
    const negative = await ask({ seq: new Float32Array(128 * 32).fill(20) });
    window.expresaBenchmarkWorker = worker;
    latency.sort((a, b) => a - b);
    return {
      samples: latency.length,
      medianMs: latency[Math.floor(latency.length * 0.5)],
      p95Ms: latency[Math.floor(latency.length * 0.95)],
      templateBytes: buffer.byteLength,
      mismatches,
      negative: negative.reason,
    };
  }, workerFile);
  const cdp = await browser.newBrowserCDPSession();
  const { targetInfos } = await cdp.send('Target.getTargets');
  const target = targetInfos.find(
    (t) => t.type === 'worker' && t.url.includes(workerFile),
  );
  if (target) {
    const { sessionId } = await cdp.send('Target.attachToTarget', {
      targetId: target.targetId,
    });
    const usage = new Promise((resolve) =>
      cdp.on('Target.receivedMessageFromTarget', (e) => {
        const m = JSON.parse(e.message);
        if (e.sessionId === sessionId && m.id === 1) resolve(m.result);
      }),
    );
    await cdp.send('Target.sendMessageToTarget', {
      sessionId,
      message: JSON.stringify({ id: 1, method: 'Runtime.getHeapUsage' }),
    });
    result.workerMemory = await usage;
  }
  await page.evaluate(() => window.expresaBenchmarkWorker.terminate());
  console.log(JSON.stringify(result));
  if (result.negative === 'Aceptada') throw Error('Negativo aceptado');
} finally {
  await browser.close();
}
