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

// Saisons affichées : un arc par saison, sans saison vide. Les deux épisodes
// canon isolés (109 et 342) ouvrent l'arc suivant.
export const ARCS = [
  { name: 'The Substitute', from: 1, to: 20 },
  { name: 'Soul Society: The Entry', from: 21, to: 41 },
  { name: 'Soul Society: The Rescue', from: 42, to: 63 },
  { name: 'Arrancar: The Arrival', from: 109, to: 131 },
  { name: 'Arrancar: Into Hueco Mundo', from: 132, to: 151 },
  { name: 'Arrancar: The Fierce Fight', from: 152, to: 167 },
  { name: 'Arrancar vs. Shinigami', from: 190, to: 205 },
  { name: 'The Past', from: 206, to: 212 },
  { name: 'Decisive Battle of Karakura', from: 213, to: 229 },
  { name: 'Arrancar: Downfall', from: 266, to: 316 },
  { name: 'The Lost Substitute Shinigami', from: 342, to: 366 },
];
