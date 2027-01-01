// Génère l'addon (fichiers JSON statiques) dans ./docs à partir de Cinemeta.
// Aucun lien vidéo : chaque épisode garde son identifiant IMDb, et Stremio
// interroge lui-même les addons de streams installés avec cet identifiant.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOTAL, isFiller, toSeasonEpisode } from './fillers.mjs';

const OUT = fileURLToPath(new URL('./docs', import.meta.url));
const ID = 'bleach-sans-fillers';
const BLEACH = 'tt0434665';
const TYBW = 'tt14986406';
const TYBW_SEASON_OFFSET = 16; // saison 1 de TYBW -> saison 17 dans l'addon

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

function toVideo(v, { season = v.season, prefix = '' } = {}) {
  const overview = (v.overview || v.description || '').trim();
  return {
    id: v.id,
    title: v.name || v.title,
    season,
    episode: v.episode,
    released: DATE_FIXES[v.id] ?? v.released,
    thumbnail: v.thumbnail,
    overview: [prefix, overview].filter(Boolean).join(' — '),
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
for (let abs = 1; abs <= TOTAL; abs++) {
  const { season, episode } = toSeasonEpisode(abs);
  const video = byId.get(`${BLEACH}:${season}:${episode}`);
  if (!video) throw new Error(`Épisode ${abs} (S${season}E${episode}) absent de Cinemeta`);
  if (!isFiller(abs)) videos.push(toVideo(video, { prefix: `Épisode ${abs}` }));
}

const sequel = tybw.videos
  .filter((v) => v.season >= 1)
  .sort((a, b) => a.season - b.season || a.episode - b.episode);
for (const v of sequel) {
  videos.push(toVideo(v, { season: v.season + TYBW_SEASON_OFFSET, prefix: 'Thousand-Year Blood War' }));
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
    "Bleach sans les épisodes fillers, suivi de Thousand-Year Blood War. Les numéros d'origine sont conservés : " +
    "les trous dans la numérotation et les saisons absentes (4, 9 et 13) sont les fillers retirés.",
};

const manifest = {
  id: 'community.bleach-sans-fillers',
  version: '1.0.0',
  name: 'Bleach sans fillers',
  description: 'Bleach sans les fillers, avec les sources de tes addons de streams déjà installés.',
  logo: bleach.poster,
  types: ['series'],
  resources: ['catalog', { name: 'meta', types: ['series'], idPrefixes: [ID] }],
  catalogs: [{ type: 'series', id: ID, name: 'Bleach sans fillers' }],
};

const page = `<!doctype html>
<html lang="fr">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bleach sans fillers</title>
<style>
  body { font: 18px/1.5 system-ui, sans-serif; max-width: 34rem; margin: 15vh auto; padding: 0 1.5rem; background: #14110f; color: #f4efe9; }
  a { display: inline-block; padding: .7rem 1.2rem; background: #f26a1b; color: #14110f; font-weight: 700; text-decoration: none; border-radius: 6px; }
  code { overflow-wrap: anywhere; }
</style>
<h1>Bleach sans fillers</h1>
<p>${videos.length} épisodes, avec les sources de tes addons Stremio déjà installés.</p>
<p><a id="install" href="manifest.json">Installer dans Stremio</a></p>
<p>Ou colle cette adresse dans la recherche d'addons : <code id="url"></code></p>
<script>
  const url = new URL('manifest.json', location.href);
  document.getElementById('url').textContent = url.href;
  document.getElementById('install').href = url.href.replace(/^https?:/, 'stremio:');
</script>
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
await emit('index.html', page);
await emit('.nojekyll', '');

console.log(`${videos.length} épisodes : ${videos.length - sequel.length} de Bleach + ${sequel.length} de Thousand-Year Blood War`);
