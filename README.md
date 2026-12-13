# paranoia.re

Site Astro autonome pour Paranoia, produit autour de la réduction d'exposition des données sensibles dans les prompts IA.

## Scripts

Node.js 22.23.4 ou ultérieur.

```bash
npm ci
npm run dev
npm run check
npm run build
npm run preview
npm run check:prod
```

## Structure

- `src/pages` : routes publiques Astro
- `src/layouts` : layout HTML, SEO et Analytics Vercel
- `src/components` : composants Astro et JS client minimal
- `src/styles` : tokens écosystème dupliqués et CSS produit
- `public` : logos et assets servis tels quels

`npm run check` enchaîne `astro check`, la construction, puis trois contrôles du site construit :
`check-charte` (couleurs, thème, mouvement, contenus ; navigateur avec `PLAYWRIGHT_DIR=<node_modules avec playwright>`),
`check-structure` (chaque page déclarée dans `scripts/structure/pages.mjs` avec le gabarit de spacexsi.com qu'elle suit,
ses blocs `data-section` dans l'ordre, sa tête et sa fin, comparés au squelette versionné
`scripts/structure/reference-spacexsi.json`) et `check-mutations` (essai par mutation : chaque contrôle doit échouer
quand on ajoute, retire ou déplace un bloc, ou qu'on défait un réglage de mouvement). Un bloc ajouté à une page se
déclare dans `scripts/structure/pages.mjs`, avec le bloc de la référence qu'il reprend ou la raison de son insertion.

## Contact

Canal primaire : formulaire sur `/#contact`, `/pilote#contact` et `/en#contact` → `POST /api/contact` → Resend.

Secours : `mailto:contact@ergonomia.re` (les webviews X/LinkedIn bloquent souvent le mailto).

Les libellés de la page et du mail proviennent de `src/lib/contact-labels.js`.
`form_attempt_pilote` compte les tentatives après validation, `form_submit_pilote` les réponses HTTP positives avec `ok: true` (acceptation par l’API, pas preuve de livraison). Ces événements ne contiennent aucun champ du formulaire. Ils sont désactivés avec `?test=1`.

Trois lignes : l'IA utilisée, les documents concernés, le métier (champs `champ1` à `champ3`, inchangés).

## Monitoring production

`npm run check:prod` controle la production sans creer de lead reel :

- `GET /` et `GET /pilote` exposent le formulaire et le mailto de secours ;
- `GET /rapports-incidents` doit retourner la page d'incidents.

Le workflow GitHub Actions `Monitor production` lance ce contrôle chaque lundi
à 7 h 30 UTC et peut être lancé manuellement. Il utilise uniquement `fetch` et
n'installe pas les dépendances du site.

## Claims

Ne pas revendiquer de certification publique, conformité garantie, absence de risque, traction chiffrée ou rareté artificielle sans preuve publiée. Les prompts originaux sont présentés comme non stockés côté Paranoia ; le support email et les incidents restent séparés.
