// Petit serveur statique pour utiliser l'addon en local.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('./docs', import.meta.url));
const PORT = Number(process.env.PORT ?? 7000);

createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') path = '/index.html';
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT + sep)) throw new Error('hors racine');
    const body = await readFile(file);
    res.setHeader('Content-Type', file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8');
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'application/json' }).end('{"err":"not found"}');
  }
}).listen(PORT, () => console.log(`Addon prêt : http://127.0.0.1:${PORT}/manifest.json`));
