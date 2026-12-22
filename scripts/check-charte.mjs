// Contrôle de la charte v4 sur le site construit (dist/). Branché dans `npm run check`.
// 1. CSS construit : aucune couleur hors de la palette v4 (donc aucune de l'ancienne charte),
//    aucun border-radius non nul, aucune ombre, jetons --v4-* présents avec les valeurs de tokens.css
//    (et, si le fichier source commun est présent sur la machine, mêmes valeurs que lui).
// 2. Thème : script bloquant dans <head> avant toute feuille (pas d'éclair), exécuté ici dans un bac
//    à sable (appareil / clair / sombre retenus) ; bascule à une icône dans le pied, plus dans l'en-tête ;
//    thème sombre par l'appareil et par l'attribut forcé.
// 3. Mouvement : règle prefers-reduced-motion qui fige tout ; aucun bouton de pause (la référence n'en a pas) ;
//    aucune @keyframes dans le CSS du site ; moteur du faisceau identique à la source commune (empreintes).
// 4. Contenus que check:prod vérifie en ligne (mêmes extraits), ici sur le build local.
// 5. Facultatif (PLAYWRIGHT_DIR=<node_modules contenant playwright>) : vrai navigateur — clic sur la
//    bascule, retenue après rechargement, consoles figées à 100 % en mouvement réduit ; faisceau : trait d'un pixel
//    physique en 2×, figé en mouvement réduit, arrêté hors écran.
import { MOTS_INTERDITS, verifierPage } from './contenu-public.mjs';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import http from 'node:http';
import os from 'node:os';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(racine, 'dist');
const echecs = [];
let controles = 0;
const verifier = (ok, message) => { controles++; if (!ok) echecs.push(message); };

if (!fs.existsSync(dist)) { console.error('check-charte : dist/ absent, lancer astro build avant.'); process.exit(1); }
const marcher = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? marcher(path.join(d, e.name)) : [path.join(d, e.name)]));
const fichiers = marcher(dist);
const css = fichiers.filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const html = Object.fromEntries(fichiers.filter((f) => f.endsWith('.html')).map((f) => [path.relative(dist, f), fs.readFileSync(f, 'utf8')]));

// ---------- 1. Couleurs, formes, jetons ----------
const normaliser = (c) => {
  c = c.toLowerCase().trim();
  let m = c.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join('');
    const a = h.length === 8 ? Math.round((parseInt(h.slice(6), 16) / 255) * 100) / 100 : 1;
    return `${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a}`;
  }
  m = c.match(/^rgba?\((.*)\)$/);
  if (m) {
    const n = m[1].split(/[\s,/]+/).filter(Boolean);
    const a = n[3] === undefined ? 1 : n[3].endsWith('%') ? parseFloat(n[3]) / 100 : parseFloat(n[3]);
    return `${+n[0]},${+n[1]},${+n[2]},${Math.round(a * 100) / 100}`;
  }
  return c;
};
const couleursDe = (texte) => [...texte.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g)].map((m) => m[0]);

