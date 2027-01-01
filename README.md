# Bleach sans fillers (addon Stremio)

Bleach sans les fillers, suivi de Thousand-Year Blood War : 254 épisodes
(204 des 366 d'origine + 50).

Une saison par arc, numérotée sans trous ; le numéro d'origine est au début de
chaque résumé.

L'addon ne fournit aucun lien vidéo. Chaque épisode garde son identifiant IMDb,
donc Stremio cherche les sources dans les addons de streams déjà installés.

## Installer

Ouvre https://julienhem.github.io/bleach-sans-fillers/ et clique sur
« Install in Stremio », ou colle cette adresse dans la recherche d'addons :

```
https://julienhem.github.io/bleach-sans-fillers/docs/manifest.json
```

GitHub Pages publie la racine de la branche `main`. Ne change pas ce réglage :
les addons déjà installés avec cette adresse cesseraient de fonctionner.

## Lancer en local

Node 18 ou plus, aucune dépendance. `npm start`, puis
`http://127.0.0.1:7000/manifest.json` dans Stremio.

## Modifier la liste

Édite `fillers.mjs`, puis `npm run build`, `npm test`, et pousse sur `main`.

- Les épisodes mixtes (canon + filler) sont conservés.
- L'épisode 266 est conservé, bien qu'animefillerlist.com le classe filler.

Sources : animefillerlist.com (fillers), Cinemeta (titres, images), Anime-Lists (saisons).
