import { writeFileSync } from 'node:fs';
const base = (process.env.EXPRESA_API_URL || '').trim().replace(/\/+$/, '');
if (base) {
  const u = new URL(base);
  if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash)
    throw Error('EXPRESA_API_URL debe ser la URL pública HTTPS del backend.');
}
writeFileSync(
  new URL('../src/environments/api-url.ts', import.meta.url),
  'export const apiUrl = ' + JSON.stringify(base) + ';\n',
);
