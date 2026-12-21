# Provenance du faisceau

Copie, sans modification, du module commun de la charte v4 :
`~/Documents/code/ecosystem/_assets/charte-v4-2026-12-02/fondations/faisceau/`
(`LIVRE.md` : version 1.1.0 du 22/12/2026 ; VERSION = '1.1.0').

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
- 22/12/2026 (`charte-v4-1`) : version 1.1.0, les quatre fichiers et les 16 images `<motif>-bande-*` (ruban compris, que
  `faisceau.css` référence). Le faisceau de tête sort du conteneur (`data-faisceau-debord="128"`) et se dissout sur les
  côtés ; celui du pied est à l'encre, 10 %.

Ne pas modifier ces fichiers ici : corriger à la source, puis recopier. `scripts/check-charte.mjs` compare les
empreintes ci-dessous aux fichiers du dépôt (et à la source commune quand elle est présente sur la machine).

Empreintes SHA-256 de la copie en place :

```
10577de5bea4dde5bb1659c09a7682b5e357c286c84348364284756df9ac056a  brancher.mjs
586017b0df61e8175389bb7e101e00240d17dc3e52deffac457ec6e319ad70e9  faisceau.css
7660083d115fb30c324481d9409347d64a4201a1647509eebe0a30c26bec8843  faisceau.d.mts
05766fdd53b5794ec8c72f81e4f0bb979eb1f152ae6772006aa0c87bd54cde5d  faisceau.mjs
```
