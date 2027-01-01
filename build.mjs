// Génère l'addon (fichiers JSON statiques) dans ./docs à partir de Cinemeta.
// Aucun lien vidéo : chaque épisode garde son identifiant IMDb, et Stremio
// interroge lui-même les addons de streams installés avec cet identifiant.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARCS, TOTAL, isFiller, toSeasonEpisode } from './fillers.mjs';

const OUT = fileURLToPath(new URL('./docs', import.meta.url));
const ID = 'bleach-sans-fillers';
const BLEACH = 'tt0434665';
const TYBW = 'tt14986406';
const TYBW_SEASON_OFFSET = ARCS.length; // TYBW suit le dernier arc

// Dates erronées dans Cinemeta, corrigées d'après animefillerlist.com.
const DATE_FIXES = {
  [`${TYBW}:2:4`]: '2023-07-29T00:00:00.000Z',
  [`${TYBW}:2:10`]: '2023-09-16T00:00:00.000Z',
  [`${TYBW}:3:2`]: '2024-10-12T00:00:00.000Z',
};

async function cinemeta(imdbId) {
  const res = await fetch(`https://v3-cinemeta.strem.io/meta/series/${imdbId}.json`);
  if (!res.ok) throw new Error(`Cinemeta ${imdbId} : HTTP ${res.status}`);
  const { meta } = await res.json();
  if (!meta?.videos?.length) throw new Error(`Cinemeta ${imdbId} : aucun épisode`);
  return meta;
}

const pad = (n) => String(n).padStart(2, '0');

