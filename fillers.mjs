// Numérotation absolue (1-366) de la série de 2004.
// Source : https://www.animefillerlist.com/shows/bleach
// - Les épisodes mixtes (canon + filler) ne sont PAS listés : ils sont conservés.
// - Seul écart avec la source : l'épisode 266, qu'elle classe filler. Il est
//   conservé car il relance Ichigo vs. Ulquiorra, et d'autres listes le gardent.
export const FILLERS = [
  33, 50, [64, 108], [128, 137], [147, 149], [168, 189], [204, 205],
  [213, 214], [228, 265], 287, [298, 299], [303, 305], [311, 341], 355,
];

export const TOTAL = 366;

// Dernier épisode absolu de chaque saison (découpage TVDB / IMDb).
// Source : github.com/Anime-Lists/anime-lists (anidb 2369).
const SEASON_ENDS = [20, 41, 63, 91, 109, 131, 151, 167, 189, 205, 212, 229, 265, 316, 342, 366];

export function isFiller(abs) {
  return FILLERS.some((f) => (Array.isArray(f) ? abs >= f[0] && abs <= f[1] : abs === f));
}

export function toSeasonEpisode(abs) {
  const i = SEASON_ENDS.findIndex((end) => abs <= end);
  if (abs < 1 || i === -1) throw new RangeError(`Épisode hors limites : ${abs}`);
  return { season: i + 1, episode: abs - (SEASON_ENDS[i - 1] ?? 0) };
}
