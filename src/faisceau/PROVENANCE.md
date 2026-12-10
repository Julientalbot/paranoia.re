# Provenance du faisceau

Copie, sans modification, du module commun de la charte v4 :
`~/Documents/code/ecosystem/_assets/charte-v4-2026-12-02/fondations/faisceau/`
(`LIVRE.md` : version 1.0.0 du 02/12/2026 ; VERSION = '1.0.0').

- 02/12/2026 : première copie de `faisceau.mjs`, `faisceau.d.mts`, `faisceau.css`, `brancher.mjs` et, de `export/`,
  des 14 images `<motif>-bande-<clair|sombre>.svg` que `faisceau.css` référence (repli sans script).
  Les autres formats de `export/` (A4, 16:9, 9:16, x) servent à l'impression et aux réseaux : non copiés.
- 10/12/2026 (`fond-paranoia-5`, écart n° 1 de `alignement/ALIGNEMENT.md`) : `faisceau.mjs` et `faisceau.d.mts`
  recopiés depuis la source commune, telle que julientalbot.com la porte (`fond-final:src/lib/faisceau/`,
  mêmes empreintes que `fondations/faisceau/`). La copie du 02/12 était antérieure à la correction du trait :
  1 px CSS, soit 2 px physiques sur écran Retina ; la source trace un pixel physique (1 px CSS en 1×, 0,5 px en 2×).
  Les SVG produits par `faisceauSVG` (repli, images de partage de `scripts/identite.mjs`) sont identiques à l'octet
  avec les deux versions (7 motifs × 2 thèmes × 3 graines comparés). `faisceau.css` et `brancher.mjs` n'avaient
  pas bougé.

Ne pas modifier ces fichiers ici : corriger à la source, puis recopier. `scripts/check-charte.mjs` compare les
empreintes ci-dessous aux fichiers du dépôt (et à la source commune quand elle est présente sur la machine).

Empreintes SHA-256 de la copie en place :

```
371c452da4ac1b4bdf4954627acdd53fe0a3bd0635b293824640cee5ba948e80  brancher.mjs
8ecd372879993422e561b0cd20bd615afee1898ee56238544ed9fea0c6f13363  faisceau.css
3d22352cf464ad34005c047a73b5f17768063db800169d6b00d0b0f9b806e433  faisceau.d.mts
e912958fc4e582dde3241943b509cda75256ee148f38e4a59347ba1135ff8964  faisceau.mjs
```