// `season` et `episode` ne servent qu'à l'affichage. L'identifiant d'origine,
// lui, ne change jamais : c'est avec lui que Stremio cherche les sources.
function toVideo(v, { season, episode, arc, abs }) {
  const origin = `S${pad(v.season)}E${pad(v.episode)}${abs ? ` (#${abs})` : ''}`;
  const overview = (v.overview || v.description || '').trim();
  return {
    id: v.id,
    title: v.name || v.title,
    season,
    episode,
    released: DATE_FIXES[v.id] ?? v.released,
    thumbnail: v.thumbnail,
    overview: [`${arc} · ${origin}`, overview].filter(Boolean).join(' — '),
  };
}

const [bleach, tybw] = await Promise.all([cinemeta(BLEACH), cinemeta(TYBW)]);

const byId = new Map(bleach.videos.map((v) => [v.id, v]));
const regular = bleach.videos.filter((v) => v.season >= 1 && v.season <= 16);
if (regular.length !== TOTAL) {
  // Un découpage différent décalerait tout le filtre : mieux vaut s'arrêter.
  throw new Error(`Cinemeta liste ${regular.length} épisodes au lieu de ${TOTAL}`);
}

const videos = [];
let kept = 0;
for (let abs = 1; abs <= TOTAL; abs++) {
  const original = toSeasonEpisode(abs);
  const video = byId.get(`${BLEACH}:${original.season}:${original.episode}`);
  if (!video) throw new Error(`Épisode ${abs} absent de Cinemeta`);
  if (!isFiller(abs)) kept++;
}
ARCS.forEach((arc, i) => {
  let episode = 0;
  for (let abs = arc.from; abs <= arc.to; abs++) {
    if (isFiller(abs)) continue;
    const original = toSeasonEpisode(abs);
    const video = byId.get(`${BLEACH}:${original.season}:${original.episode}`);
    videos.push(toVideo(video, { season: i + 1, episode: ++episode, arc: arc.name, abs }));
  }
});
if (videos.length !== kept) throw new Error(`Les arcs couvrent ${videos.length} épisodes au lieu de ${kept}`);

const sequel = tybw.videos
  .filter((v) => v.season >= 1)
  .sort((a, b) => a.season - b.season || a.episode - b.episode);
for (const v of sequel) {
  videos.push(toVideo(v, { season: v.season + TYBW_SEASON_OFFSET, episode: v.episode, arc: 'Thousand-Year Blood War' }));
}

const preview = {
  id: ID,
  type: 'series',
  name: 'Bleach (sans fillers)',
  poster: bleach.poster,
  background: bleach.background,
  logo: bleach.logo,
  genres: bleach.genres,
  releaseInfo: '2004-2026',
  description:
    "Bleach sans les épisodes fillers, suivi de Thousand-Year Blood War. Une saison par arc, numérotée sans trous : " +
    "le numéro d'origine est indiqué au début de chaque résumé.",
};

const manifest = {
  id: 'community.bleach-sans-fillers',
  version: '1.1.0',
  name: 'Bleach sans fillers',
  description: 'Bleach sans les fillers, avec les sources de tes addons de streams déjà installés.',
  logo: bleach.poster,
  types: ['series'],
  resources: ['catalog', { name: 'meta', types: ['series'], idPrefixes: [ID] }],
  catalogs: [{ type: 'series', id: ID, name: 'Bleach sans fillers' }],
};

// Frise des 366 épisodes d'origine : un trait par épisode, en creux si filler.
const strip = Array.from({ length: TOTAL }, (_, i) => (isFiller(i + 1) ? '<i class="f"></i>' : '<i></i>')).join('');

const page = (manifestPath) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bleach without filler, a Stremio addon</title>
<meta name="description" content="Watch Bleach without the filler episodes, in Stremio.">
<meta property="og:title" content="Bleach without filler">
<meta property="og:description" content="A Stremio addon that skips the ${TOTAL - kept} filler episodes of Bleach.">
<style>
  :root { --paper: #f5f4f0; --ink: #141414; --soft: #5c5a55; --hot: #c8440a; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--paper); color: var(--ink); font: 1.0625rem/1.55 system-ui, sans-serif; }
  main { max-width: 44rem; margin: 0 auto; padding: clamp(2rem, 9vh, 6rem) 1.25rem 4rem; }
  h1 { margin: 0 0 1rem; font-size: clamp(2.75rem, 12vw, 5.5rem); line-height: .92; letter-spacing: -.045em; font-weight: 900; }
  h1 span { display: block; color: var(--hot); }
  h2 { margin: 3rem 0 .5rem; font-size: 1.25rem; }
  p { margin: 0 0 1rem; max-width: 36rem; }
  .strip { display: grid; grid-template-columns: repeat(auto-fill, minmax(5px, 1fr)); gap: 3px 2px; margin: 2rem 0 .6rem; }
  .strip i { height: 18px; background: var(--ink); }
  .strip .f { background: none; border-bottom: 2px solid #bdb9ae; }
  .legend { color: var(--soft); font-size: .9375rem; margin-bottom: 2rem; }
  .btn { display: inline-block; padding: .85rem 1.5rem; background: var(--hot); color: #fff; font: inherit; font-weight: 700; text-decoration: none; }
  .btn:hover { background: #a83606; }
  :focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
  .copy { display: flex; flex-wrap: wrap; gap: .5rem; }
  .copy input { flex: 1 1 16rem; min-width: 0; padding: .7rem .8rem; border: 1px solid #8d897f; background: #fff; color: var(--ink); font: .9375rem ui-monospace, monospace; }
  .copy button { padding: .7rem 1.1rem; border: 0; background: var(--ink); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
  a { color: var(--hot); }
  footer { margin-top: 3rem; color: var(--soft); font-size: .875rem; }
</style>
</head>
<body>
<main>
  <h1>Bleach <span>without filler</span></h1>
  <p>A Stremio addon that keeps the story and drops ${TOTAL - kept} filler episodes. Thousand-Year Blood War follows right after the original series.</p>
  <div class="strip" aria-hidden="true">${strip}</div>
  <p class="legend">The ${TOTAL} original episodes: ${kept} kept (solid), ${TOTAL - kept} removed (gaps). Add the ${sequel.length} episodes of Thousand-Year Blood War and you have ${videos.length} to watch.</p>
  <p><a class="btn" id="install" href="${manifestPath}">Install in Stremio</a></p>

  <h2>Button not working?</h2>
  <p>Copy this address and paste it into the addon search bar in Stremio.</p>
  <div class="copy">
    <input id="url" readonly aria-label="Addon address">
    <button id="copy" type="button">Copy</button>
  </div>

  <h2>Good to know</h2>
  <p>This addon contains no video. Stremio looks for each episode in the stream addons you already have installed.</p>
  <p>In Stremio, open the series called “Bleach (sans fillers)”, not the regular “Bleach” one.</p>

  <p>Seasons follow the story arcs and episodes are renumbered without gaps. The original number is at the start of each summary.</p>

  <footer>Unofficial fan project. Filler list based on <a href="https://www.animefillerlist.com/shows/bleach">Anime Filler List</a>. <a href="https://github.com/JulienHem/bleach-sans-fillers">Source code</a></footer>
</main>
<script>
  const url = new URL('${manifestPath}', location.href).href;
  const field = document.getElementById('url');
  const button = document.getElementById('copy');
  field.value = url;
  document.getElementById('install').href = url.replace(/^https?:/, 'stremio:');
  button.addEventListener('click', async () => {
    field.select();
    try { await navigator.clipboard.writeText(url); button.textContent = 'Copied'; }
    catch { button.textContent = 'Press Ctrl+C'; }
  });
</script>
</body>
</html>
`;

async function emit(path, content) {
  const file = join(OUT, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content, null, 1) + '\n');
}

await rm(OUT, { recursive: true, force: true });
await emit('manifest.json', manifest);
await emit(`catalog/series/${ID}.json`, { metas: [preview] });
await emit(`meta/series/${ID}.json`, { meta: { ...preview, videos } });
await emit('index.html', page('manifest.json'));
// GitHub Pages publie la racine du dépôt : la même page y est donc copiée.
await writeFile(fileURLToPath(new URL('./index.html', import.meta.url)), page('docs/manifest.json'));
await emit('.nojekyll', '');

console.log(`${videos.length} épisodes : ${videos.length - sequel.length} de Bleach + ${sequel.length} de Thousand-Year Blood War`);
