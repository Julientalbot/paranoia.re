# Social assets

Generated social-network assets for PARANOIA.

- Root PNG exports: `../logo.png`, `../logo-mark.png`, `../favicon.png`.
- `linkedin-profile.png` — 400x400 profile logo, generated from `logo-mark.svg`.
- `linkedin-cover.png` — 4200x700 LinkedIn Page cover.
- `linkedin-share.png` — 1200x627 LinkedIn shared-link image.
- `x-profile.png` — 400x400 X profile logo, generated from `logo-mark.svg`.
- `x-header.png` — 1500x500 English X profile header, retouched for the profile-photo safe area.
- `x-card.png` — 1200x600 X summary_large_image card.

Charte v4 (02/12 puis 03/12/2026) : tous les visuels sont générés par `scripts/identite.mjs`
(`PLAYWRIGHT_DIR=<node_modules> node scripts/identite.mjs`) : papier ou noir, logotype existant en noir ou blanc,
point compris (règle unique : le point prend la couleur du « P » ; tuile noire, P et point blancs ; tuile blanche,
P et point noirs), faisceau fixe du moteur commun (`src/faisceau/faisceau.mjs`). Chaque fichier v4 porte un nom
versionné, parce que `/social/*`, `/logo*` et `/favicon*` sont servis avec un cache immuable d'un an : un fichier
réécrit sous le même nom resterait ancien chez les visiteurs et dans les caches des réseaux.

| Ancien fichier (laissé en place) | Fichier v4 |
|---|---|
| `linkedin-cover.png` / `.svg` | `linkedin-cover-v5.png` / `.svg` (4200 × 700, noir) |
| `x-header.png` / `.svg` | `x-header-v5.png` / `.svg` (1500 × 500, noir, anglais) |
| `linkedin-profile.png`, `x-profile.png` | `linkedin-profile-v5.png`, `x-profile-v5.png` (400 × 400) |
| `linkedin-share.png` / `.svg` | `linkedin-share-v5.png` / `.svg` (1200 × 627, papier) |
| `x-card.png` / `.svg` | `x-card-v5.png` / `.svg` (1200 × 600, papier) |
| `../favicon.*`, `../logo-mark.*`, `../logo.*` | `../favicon-v5.*`, `../logo-mark-v5.*`, `../logo-v5.*` |

`partage-v2.png` (1200 × 630, image Open Graph et X des pages) porte l'accroche du 09/12 ; `partage.png`, publié le 07/12
avec l'ancienne accroche, reste en place sous son nom (même règle de cache).
Les pages citent `favicon-v5.svg` / `favicon-v5.png` et, depuis le 22/12 (charte v4.1), `social/partage-v6.png` ou
`social/partage-en-v6.png`, régénérées seules par `SEULEMENT=partage node scripts/identite.mjs`. Les couvertures et profils se
téléversent à la main sur LinkedIn et X.
