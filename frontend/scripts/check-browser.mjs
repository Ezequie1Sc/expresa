import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const origin = process.env.EXPRESA_TEST_ORIGIN || 'http://localhost:4200';
const captureDir = process.env.EXPRESA_CAPTURE_DIR;
if (captureDir) await mkdir(captureDir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    '--no-sandbox',
    '--enable-unsafe-swiftshader',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
  ],
});
const errors = [];
const shot = async (p, name) => {
  if (captureDir)
    await p.screenshot({
      path: path.join(captureDir, name + '.jpg'),
      quality: 86,
    });
};
async function visible(p) {
  await p.locator('h1').waitFor();
  await p.evaluate(() => document.fonts.ready);
}
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1366, 768],
    [1920, 1080],
  ]) {
    const p = await browser.newPage({ viewport: { width, height } });
    const requests = [];
    p.on('request', (r) => requests.push(r.url()));
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(origin);
    await visible(p);
    await p.waitForFunction(() => !document.querySelector('.intro-active'));
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await shot(p, 'portada-' + width);
    for (const selector of [
      '#gestos',
      '#proceso',
      '.horizontal',
      '#tecnologia',
      '#privacidad',
      '#comunidad',
    ]) {
      await p
        .locator(selector)
        .evaluate((e) =>
          window.scrollTo(0, e.getBoundingClientRect().top + scrollY),
        );
      await p.waitForTimeout(530);
      if (width === 1366 || (width === 390 && selector === '#comunidad'))
        await shot(p, selector.slice(1) + '-' + width);
      if (selector === '.horizontal' && width >= 850) {
        for (let i = 1; i <= 2; i++) {
          await p.evaluate(() => scrollBy(0, innerWidth));
          await p.waitForTimeout(600);
          if (width === 1366) await shot(p, 'modalidad-' + i);
        }
        assert(
          await p
            .locator('.track')
            .evaluate((e) => e.getBoundingClientRect().x < -innerWidth),
        );
      }
    }
    assert(!requests.some((url) => url.includes('/assets/models/')));
    await p.locator('a.cta').click();
    await p
      .getByRole('heading', { name: '¿Cómo quieres comunicarte?' })
      .waitFor();
    await shot(p, 'inicio-' + width);
    for (const route of [
      '',
      'recognition',
      'transcription',
      'conversation',
      'dictionary',
      'settings',
    ]) {
      await p.goto(origin + '/app/' + route);
      await visible(p);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route + ' desbordado en ' + width,
      );
    }
    await p.close();
    console.log('PASS recorrido, rutas y composición ' + width + '×' + height);
  }
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    permissions: ['camera', 'microphone', 'clipboard-read', 'clipboard-write'],
  });
  await ctx.addInitScript(() => {
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
      getVoices:()=>[],addEventListener(){},cancel(){},speak(u){window.expresaSpoken=u.text}
    }});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {constructor(text){this.text=text}}});
    const media = navigator.mediaDevices;
    if (!media) return;
    const original = media.getUserMedia.bind(media);
    window.expresaTestTracks = [];
    media.getUserMedia = async (options) => {
      const stream = await original(options);
      window.expresaTestTracks.push(...stream.getTracks());
      return stream;
    };
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(15000);
  const nav = async (label) =>
    p
      .getByRole('navigation')
      .getByRole('link', { name: label, exact: true })
      .click();
  await p.goto(origin + '/app');
  await visible(p);
  await nav('Diccionario');
  await p.getByRole('button', { name: /Palabras/ }).click();
  await p.waitForFunction(
    () => document.querySelectorAll('article').length === 5,
  );
  await nav('Voz a texto');
  await p.locator('#stt-transcript').fill('Buenos días');
  await p.getByRole('button', { name: 'Enviar a conversación' }).click();
  await p.getByText('Buenos días', { exact: true }).waitFor();
  await p.getByLabel('Borrador del mensaje a confirmar').fill('Hola');
  await p.getByRole('button', { name: 'Confirmar mensaje' }).click();
  await p.getByText('Hola', { exact: true }).waitFor();
  await p.getByRole('button',{name:'Reproducir mensaje en voz alta'}).first().click();
  assert(['Hola','Buenos días'].includes(await p.evaluate(()=>window.expresaSpoken)));
  const remember = p.getByRole('checkbox', {
    name: /Recordar esta conversación/,
  });
  await remember.check();
  await p.reload();
  await p.getByText('Buenos días', { exact: true }).waitFor();
  await remember.uncheck();
  await p.reload();
  await p.getByText('Aún no hay mensajes confirmados').waitFor();
  await p.getByRole('button', { name: 'Tema oscuro' }).click();
  await p.waitForFunction(() =>
    document.documentElement.classList.contains('dark'),
  );
  await p.getByRole('button', { name: 'Tema claro' }).click();
  await nav('Reconocimiento');
  const start = p.getByRole('button', { name: 'Iniciar cámara' });
  await start.click();
  await p
    .getByRole('button', { name: 'Detener cámara' })
    .waitFor({ timeout: 90000 });
  await p.getByText('Esperando manos', { exact: true }).waitFor();
  await p.getByRole('button', { name: 'Modo privacidad' }).click();
  await p.getByText('Modo privacidad activo', { exact: true }).waitFor();
  await p.getByRole('button', { name: 'Pausar reconocimiento' }).click();
  await p.getByRole('button', { name: 'Reanudar' }).click();
  await p.getByRole('button', { name: 'Detener cámara' }).click();
  await start.waitFor();
  await p.waitForFunction(
    () =>
      window.expresaTestTracks.length > 0 &&
      window.expresaTestTracks.every((t) => t.readyState === 'ended'),
  );
  await shot(p, 'reconocimiento');
  await start.click();
  await nav('Configuración');
  await p.waitForTimeout(550);
  await p.waitForFunction(() =>
    window.expresaTestTracks.every((t) => t.readyState === 'ended'),
  );
  await p.getByRole('heading',{name:'Reconocedor local DTW-KNN'}).waitFor();
  await p.goto(origin + '/app/recognition');
  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Permiso denegado', 'NotAllowedError');
    };
  });
  await start.click();
  await p
    .getByText('Permiso denegado', { exact: true })
    .waitFor({ timeout: 90000 });
  await p.reload();
  await p.route('**/assets/lsa64/index.json', (r) =>
    r.fulfill({ status: 404, body: 'Modelo ausente' }),
  );
  await start.click();
  await p
    .getByText('Error recuperable', { exact: true })
    .waitFor({ timeout: 60000 });
  await p.unroute('**/assets/lsa64/index.json');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(origin);
  await visible(p);
  assert.equal(await p.locator('.scroll-stage').count(), 0);
  assert.equal(await p.locator('article.mode').count(), 3);
  assert.deepEqual(errors, []);
  console.log(
    'PASS cámara virtual, cierre de pistas, pausa, privacidad, permisos, diagnóstico, conversación, tema, movimiento reducido y modelo ausente. Sin excepciones de página.',
  );
} finally {
  await browser.close();
}
