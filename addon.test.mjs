import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isFiller, toSeasonEpisode } from './fillers.mjs';

const json = async (p) => JSON.parse(await readFile(new URL(`./docs/${p}`, import.meta.url), 'utf8'));
const { meta } = await json('meta/series/bleach-sans-fillers.json');
const ids = new Set(meta.videos.map((v) => v.id));

test('conversion numéro absolu -> saison/épisode', () => {
  assert.deepEqual(toSeasonEpisode(1), { season: 1, episode: 1 });
  assert.deepEqual(toSeasonEpisode(109), { season: 5, episode: 18 });
  assert.deepEqual(toSeasonEpisode(366), { season: 16, episode: 24 });
  assert.throws(() => toSeasonEpisode(367));
});

test('les fillers sont absents, le reste est présent', () => {
  for (let abs = 1; abs <= 366; abs++) {
    const { season, episode } = toSeasonEpisode(abs);
    assert.equal(ids.has(`tt0434665:${season}:${episode}`), !isFiller(abs), `épisode ${abs}`);
  }
  assert.equal(meta.videos.length, 204 + 50);
});

test('identifiants IMDb uniques, ordre de lecture et dates croissants', () => {
  assert.equal(ids.size, meta.videos.length);
  let prev;
  for (const v of meta.videos) {
    assert.match(v.id, /^(tt0434665|tt14986406):\d+:\d+$/);
    assert.ok(v.title && v.released, v.id);
    assert.equal(v.streams, undefined);
    if (prev) {
      assert.ok(v.season > prev.season || (v.season === prev.season && v.episode > prev.episode), v.id);
      assert.ok(v.released >= prev.released, `date ${v.id}`);
    }
    prev = v;
  }
});

test('saisons et épisodes numérotés sans trous', () => {
  let season = 0;
  let episode = 0;
  for (const v of meta.videos) {
    if (v.season !== season) {
      assert.equal(v.season, season + 1, v.id);
      season = v.season;
      episode = 0;
    }
    assert.equal(v.episode, ++episode, v.id);
  }
  assert.equal(season, 15);
});

test('manifest, catalogue et fiche sont cohérents', async () => {
  const manifest = await json('manifest.json');
  const { metas } = await json(`catalog/series/${manifest.catalogs[0].id}.json`);
  assert.equal(metas[0].id, meta.id);
  assert.deepEqual(manifest.resources[1].idPrefixes, [meta.id]);
});
