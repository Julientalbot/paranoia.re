# Social assets

Generated social-network assets for PARANOIA.

- Root PNG exports: `../logo.png`, `../logo-mark.png`, `../favicon.png`.
- `linkedin-profile.png` — 400x400 profile logo, generated from `logo-mark.svg`.
- `linkedin-cover.png` — 4200x700 LinkedIn Page cover.
- `linkedin-share.png` — 1200x627 LinkedIn shared-link image.
- `x-profile.png` — 400x400 X profile logo, generated from `logo-mark.svg`.
- `x-header.png` — 1500x500 English X profile header, retouched for the profile-photo safe area.
- `x-card.png` — 1200x600 X summary_large_image card.

Charte v4 (02/12/2026) : `partage.png` (1200×630, image Open Graph et X du site), `linkedin-share.png` et `x-card.png`, ainsi que `../favicon.*`, `../logo-mark.*` et `../logo.*`, sont générés en noir et blanc par `scripts/identite.mjs` (`PLAYWRIGHT_DIR=<node_modules> node scripts/identite.mjs`). Les autres fichiers de ce dossier (couvertures, profils, SVG) n'ont pas été refaits et portent encore l'ancienne charte (point cyan).