const tokensSrc = fs.readFileSync(path.join(racine, 'src/styles/tokens.css'), 'utf8');
const palette = new Set(couleursDe(tokensSrc).map(normaliser));
palette.add(normaliser('#ffffff')); palette.add(normaliser('#000000'));
const ANCIENNE = { '#9fe8ff': 'cyan PARANOIA', '#0891b2': 'cyan décidé', '#ff6308': 'orange', '#f9f8f6': 'ivoire', '#478fd1': 'bleu du quadrillage', '#5b47d1': 'violet du quadrillage', '#37d67a': 'vert d’état', '#ff675f': 'rouge d’état', '#d5d9e2': 'filet v3', '#050505': 'noir du logo v3', '#f8f7f4': 'carte ergonomia' };
// Le CSS du faisceau (module commun, copié tel quel) n'apporte pas de couleur ; on contrôle tout le CSS.
for (const c of new Set(couleursDe(css))) {
  const n = normaliser(c);
  const ancien = Object.entries(ANCIENNE).find(([k]) => normaliser(k) === n);
  verifier(!ancien, `couleur de l’ancienne charte dans le CSS construit : ${c} (${ancien?.[1]})`);
  verifier(palette.has(n), `couleur hors palette v4 dans le CSS construit : ${c}`);
}
for (const m of css.matchAll(/border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;}]+)/g)) {
  const v = m[1].trim();
  verifier(/^(0|0px|var\(--v4-rayon\))$/.test(v), `border-radius non nul : ${m[0]}`);
}
for (const m of css.matchAll(/box-shadow\s*:\s*([^;}]+)/g)) verifier(m[1].trim() === 'none', `ombre dans le CSS : ${m[0]}`);
verifier(/@media screen and \(scripting:\s*enabled\)\s*\{\s*\.faisceau\[data-faisceau\]\[data-faisceau\]\s*\{\s*--faisceau-image-clair:\s*none;\s*--faisceau-image-sombre:\s*none;?\s*\}/.test(css), 'faisceau : image de repli à réserver au cas sans script');
// Tableau comparatif aux mesures de la référence (COMPOSANTS.md l. 33) : filets 10 % / 25 %, colonne retenue
// sur fond de carte avec barre cobalt de 2 px, cellules à 60 %, conteneur qui défile.
verifier(/\.tableau tr\s*\{\s*border-bottom:\s*1px solid var\(--v4-filet-tableau\)/.test(css) && /\.tableau tbody tr:first-child\s*\{\s*border-top:\s*1px solid var\(--v4-filet-tableau-fort\)/.test(css) && /\.tableau thead \.est-retenue::?before\s*\{[^}]*height:\s*2px;\s*background:\s*var\(--v4-cobalt\)/.test(css) && /\.tableau-defile\s*\{\s*overflow-x:\s*auto/.test(css), 'tableau comparatif : mesures de la référence attendues');
verifier(!/@keyframes/.test(css), 'une @keyframes reste dans le CSS (aucune animation décorative attendue)');

const jetons = [...tokensSrc.split(/:root\[data-theme="dark"\]/)[0].matchAll(/(--v4-[\w-]+)\s*:\s*([^;]+);/g)];
verifier(jetons.length >= 50, `jetons --v4-* trop peu nombreux dans tokens.css (${jetons.length})`);
for (const [, nom, valeur] of jetons) {
  const re = new RegExp(`${nom}:\\s*${valeur.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*')}`);
  verifier(re.test(css.replace(/\s+/g, ' ')) || css.includes(`${nom}:`), `jeton absent du CSS construit : ${nom}`);
}
const source = process.env.JETONS_V4 || path.join(os.homedir(), 'Documents/code/ecosystem/_assets/charte-v4-2026-12-02/fondations/jetons-v4.css');
let derive = 'source commune absente : dérive non contrôlée';
if (fs.existsSync(source)) {
  const src = fs.readFileSync(source, 'utf8');
  const blocs = (t) => { const [clair, sombre] = t.split(/\.dark,\s*\[data-theme="dark"\]\s*\{|:root\[data-theme="dark"\]\s*\{/); return [clair, sombre || '']; };
  const lire = (t) => Object.fromEntries([...t.matchAll(/(--v4-[\w-]+)\s*:\s*([^;]+);/g)].map(([, n, v]) => [n, v.replace(/\s+/g, ' ').trim()]));
  const [sc, ss] = blocs(src).map(lire); const [lc, ls] = blocs(tokensSrc).map(lire);
  let ecarts = 0;
  for (const [n, v] of Object.entries(sc)) {
    if (n === '--v4-police' || n === '--v4-police-mono') continue; // écart voulu : nom de famille auto-hébergé en tête
    if (lc[n] !== v) { ecarts++; echecs.push(`dérive de jeton (clair) ${n} : source « ${v} », site « ${lc[n]} »`); }
  }
  for (const [n, v] of Object.entries(ss)) if (ls[n] !== v) { ecarts++; echecs.push(`dérive de jeton (sombre) ${n} : source « ${v} », site « ${ls[n]} »`); }
  controles++;
  derive = `${Object.keys(sc).length + Object.keys(ss).length} jetons comparés à la source commune, ${ecarts} écart`;
}

// Faisceau : copie du moteur commun (écart n° 1 de l'alignement du 10/12/2026). Les empreintes de
// src/faisceau/PROVENANCE.md sont celles des fichiers du dépôt ; si la source commune est sur la machine, mêmes
// empreintes qu'elle. Le moteur trace un pixel physique (0,5 px CSS en 2×) : la copie du 02/12 traçait 1 px CSS.
const sha256 = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const provenance = fs.readFileSync(path.join(racine, 'src/faisceau/PROVENANCE.md'), 'utf8');
const empreintes = [...provenance.matchAll(/^([0-9a-f]{64}) {2}(\S+)$/gm)].map(([, h, f]) => [f, h]);
verifier(empreintes.length === 4, `faisceau : 4 empreintes attendues dans PROVENANCE.md (${empreintes.length})`);
for (const [f, h] of empreintes) verifier(sha256(path.join(racine, 'src/faisceau', f)) === h, `faisceau : src/faisceau/${f} ne correspond plus à son empreinte de PROVENANCE.md`);
const moteur = fs.readFileSync(path.join(racine, 'src/faisceau/faisceau.mjs'), 'utf8');
verifier(/const ep = epaisseur \?\? REGLAGES\.epaisseur \/ echelle/.test(moteur) && /c\.lineWidth = ep\b/.test(moteur), 'faisceau : le moteur doit tracer un pixel physique (epaisseur / echelle), copie antérieure à la source');
const sourceFaisceau = process.env.FAISCEAU_SOURCE || path.join(os.homedir(), 'Documents/code/ecosystem/_assets/charte-v4-2026-12-02/fondations/faisceau');
let faisceauSource = 'source commune du faisceau absente : empreintes du dépôt seules';
if (fs.existsSync(path.join(sourceFaisceau, 'faisceau.mjs'))) {
  try {
    let pareil = true;
    for (const [f, h] of empreintes) { const ok = sha256(path.join(sourceFaisceau, f)) === h; pareil &&= ok; verifier(ok, `faisceau : src/faisceau/${f} diffère de la source commune (${sourceFaisceau})`); }
    faisceauSource = pareil ? 'faisceau identique à la source commune' : 'faisceau différent de la source commune';
  } catch (e) { faisceauSource = `source commune du faisceau illisible (${e.code || e.message}) : empreintes du dépôt seules`; }
}

// Visuels v4 présents (générés par scripts/identite.mjs), sans le cyan de l'ancienne charte.
for (const f of ['favicon-v5.svg', 'favicon-v5.png', 'logo-mark-v5.svg', 'logo-v5.svg', 'social/partage-v6.png', 'social/partage-en-v6.png', 'social/partage-v3.png', 'social/partage-v4.png', 'social/partage-en-v4.png', 'social/partage-v5.png', 'social/partage-en-v5.png', 'social/linkedin-cover-v4.png', 'social/linkedin-cover-v4.svg', 'social/x-header-v4.png', 'social/x-header-v4.svg', 'social/linkedin-profile-v5.png', 'social/x-profile-v5.png', 'social/linkedin-share-v4.png', 'social/linkedin-share-v4.svg', 'social/x-card-v4.png', 'social/x-card-v4.svg', 'social/linkedin-cover-v5.png', 'social/linkedin-cover-v5.svg', 'social/x-header-v5.png', 'social/x-header-v5.svg', 'social/linkedin-share-v5.png', 'social/linkedin-share-v5.svg', 'social/x-card-v5.png', 'social/x-card-v5.svg']) {
  const chemin = path.join(dist, f);
  verifier(fs.existsSync(chemin), `visuel v4 absent du build : ${f}`);
  if (f.endsWith('.svg') && fs.existsSync(chemin)) verifier(!/9fe8ff|0891b2/i.test(fs.readFileSync(chemin, 'utf8')), `${f} : cyan de l’ancienne charte`);
}

// Logotype PARANOIA, règle unique : le point prend la couleur du « P » (jamais de couleur, jamais supprimé).
for (const f of ['favicon-v5.svg', 'logo-mark-v5.svg', 'favicon.svg', 'logo-mark.svg']) {
  const t = fs.existsSync(path.join(dist, f)) ? fs.readFileSync(path.join(dist, f), 'utf8') : '';
  const lettre = (t.match(/<text[^>]*fill="([^"]+)"/) || [])[1];
  verifier(Boolean(lettre) && new RegExp(`<circle[^>]*fill="${lettre}"`).test(t), `${f} : point du logotype absent ou d’une autre couleur que le P`);
  verifier(/<rect[^>]*fill="#ffffff"/.test(t), `${f} : carré clair attendu (décision du 22/12/2026)`);
}
for (const [p, h] of Object.entries(html)) if (/class="marque__logo"/.test(h)) verifier(/class="marque__logo"[^>]*>[\s\S]*?<circle cx="96" cy="89" r="11" fill="currentColor"/.test(h) && /class="marque__logo"[^>]*>\s*<rect[^>]*fill="var\(--v4-bandeau\)"/.test(h), `${p} : carré du logotype pas clair, ou point du logotype absent ou d’une autre couleur que le P`);

// ---------- 2. Thème ----------
const PAGES = ['index.html', 'en/index.html', 'pilote/index.html', 'rapports-incidents/index.html', 'mentions-legales/index.html', '404.html'];
// Pages fusionnées le 09/12 (passe de fond, décision D3) : plus construites, redirigées en 308 par vercel.json,
// plus liées par aucune page (en-tête, pied, corps).
const FUSIONNEES = { '/cas-usages': '/', '/securite': '/rapports-incidents', '/confidentialite-prompts-ia': '/rapports-incidents' };
const vercel = JSON.parse(fs.readFileSync(path.join(racine, 'vercel.json'), 'utf8'));
for (const [ancienne, cible] of Object.entries(FUSIONNEES)) {
  verifier(!html[ancienne.slice(1) + '/index.html'], `page fusionnée encore construite : ${ancienne}`);
  for (const source of [ancienne, ancienne + '/']) {
    const r = (vercel.redirects || []).find((x) => x.source === source);
    verifier(r && r.destination === cible && r.permanent === true, `vercel.json : ${source} doit rediriger en 308 vers ${cible}`);
  }
  for (const [p, h] of Object.entries(html)) verifier(!new RegExp(`href="${ancienne}[/"#?]`).test(h), `${p} : lien vers la page fusionnée ${ancienne}`);
}
for (const p of PAGES) {
  const h = html[p];
  verifier(Boolean(h), `page absente du build : ${p}`);
  if (!h) continue;
  const tete = h.slice(0, h.indexOf('</head>'));
  const iScript = tete.indexOf('src="/js/theme-v4-2.js"');
  const iCss = tete.search(/<link[^>]+rel="stylesheet"|<style/);
  verifier(iScript > -1 && (iCss === -1 || iScript < iCss), `${p} : le script de thème doit être dans <head> avant les feuilles de style`);
  verifier(!/<script[^>]+src="\/js\/theme-v4-2\.js"[^>]*(defer|async)/.test(tete), `${p} : le script de thème ne doit être ni defer ni async`);
  verifier(/name="theme-color" content="#f4f5f6" media="\(prefers-color-scheme: light\)"/.test(tete) && /name="theme-color" content="#000000" media="\(prefers-color-scheme: dark\)"/.test(tete), `${p} : theme-color clair et sombre attendus`);
  const entete = h.match(/<header\b[\s\S]*?<\/header>/)?.[0] || '';
  const pied = h.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] || '';
  verifier(!/data-theme-(toggle|choice)/.test(entete), `${p} : la bascule de thème ne doit plus être dans l’en-tête`);
  // Bascule à une icône (comme la référence) : un seul bouton, caché sans script, libellé qui dit l'action.
  const en = /<html lang="en"/.test(h);
  const bascule = pied.match(/<button class="bascule" type="button" data-theme-toggle aria-label="([^"]+)" data-vers-sombre="([^"]+)" data-vers-clair="([^"]+)" hidden[^>]*>([\s\S]*?)<\/button>/);
  verifier(Boolean(bascule), `${p} : bascule de thème à une icône absente du pied (ou visible sans script)`);
  verifier(!/data-theme-choice/.test(h) && (h.replace(/<script[\s\S]*?<\/script>/g, '').match(/data-theme-toggle/g) || []).length === 1, `${p} : sélecteur de thème à plusieurs choix encore présent`);
  if (bascule) {
    verifier(bascule[2] === (en ? 'Switch to dark theme' : 'Passer au thème sombre') && bascule[3] === (en ? 'Switch to light theme' : 'Passer au thème clair') && bascule[1] === bascule[2], `${p} : libellés de la bascule (${bascule[1]})`);
    verifier(/class="bascule__lune"/.test(bascule[4]) && /class="bascule__soleil"/.test(bascule[4]), `${p} : icônes lune et soleil absentes`);
  }
  // Pas de bouton de pause : la référence n'en a pas (rectificatif de Julien du 03/12). Le pied n'a qu'une icône.
  verifier(!/data-motion|Mettre les animations en pause|Pause animations|paranoia-motion/.test(h), `${p} : bouton ou mémoire de pause des animations encore présent`);
  // Pas de lien d'évitement : absent des 13 relevés DOM de la référence (dom/*.txt).
  verifier(!/lien-evitement|Aller au contenu|Skip to content/.test(h), `${p} : lien « Aller au contenu » encore présent`);
  verifier(!/trois points|xo-trace-demo-dots/.test(h), `${p} : pastilles de fenêtre encore présentes`);
  // Visuels sous un nom versionné (cache immuable d'un an sur /favicon*, /logo*, /social/*).
  // Image de partage versionnée dans la langue de la page.
  const partage = `https://paranoia.re/social/partage${p === 'en/index.html' ? '-en' : ''}-v6.png`;
  verifier(tete.includes(`property="og:image" content="${partage}"`) && tete.includes(`name="twitter:image" content="${partage}"`), `${p} : image de partage attendue ${partage}`);
  verifier(/<link rel="icon" href="\/favicon-v5\.svg"/.test(tete) && /<link rel="apple-touch-icon" href="\/favicon-v5\.png"/.test(tete) && !/href="\/favicon\.(svg|png)"/.test(tete), `${p} : favicon v5 (nom versionné) attendu`);
}
const plat = css.replace(/\s+/g, '');
verifier(/:root\[data-theme=["']?dark["']?\]\{[^}]*--v4-fond:#000/.test(plat), 'thème sombre forcé ([data-theme=dark]) absent du CSS');
verifier(/@media\(prefers-color-scheme:dark\)\{:root:not\(\[data-theme=["']?light["']?\]\)\{[^}]*--v4-fond:#000/.test(plat), 'thème sombre de l’appareil absent du CSS');
verifier(/:root\{[^}]*--v4-fond:#f4f5f6/.test(plat), 'thème clair par défaut absent du CSS');
verifier(/\.bascule\{[^}]*width:16px;height:16px/.test(plat), 'bascule de thème : bouton de 16 px attendu');
// Jetons du 03/12 employés là où le premier passage avait écrit des valeurs en dur.
verifier(/\.entete__barre:+after\{[^}]*background:var\(--v4-filet-entete\)/.test(plat), 'en-tête : filet --v4-filet-entete attendu');
verifier(/\.panneau\{[^}]*--v4-doux:var\(--v4-doux-panneau\);--v4-doux-survol:var\(--v4-doux-panneau-survol\)/.test(plat), 'panneau : bouton doux --v4-doux-panneau attendu');
// v4.1 (22/12) : un seul bandeau par page, le chapeau du héros ; aucun sur une carte, une tuile ou un panneau, aucune
// règle qui en prévoie un. Page légale : pas de bandeau, comme /legal/privacy-policy.
verifier(!/\.(panneau|tuile|carte)[^{},]*\.bandeau/.test(css), 'CSS : bandeau prévu sur une carte, une tuile ou un panneau (réservé au chapeau du héros)');
for (const p of PAGES) {
  const h = html[p] || '';
  const bandeaux = [...h.matchAll(/<(\w+)[^>]*class="([^"]*\bbandeau\b[^"]*)"/g)].map((m) => m[2]);
  const heros = h.match(/<section class="heros[\s\S]*?<\/section>/)?.[0] || '';
  const attendu = p === 'mentions-legales/index.html' ? [] : ['chapeau bandeau'];
  verifier(JSON.stringify(bandeaux) === JSON.stringify(attendu) && (heros.match(/\bbandeau\b/g) || []).length === attendu.length, `${p} : bandeau attendu sur le seul chapeau du héros (${attendu.length}), vu ${bandeaux.length} [${bandeaux.join(' ; ')}]`);
  // Carrés de 16 px (sur-titres cobalt, têtes de tuile noires) : jamais vides, un pictogramme au trait dans chacun.
  const carres = (h.match(/class="(tuile|surtitre)__carre"/g) || []).length;
  const pictos = (h.match(/class="(tuile|surtitre)__carre"[^>]*>\s*<svg class="picto"[^>]*>\s*<path d="M[^"]+"/g) || []).length;
  verifier(carres === pictos, `${p} : ${carres - pictos} carré(s) de tête sans pictogramme`);
}
// Poids optique : jetons 450 / 475 (dérive contrôlée plus haut) et interlettrages posés sur leurs rôles ; plus de police
// 14 ou 12 écrite en 500 à côté des jetons.
const regle = (sel, decl) => new RegExp(`(^|[},])${sel}\\{[^}]*${decl}`).test(plat);
verifier(regle('body', 'letter-spacing:var\\(--v4-vitrine-interlettrage\\)') && regle('\\.titre', 'letter-spacing:var\\(--v4-titre-interlettrage\\)') && regle('\\.chapeau', 'letter-spacing:var\\(--v4-titre-carte-interlettrage\\)') && regle('\\.titre-carte', 'letter-spacing:var\\(--v4-titre-carte-interlettrage\\)'), 'poids optique : interlettrages de la charte v4.1 attendus sur body, .titre, .chapeau et .titre-carte');
verifier(!/font:500/.test(plat), 'poids optique : une police est encore écrite en 500 hors des jetons');
// Filet de l'en-tête : invisible en haut de page, visible dès le défilement, fondu de 200 ms.
verifier(/\.entete__barre:+after\{[^}]*opacity:0;transition:opacityvar\(--v4-duree-menu\)var\(--v4-courbe-entete\)/.test(plat) && /\.entete\[data-defile\]\.entete__barre:+after\{opacity:1\}/.test(plat), 'en-tête : filet à l’opacité 0 en haut de page et 1 au défilement (200 ms) attendu');
// Listes à coches : case sur la première ligne, interligne du texte (14/24).
verifier(/\.cochesli\{[^}]*align-items:flex-start;[^}]*font:var\(--v4-vitrine\)/.test(plat), 'listes à coches : case sur la première ligne et texte 14/24 attendus');
// En-têtes de tableau alignés comme leurs cellules.
verifier(/\.tableautheadth\{[^}]*text-align:left/.test(plat) && !/\.tableau[^{}]*\{[^}]*text-align:center/.test(plat), 'tableau : en-têtes à gauche, comme les cellules, attendus');
verifier(/\.console__commande\{[^}]*background:var\(--v4-code\)/.test(plat), 'console : barre de commande --v4-code attendue');

const themeJs = fs.readFileSync(path.join(racine, 'public/js/theme-v4-2.js'), 'utf8');
const executer = (stocke) => {
  const attrs = {}; const dataset = {};
  const document = { documentElement: { dataset, setAttribute: (k, v) => { attrs[k] = v; } } };
  const localStorage = { getItem: (k) => stocke[k] ?? null };
  vm.runInNewContext(themeJs, { document, window: { localStorage } });
  return { theme: dataset.theme, motion: dataset.motion, pause: 'data-motion-paused' in attrs };
};
verifier(executer({}).theme === undefined, 'thème : sans choix retenu, l’appareil doit décider (pas de data-theme)');
verifier(executer({ 'ecosystem-theme': 'dark' }).theme === 'dark', 'thème : « sombre » retenu non appliqué avant rendu');
verifier(executer({ 'ecosystem-theme': 'light' }).theme === 'light', 'thème : « clair » retenu non appliqué avant rendu');
verifier(executer({ 'ecosystem-theme': 'violet' }).theme === undefined, 'thème : valeur inconnue acceptée');
const p = executer({ 'paranoia-motion': 'paused' });
verifier(p.motion === undefined && !p.pause, 'mouvement : plus aucune pause retenue ne doit être appliquée (pas de bouton de pause)');
verifier(!/data-motion|paranoia-motion/.test(themeJs), 'script de thème : reste de la pause des animations');

// ---------- 3. Mouvement ----------
// Faisceau de tête (écart n° 2) : un par page dont le gabarit de la référence en porte un, avec le motif de ce
// gabarit (hub-2/CADRE.md § 8 ; motifs par gabarit de julientalbot.com : /enterprise → rangees ; /safety, absent de
// mouvement.json, porte sur sa capture un faisceau de fils qui convergent en bande vers la droite, le dessin de
// rangees). /contact-sales et les textes légaux n'en ont pas ; la 404 n'a pas de gabarit de référence.
const FAISCEAU_TETE = {
  'index.html': 'rangees', // /enterprise
  'en/index.html': 'rangees', // /enterprise (forme courte)
  'rapports-incidents/index.html': 'rangees', // /safety
  'pilote/index.html': null, // /contact-sales : pas de faisceau de tête
  'mentions-legales/index.html': null, // /legal/privacy-policy
  '404.html': null,
};
for (const p of PAGES) {
  const h = html[p] || '';
  const main = h.match(/<main\b[\s\S]*?<\/main>/)?.[0] || '';
  const tete = [...main.matchAll(/<div class="faisceau"[^>]*data-faisceau="([^"]*)"([^>]*)>/g)].filter((m) => !/data-faisceau-variante=/.test(m[2])).map((m) => m[1]);
  const attendu = FAISCEAU_TETE[p];
  verifier(p in FAISCEAU_TETE, `${p} : page sans déclaration de faisceau de tête`);
  verifier(JSON.stringify(tete) === JSON.stringify(attendu ? [attendu] : []), `${p} : faisceau de tête attendu ${attendu || 'aucun'}, vu ${tete.join(', ') || 'aucun'}`);
  verifier(!attendu || /data-faisceau="[^"]*"[^>]*data-faisceau-debord="128"/.test(main), `${p} : le faisceau de tête doit déborder du conteneur (data-faisceau-debord="128")`);
  verifier(/<footer\b[\s\S]*?data-faisceau="[^"]*"[^>]*data-faisceau-variante="pied"/.test(h), `${p} : faisceau du pied absent`);
}
verifier(/@media\(prefers-reduced-motion:reduce\)\{[^@]*transition-duration:0s!important/.test(plat), 'mouvement réduit : transitions non coupées');
// Consoles et avant / après : texte posé d'emblée (aucune entrée animée du texte, comme la référence).
verifier(!/data-anime|console__ligne[^{]*\{[^}]*opacity:0|avant-apres__bloc[^{]*\{[^}]*opacity:0/.test(plat), 'consoles : plus aucune apparition animée des lignes attendue');
for (const p of PAGES) if (html[p]) verifier(!/data-etapes=|data-anime/.test(html[p]), `${p} : console encore déroulée par script`);
verifier(!/data-motion/.test(plat), 'CSS : règles de pause des animations encore présentes');
for (const m of css.matchAll(/transition\s*:\s*([^;}]+)/g)) for (const part of m[1].split(',')) {
  verifier(/var\(--v4-courbe(-lien|-sortie|-entete)?\)/.test(part), `transition hors courbes de la référence : ${part.trim()}`);
  verifier(/var\(--v4-duree-(bouton|menu|menu-mobile|apparition|appui)\)/.test(part), `transition hors durées de la référence : ${part.trim()}`);
}
// Flèche des boutons (écart n° 4) : la pointe avance de 3 px, la hampe passe de l'échelle 0 à 1 et du fondu à
// l'opacité pleine, 150 ms, courbe (0, 0, 0.2, 1), comme la référence (chevron-devient-fleche) ; repos inchangé.
const cssPlat = css.replace(/\s*([{};:,>])\s*/g, '$1').replace(/\s+/g, ' ');
verifier(/\.bouton:hover \.bouton__chevron \.pointe,\.bouton:focus-visible \.bouton__chevron \.pointe\{transform:translate(X)?\(3px\)\}/.test(cssPlat), 'flèche des boutons : la pointe doit avancer de 3 px au survol et au focus');
verifier(/\.bouton__chevron \.fut\{opacity:0;transform:scaleX\(0\);transform-box:fill-box;transform-origin:left( center)?;transition:opacity var\(--v4-duree-bouton\) var\(--v4-courbe-sortie\),transform var\(--v4-duree-bouton\) var\(--v4-courbe-sortie\)\}/.test(cssPlat), 'flèche des boutons : hampe à l’échelle 0 au repos, transition d’opacité et d’échelle 150 ms (0, 0, 0.2, 1)');
verifier(/\.bouton__chevron \.pointe\{transition:transform var\(--v4-duree-bouton\) var\(--v4-courbe-sortie\)\}/.test(cssPlat), 'flèche des boutons : pointe en 150 ms (0, 0, 0.2, 1)');
for (const p of PAGES) for (const m of (html[p] || '').matchAll(/<svg class="bouton__chevron"[^>]*>([\s\S]*?)<\/svg>/g)) verifier(/<path class="fut" d="M6 8h6\.5"\s*\/?>(<\/path>)?\s*<path class="pointe" d="M7 4\.5 10\.5 8 7 11\.5"/.test(m[1]), `${p} : dessin du chevron inattendu (${m[1].slice(0, 90)})`);
// Menu du téléphone (écart n° 3) : il s'ouvre comme celui de la référence, fondu et descente de 8 px, 250 ms, courbe
// (0, 0, 0.2, 1) ; départ posé par @starting-style, sans @keyframes ; mouvement réduit : coupé par la règle générale.
verifier(/--v4-duree-menu-mobile:(250ms|0?\.25s)[;}]/.test(plat), 'menu du téléphone : jeton --v4-duree-menu-mobile à 250 ms attendu');
verifier(/\.menu-mobile:not\(\[hidden\]\)\{[^}]*opacity:1;translate:0 0;transition:opacity var\(--v4-duree-menu-mobile\) var\(--v4-courbe-sortie\),translate var\(--v4-duree-menu-mobile\) var\(--v4-courbe-sortie\)/.test(css.replace(/\s*([{};:,])\s*/g, '$1').replace(/\s+/g, ' ')), 'menu du téléphone : transition d’opacité et de translation sur --v4-duree-menu-mobile et --v4-courbe-sortie attendue');
verifier(/@starting-style\{\.menu-mobile:not\(\[hidden\]\)\{opacity:0;translate:0 -8px\}\}/.test(css.replace(/\s*([{};:,])\s*/g, '$1').replace(/;}/g, '}').replace(/\s+/g, ' ')), 'menu du téléphone : état de départ @starting-style (opacité 0, −8 px) attendu');

// ---------- 4. Contenus (mêmes extraits que scripts/check-production.mjs) ----------
const attendus = {
  'index.html': ['mailto:contact@ergonomia.re', 'Retirer les noms de vos clients', 'id="concrete"', 'xo-form-contact', 'href="#contact"', 'id="contact"'],
  'en/index.html': ['psychiatric term', 'Write to Julien Talbot', 'mailto:contact@ergonomia.re', 'xo-form-contact'],
  'rapports-incidents/index.html': ['ransparence', 'Sentry'],
  'pilote/index.html': ['Des essais sont prévus sur les postes des cabinets', 'mailto:contact@ergonomia.re', 'xo-form-contact', 'id="contact"'],
  'mentions-legales/index.html': ['Mentions légales', '935 284 448', 'mailto:contact@ergonomia.re'],
};
for (const [pg, extraits] of Object.entries(attendus)) {
  const h = html[pg] || '';
  const pied = h.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] || '';
  for (const e of extraits) verifier(h.includes(e), `${pg} : extrait attendu absent « ${e} »`);
  for (const l of ['mailto:contact@ergonomia.re', 'https://ergonomia.re/', 'https://talaria.re/', pg === 'en/index.html' ? '/en#contact' : pg === 'index.html' ? 'href="#contact"' : '/pilote#contact']) verifier(pied.includes(l), `${pg} : lien de pied absent ${l}`);
  verifier(/href="tel:\+262/.test(pied), `${pg} : téléphone absent du pied`);
}
verifier(/name="robots" content="noindex/.test(html['404.html'] || ''), '404 : noindex attendu');
// Accueils : l’indice reste visible dans les deux textes, avant toute décision d’envoi.
for (const [page, titre, indice, consignes] of [
  ['index.html', 'Retirer les noms de vos clients d’un texte avant de l’envoyer à une IA.', 'le seul garage de la commune', ['dossier fictif', 'résultat d’essai', 'Retirez', 'ne l’envoyez pas', 'essais sont prévus']],
  ['en/index.html', 'Remove your clients’ names from a text before sending it to an AI.', 'the only garage in town', ['fictional', 'trial result', 'Remove the phrase', 'do not send it', 'Trials are planned']],
]) {
  const h = html[page] || '';
  verifier(h.match(/<h1\b[^>]*>(.*?)<\/h1>/)?.[1] === titre, `${page} : titre public attendu`);
  const blocs = [...h.matchAll(/<p[^>]*data-avant-apres-bloc[^>]*>(.*?)<\/p>/g)].map(m => m[1]);
  verifier(blocs.length === 2 && blocs.every(b => b.includes(indice)) && blocs[0].includes('Maya Hoarau') && !blocs[1].includes('Hoarau') && blocs[1].includes('['), `${page} : nom remplacé mais indice conservé dans les deux textes attendu`);
  const main = h.match(/<main\b[\s\S]*?<\/main>/)?.[0] || '';
  for (const mot of consignes) verifier(main.includes(mot), `${page} : consigne ou statut absent : ${mot}`);
}
verifier(html['pilote/index.html'].includes('essais sont prévus'), 'pilote : essais prévus attendus');
const interdit = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8').match(MOTS_INTERDITS);
verifier(!interdit, `llms.txt : mot interdit « ${interdit?.[0]} »`);
for (const p of PAGES) verifierPage(p, html[p] || '', verifier);
// Menu de l'en-tête (CADRE.md § 8, point 7) : seules les pages d'un autre lecteur (test a), ici /rapports-incidents.
for (const p of PAGES) {
  const entete = (html[p] || '').match(/<header\b[\s\S]*?<\/header>/)?.[0] || '';
  for (const classe of ['nav', 'menu-mobile']) {
    const nav = entete.match(new RegExp(`<nav class="${classe === 'nav' ? 'nav' : 'conteneur'}"[^>]*>([\\s\\S]*?)</nav>`))?.[1] || '';
    const liens = [...nav.matchAll(/<a\b(?![^>]*class="bouton)[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    verifier(JSON.stringify(liens) === JSON.stringify(['/rapports-incidents']), `${p} : menu (${classe}) attendu réduit à /rapports-incidents, vu ${liens.join(', ') || 'rien'}`);
  }
}
// ---------- 5. Navigateur (facultatif) ----------
// Pages à faisceau de tête (gabarit de la référence qui en porte un, table FAISCEAU_TETE).
const PAGES_FAISCEAU_TETE = Object.entries(FAISCEAU_TETE).filter(([, m]) => m).map(([p]) => '/' + p.replace(/index\.html$/, '').replace(/\/$/, ''));
let navigateur = 'non lancé (définir PLAYWRIGHT_DIR pour l’activer)';
if (process.env.PLAYWRIGHT_DIR) {
  const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR, 'x.js'))('playwright');
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
  const serveur = http.createServer((req, res) => {
    let f = path.join(dist, decodeURIComponent(req.url.split('?')[0]));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => serveur.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${serveur.address().port}`;
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  try {
    // Aucun appel au service : erreur applicative, puis succès, sur chaque formulaire local.
    for (const route of ['/', '/en', '/pilote']) {
      const pg = await b.newPage();
      let attempts = 0;
      await pg.addInitScript(() => {
        window.mesures = [];
        window.va = (type, event) => { if (type === 'event') window.mesures.push(event.name); };
      });
      await pg.route('**/*', r => {
        if (r.request().url() === base + '/api/contact') return r.fulfill({ json: { ok: ++attempts === 2 } });
        return r.request().url().startsWith(base + '/') ? r.continue() : r.abort();
      });
      await pg.goto(base + route);
      const send = pg.locator('button[type="submit"]');
      await send.click();
      verifier(await pg.evaluate(() => document.activeElement.name === 'champ1' && !window.mesures.length), `${route} : champ vide, focus et absence de mesure`);
      for (const [key, value] of Object.entries({ champ1: 'outil test', champ2: 'bail', champ3: 'test', email: 'test@example.invalid' })) await pg.fill(`[name="${key}"]`, value);
      await send.click();
      await pg.waitForSelector('[data-state=error]');
      verifier(await pg.evaluate(() => window.mesures.join() === 'form_attempt_pilote'), `${route} : tentative sans succès`);
      await send.click();
      await pg.waitForSelector('[data-state=success]');
      verifier(await pg.evaluate(() => window.mesures.join() === 'form_attempt_pilote,form_attempt_pilote,form_submit_pilote'), `${route} : un succès après deux tentatives`);
      await pg.close();
    }
    const ctx = await b.newContext({ colorScheme: 'light' });
    await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    const page = await ctx.newPage();
    // Plus aucune page n'a de console depuis la fusion du 09/12 : bascule et texte posé d'emblée (avant / après)
    // vérifiés sur l'accueil.
    await page.goto(base + '/', { waitUntil: 'load' });
    const fond = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    verifier((await fond()) === 'rgb(244, 245, 246)', `navigateur : fond clair attendu, vu ${await fond()}`);
    const pose = () => document.querySelectorAll('[data-console], [data-avant-apres]').length > 0
      && [...document.querySelectorAll('[data-console-ligne], [data-avant-apres-bloc]')].every((l) => getComputedStyle(l).opacity === '1')
      && [...document.querySelectorAll('[data-console-pourcent]')].every((x) => x.textContent === '100%');
    verifier(await page.evaluate(pose), 'navigateur : sans mouvement réduit aussi, consoles et avant / après doivent être posés d’emblée à l’état final');
    const libelle = () => page.getAttribute('[data-theme-toggle]', 'aria-label');
    const boite = await page.locator('[data-theme-toggle]').boundingBox();
    verifier(boite && Math.round(boite.width) === 16 && Math.round(boite.height) === 16, `navigateur : bascule de 16 × 16 px attendue (${boite?.width} × ${boite?.height})`);
    verifier((await libelle()) === 'Passer au thème sombre', 'navigateur : en clair, le libellé doit dire « Passer au thème sombre »');
    await page.click('[data-theme-toggle]');
    verifier((await fond()) === 'rgb(0, 0, 0)', 'navigateur : un clic sur la bascule ne passe pas au sombre');
    verifier((await libelle()) === 'Passer au thème clair', 'navigateur : en sombre, le libellé doit dire « Passer au thème clair »');
    await page.reload({ waitUntil: 'load' });
    verifier((await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark', 'navigateur : le sombre n’est pas retenu au rechargement');
    await page.click('[data-theme-toggle]');
    verifier((await fond()) === 'rgb(244, 245, 246)', 'navigateur : un second clic ne revient pas au clair');
    await page.evaluate(() => localStorage.removeItem('ecosystem-theme'));
    verifier((await page.locator('footer button').count()) === 1, 'navigateur : le pied ne doit garder qu’un bouton, la bascule de thème');
    await ctx.close();
    const ctx2 = await b.newContext({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await ctx2.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    const p2 = await ctx2.newPage();
    await p2.goto(base + '/', { waitUntil: 'load' });
    verifier((await p2.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(0, 0, 0)', 'navigateur : l’appareil en sombre ne donne pas le thème sombre');
    verifier((await p2.getAttribute('[data-theme-toggle]', 'aria-label')) === 'Passer au thème clair', 'navigateur : appareil sombre sans choix, le libellé doit dire « Passer au thème clair »');
    verifier(await p2.evaluate(pose), 'navigateur : en mouvement réduit, consoles et avant / après doivent être à l’état final');
    await ctx2.close();
    // Faisceau (écart n° 1) : trait d'un pixel physique. Part des pixels allumés du canevas de tête de l'accueil,
    // image fixe (mouvement réduit), 2× contre 1× : 0,49 à 0,50 avec la source commune (trajectoire 4,01 % / 7,97 %),
    // 0,73 avec la copie du 02/12 (5,79 % / 7,97 %, trait de 2 px physiques).
    const empreinte = (sel) => `(() => { const c = document.querySelector(${JSON.stringify(sel)}); if (!c || !c.width) return null;
      const p = document.createElement('canvas'); p.width = 120; p.height = 40; const x = p.getContext('2d'); x.drawImage(c, 0, 0, 120, 40);
      const d = x.getImageData(0, 0, 120, 40).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i+1]*3 + d[i+2]*7 + d[i+3]) >>> 0; return String(h); })()`;
    const TETE = 'main [data-faisceau]:not([data-faisceau-variante="pied"]) canvas';
    const PIED = '[data-faisceau-variante="pied"] canvas';
    const allumes = async (dpr) => {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr, colorScheme: 'dark', reducedMotion: 'reduce' });
      await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      const pg = await c.newPage();
      await pg.goto(base + '/', { waitUntil: 'load' }); await pg.waitForTimeout(1200);
      const v = await pg.evaluate((sel) => { const cv = document.querySelector(sel); if (!cv || !cv.width) return null;
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let on = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) on++; return on / (d.length / 4); }, TETE);
      await c.close();
      return v;
    };
    const [a1, a2] = [await allumes(1), await allumes(2)];
    verifier(a1 > 0 && a2 > 0 && a2 / a1 < 0.6, `navigateur : faisceau trop épais en 2× (pixels allumés 2× / 1× = ${a1 && a2 ? (a2 / a1).toFixed(2) : '?'}, attendu ≈ 0,50)`);
    // Faisceaux : figés en mouvement réduit, vivants sinon, arrêtés hors écran (le pied continue).
    const faisceaux = async (chemin, reduit) => {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark', reducedMotion: reduit ? 'reduce' : 'no-preference' });
      await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      const pg = await c.newPage();
      await pg.goto(base + chemin, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
      const t1 = await pg.evaluate(empreinte(TETE)); await pg.waitForTimeout(1000); const t2 = await pg.evaluate(empreinte(TETE));
      await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await pg.waitForTimeout(700);
      const h1 = await pg.evaluate(empreinte(TETE)); await pg.waitForTimeout(1000); const h2 = await pg.evaluate(empreinte(TETE));
      const p1 = await pg.evaluate(empreinte(PIED)); await pg.waitForTimeout(1000); const p2 = await pg.evaluate(empreinte(PIED));
      await c.close();
      return { tete: t1 !== null, teteBouge: t1 !== t2, horsEcranFige: h1 === h2, piedBouge: p1 !== null && p1 !== p2 };
    };
    for (const chemin of PAGES_FAISCEAU_TETE) {
      const n = await faisceaux(chemin, false);
      verifier(n.tete && n.teteBouge, `navigateur : ${chemin} : faisceau de tête absent ou immobile en mouvement normal`);
      verifier(n.horsEcranFige, `navigateur : ${chemin} : le faisceau de tête doit s'arrêter hors écran`);
      verifier(n.piedBouge, `navigateur : ${chemin} : faisceau du pied immobile en mouvement normal`);
      const r = await faisceaux(chemin, true);
      verifier(r.tete && !r.teteBouge && !r.piedBouge, `navigateur : ${chemin} : faisceaux à figer en mouvement réduit`);
    }
    // Filet de l'en-tête : opacité 0 en haut, 1 après défilement, 0 de retour en haut.
    {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
      await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      const pg = await c.newPage();
      await pg.goto(base + '/', { waitUntil: 'load' });
      const vu = [];
      for (const y of [0, 40, 0]) {
        await pg.evaluate((v) => window.scrollTo(0, v), y); await pg.waitForTimeout(400);
        vu.push(await pg.evaluate(() => getComputedStyle(document.querySelector('.entete__barre'), '::after').opacity));
      }
      verifier(vu.join() === '0,1,0', `navigateur : filet de l'en-tête : opacité 0, 1, 0 attendue (haut, défilé, haut), vu ${vu.join(', ')}`);
      await c.close();
    }
    // Faisceau de tête plus large que le conteneur, sans défilement horizontal ; faisceau du pied sans couleur, du bord gauche
    // de la page à la fin du filet (1 px de trop au plus, dernier tiret à 8 px au plus), comme la référence.
    for (const largeur of [1920, 1440, 390]) {
      const c = await b.newContext({ viewport: { width: largeur, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
      await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      const pg = await c.newPage();
      await pg.goto(base + '/', { waitUntil: 'load' }); await pg.waitForTimeout(800);
      await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await pg.waitForTimeout(800);
      const v = await pg.evaluate(([tete, pied]) => {
        const t = document.querySelector(tete).getBoundingClientRect(), f = document.querySelector('.heros .filet').getBoundingClientRect(), cv = document.querySelector(pied);
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let allumes = 0, colores = 0, dernier = -1;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 24) { allumes++; dernier = Math.max(dernier, (i / 4) % cv.width); if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 12) colores++; }
        const r = cv.getBoundingClientRect(), piedGauche = r.left, pointe = r.left + (dernier + 1) * r.width / cv.width - document.querySelector('.pied .filet').getBoundingClientRect().right;
        return { piedGauche, pointe, gauche: f.left - t.left, droite: t.right - f.right, defile: document.documentElement.scrollWidth - innerWidth, allumes, colores };
      }, [TETE, PIED]);
      verifier(v.gauche >= 16 && v.droite >= 16 && v.defile <= 0, `navigateur : ${largeur} px : le faisceau de tête doit dépasser les filets des deux côtés sans défilement horizontal, vu ${JSON.stringify(v)}`);
      verifier(v.allumes > 0 && v.colores === 0, `navigateur : ${largeur} px : faisceau du pied à l'encre attendu, ${v.colores} pixels colorés sur ${v.allumes}`);
      verifier(Math.abs(v.piedGauche) <= 1 && v.pointe <= 1 && v.pointe >= -8, `navigateur : ${largeur} px : le faisceau du pied doit aller du bord gauche de la page à la fin du filet, vu départ ${v.piedGauche} px, pointe à ${v.pointe} px du bout du filet`);
      await c.close();
    }
    // Air entre le dernier contenu et la première ligne du faisceau du pied, relevé sur les captures de la référence
    // (1440 px : 120 sur /enterprise, 191 à 195 sur /safety et /legal ; 390 px : 91 à 99), à 8 px près.
    for (const [largeur, cas] of [[1440, { '/': 120, '/en': 120, '/pilote': 120, '/rapports-incidents': 191, '/mentions-legales': 191 }], [390, { '/': 99, '/en': 99, '/pilote': 99, '/rapports-incidents': 99, '/mentions-legales': 99 }]]) {
      const c = await b.newContext({ viewport: { width: largeur, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
      await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      const pg = await c.newPage();
      for (const [chemin, attendu] of Object.entries(cas)) {
        await pg.goto(base + chemin, { waitUntil: 'load' }); await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await pg.waitForTimeout(800);
        const air = await pg.evaluate((pied) => {
          const cv = document.querySelector(pied), r = cv.getBoundingClientRect(), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
          let i = 3; while (i < d.length && d[i] <= 24) i += 4;
          const ligne = r.top + Math.floor((i - 3) / 4 / cv.width) * r.height / cv.height;
          const bas = Math.max(...[...document.querySelectorAll('main :is(p, a, button, li, h2, input, textarea)')].filter((e) => e.getClientRects().length && getComputedStyle(e).position !== 'absolute').map((e) => e.getBoundingClientRect().bottom));
          return ligne - bas;
        }, PIED);
        verifier(Math.abs(air - attendu) <= 8, `navigateur : ${chemin} à ${largeur} px : ${attendu} px attendus entre le dernier contenu et le faisceau du pied, vu ${air}`);
      }
      await c.close();
    }
    // Menu du téléphone (écart n° 3), 390 px : à l'ouverture, transitions d'opacité et de translation de 250 ms,
    // courbe (0, 0, 0.2, 1) ; en mouvement réduit, aucune, le menu est posé d'emblée.
    const menu = async (reduit) => {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', reducedMotion: reduit ? 'reduce' : 'no-preference' });
      await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      const pg = await c.newPage();
      await pg.goto(base + '/', { waitUntil: 'load' });
      await pg.click('[data-nav-toggle]');
      const v = await pg.evaluate(() => { const m = document.getElementById('menu-mobile');
        return { ouvert: !m.hidden, anims: m.getAnimations().map((a) => `${a.transitionProperty || a.animationName} ${a.effect.getTiming().duration} ${a.effect.getTiming().easing}`).sort(), opacite: getComputedStyle(m).opacity }; });
      await c.close();
      return v;
    };
    // Flèche des boutons (écart n° 4), au survol du premier bouton à chevron de l'accueil, après 450 ms.
    const fleche = async (reduit) => {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: reduit ? 'reduce' : 'no-preference' });
      await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      const pg = await c.newPage();
      await pg.goto(base + '/', { waitUntil: 'load' });
      const bt = pg.locator('main a.bouton:has(.bouton__chevron)').first();
      const lire = () => bt.evaluate((e) => { const f = getComputedStyle(e.querySelector('.fut')), q = getComputedStyle(e.querySelector('.pointe'));
        return { pointe: q.transform, hampe: f.transform, opacite: f.opacity, duree: q.transitionDuration, courbe: q.transitionTimingFunction }; });
      const repos = await lire();
      await bt.hover(); await pg.waitForTimeout(450);
      const survol = await lire();
      await c.close();
      return { repos, survol };
    };
    for (const reduit of [false, true]) {
      const f = await fleche(reduit);
      verifier(f.repos.pointe === 'none' && f.repos.opacite === '0' && f.repos.hampe === 'matrix(0, 0, 0, 1, 0, 0)', `navigateur : flèche au repos inattendue ${JSON.stringify(f.repos)}`);
      verifier(f.survol.pointe === 'matrix(1, 0, 0, 1, 3, 0)' && f.survol.hampe === 'matrix(1, 0, 0, 1, 0, 0)' && f.survol.opacite === '1', `navigateur : flèche au survol${reduit ? ' (mouvement réduit)' : ''} : pointe +3 px et hampe pleine attendues, vu ${JSON.stringify(f.survol)}`);
      verifier(reduit ? f.survol.duree === '0s' : f.survol.duree === '0.15s' && f.survol.courbe === 'cubic-bezier(0, 0, 0.2, 1)', `navigateur : flèche : durée et courbe inattendues (${f.survol.duree} ${f.survol.courbe})`);
    }
    const mN = await menu(false);
    verifier(mN.ouvert && JSON.stringify(mN.anims) === JSON.stringify(['opacity 250 cubic-bezier(0, 0, 0.2, 1)', 'translate 250 cubic-bezier(0, 0, 0.2, 1)']), `navigateur : menu du téléphone : ouverture attendue en 250 ms (0, 0, 0.2, 1), vu ${mN.anims.join(' ; ') || 'aucune animation'}`);
    const mR = await menu(true);
    verifier(mR.ouvert && mR.anims.length === 0 && mR.opacite === '1', `navigateur : menu du téléphone : en mouvement réduit, posé d'emblée attendu (${mR.anims.join(' ; ')}, opacité ${mR.opacite})`);
    navigateur = `bascule à une icône (16 px, libellé, clic, retenue), appareil, avant / après posé et mouvement réduit vérifiés dans Chromium, aucun bouton de pause ; faisceau : trait 2× / 1× = ${(a2 / a1).toFixed(2)}, figé en mouvement réduit, arrêté hors écran (${PAGES_FAISCEAU_TETE.join(', ')}) ; menu du téléphone : ${mN.anims.length} transitions de 250 ms, aucune en mouvement réduit ; flèche des boutons : pointe +3 px en 150 ms (0, 0, 0.2, 1), posée en mouvement réduit`;
  } finally {
    await b.close();
    serveur.close();
  }
}

console.log(`check-charte : ${controles} contrôles, ${echecs.length} échec(s) ; ${derive} ; ${faisceauSource} ; navigateur : ${navigateur}.`);
if (echecs.length) { for (const e of echecs) console.error('  ✗ ' + e); process.exit(1); }
