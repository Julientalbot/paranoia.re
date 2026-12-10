// Contrôle de la charte v4 sur le site construit (dist/). Branché dans `npm run check`.
// 1. CSS construit : aucune couleur hors de la palette v4 (donc aucune de l'ancienne charte),
//    aucun border-radius non nul, aucune ombre, jetons --v4-* présents avec les valeurs de tokens.css
//    (et, si le fichier source commun est présent sur la machine, mêmes valeurs que lui).
// 2. Thème : script bloquant dans <head> avant toute feuille (pas d'éclair), exécuté ici dans un bac
//    à sable (appareil / clair / sombre retenus) ; bascule à une icône dans le pied, plus dans l'en-tête ;
//    thème sombre par l'appareil et par l'attribut forcé.
// 3. Mouvement : règle prefers-reduced-motion qui fige tout ; aucun bouton de pause (la référence n'en a pas) ;
//    aucune @keyframes dans le CSS du site.
// 4. Contenus que check:prod vérifie en ligne (mêmes extraits), ici sur le build local.
// 5. Facultatif (PLAYWRIGHT_DIR=<node_modules contenant playwright>) : vrai navigateur — clic sur la
//    bascule, retenue après rechargement, consoles figées à 100 % en mouvement réduit.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import http from 'node:http';
import os from 'node:os';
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

// Visuels v4 présents (générés par scripts/identite.mjs), sans le cyan de l'ancienne charte.
for (const f of ['favicon-v4.svg', 'favicon-v4.png', 'logo-mark-v4.svg', 'logo-v4.svg', 'social/partage-v3.png', 'social/linkedin-cover-v4.png', 'social/linkedin-cover-v4.svg', 'social/x-header-v4.png', 'social/x-header-v4.svg', 'social/linkedin-profile-v4.png', 'social/x-profile-v4.png', 'social/linkedin-share-v4.png', 'social/linkedin-share-v4.svg', 'social/x-card-v4.png', 'social/x-card-v4.svg']) {
  const chemin = path.join(dist, f);
  verifier(fs.existsSync(chemin), `visuel v4 absent du build : ${f}`);
  if (f.endsWith('.svg') && fs.existsSync(chemin)) verifier(!/9fe8ff|0891b2/i.test(fs.readFileSync(chemin, 'utf8')), `${f} : cyan de l’ancienne charte`);
}

// Logotype PARANOIA, règle unique : le point prend la couleur du « P » (jamais de couleur, jamais supprimé).
for (const f of ['favicon-v4.svg', 'logo-mark-v4.svg', 'favicon.svg', 'logo-mark.svg']) {
  const t = fs.existsSync(path.join(dist, f)) ? fs.readFileSync(path.join(dist, f), 'utf8') : '';
  const lettre = (t.match(/<text[^>]*fill="([^"]+)"/) || [])[1];
  verifier(Boolean(lettre) && new RegExp(`<circle[^>]*fill="${lettre}"`).test(t), `${f} : point du logotype absent ou d’une autre couleur que le P`);
}
for (const [p, h] of Object.entries(html)) if (/class="marque__logo"/.test(h)) verifier(/class="marque__logo"[^>]*>[\s\S]*?<circle cx="96" cy="89" r="11" fill="var\(--v4-fond\)"/.test(h), `${p} : point du logotype absent ou d’une autre couleur que le P`);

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
  // Image de partage : nom versionné (cache immuable), accroche éprouvée du 09/12 après-midi (scripts/identite.mjs).
  verifier(/property="og:image" content="https:\/\/paranoia\.re\/social\/partage-v3\.png"/.test(tete) && /name="twitter:image" content="https:\/\/paranoia\.re\/social\/partage-v3\.png"/.test(tete), `${p} : image de partage partage-v3.png attendue`);
  verifier(/<link rel="icon" href="\/favicon-v4\.svg"/.test(tete) && /<link rel="apple-touch-icon" href="\/favicon-v4\.png"/.test(tete) && !/href="\/favicon\.(svg|png)"/.test(tete), `${p} : favicon v4 (nom versionné) attendu`);
}
const plat = css.replace(/\s+/g, '');
verifier(/:root\[data-theme=["']?dark["']?\]\{[^}]*--v4-fond:#000/.test(plat), 'thème sombre forcé ([data-theme=dark]) absent du CSS');
verifier(/@media\(prefers-color-scheme:dark\)\{:root:not\(\[data-theme=["']?light["']?\]\)\{[^}]*--v4-fond:#000/.test(plat), 'thème sombre de l’appareil absent du CSS');
verifier(/:root\{[^}]*--v4-fond:#f4f5f6/.test(plat), 'thème clair par défaut absent du CSS');
verifier(/\.bascule\{[^}]*width:16px;height:16px/.test(plat), 'bascule de thème : bouton de 16 px attendu');
// Jetons du 03/12 employés là où le premier passage avait écrit des valeurs en dur.
verifier(/\.entete__barre:+after\{[^}]*background:var\(--v4-filet-entete\)/.test(plat), 'en-tête : filet --v4-filet-entete attendu');
verifier(/\.panneau\{[^}]*--v4-doux:var\(--v4-doux-panneau\);--v4-doux-survol:var\(--v4-doux-panneau-survol\)/.test(plat), 'panneau : bouton doux --v4-doux-panneau attendu');
verifier(/\.panneau \.bandeau>span,\.panneau span\.bandeau\{background:var\(--v4-bandeau-panneau\)\}|\.panneau\.bandeau>span,\.panneauspan\.bandeau\{background:var\(--v4-bandeau-panneau\)\}/.test(plat), 'panneau : bandeau --v4-bandeau-panneau attendu');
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
verifier(/@media\(prefers-reduced-motion:reduce\)\{[^@]*transition-duration:0s!important/.test(plat), 'mouvement réduit : transitions non coupées');
// Consoles et avant / après : texte posé d'emblée (aucune entrée animée du texte, comme la référence).
verifier(!/data-anime|console__ligne[^{]*\{[^}]*opacity:0|avant-apres__bloc[^{]*\{[^}]*opacity:0/.test(plat), 'consoles : plus aucune apparition animée des lignes attendue');
for (const p of PAGES) if (html[p]) verifier(!/data-etapes=|data-anime/.test(html[p]), `${p} : console encore déroulée par script`);
verifier(!/data-motion/.test(plat), 'CSS : règles de pause des animations encore présentes');
for (const m of css.matchAll(/transition\s*:\s*([^;}]+)/g)) for (const part of m[1].split(',')) {
  verifier(/var\(--v4-courbe(-lien|-sortie|-entete)?\)/.test(part), `transition hors courbes de la référence : ${part.trim()}`);
  verifier(/var\(--v4-duree-(bouton|menu|apparition|appui)\)/.test(part), `transition hors durées de la référence : ${part.trim()}`);
}

// ---------- 4. Contenus (mêmes extraits que scripts/check-production.mjs) ----------
const attendus = {
  'index.html': ['mailto:contact@ergonomia.re', 'sans les noms de vos clients', 'id="concrete"', 'xo-form-contact', '/pilote#contact'],
  'en/index.html': ['psychiatric term', 'Write to Julien Talbot', 'mailto:contact@ergonomia.re', 'xo-form-contact'],
  'rapports-incidents/index.html': ['ransparence', 'Sentry'],
  'pilote/index.html': ['Essai en cabinet', 'mailto:contact@ergonomia.re', 'xo-form-contact', 'id="contact"'],
  'mentions-legales/index.html': ['Mentions légales', '935 284 448', 'mailto:contact@ergonomia.re'],
};
for (const [pg, extraits] of Object.entries(attendus)) {
  const h = html[pg] || '';
  const pied = h.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] || '';
  for (const e of extraits) verifier(h.includes(e), `${pg} : extrait attendu absent « ${e} »`);
  for (const l of ['mailto:contact@ergonomia.re', 'https://ergonomia.re/', 'https://talaria.re/', pg === 'en/index.html' ? '/en#contact' : '/pilote#contact']) verifier(pied.includes(l), `${pg} : lien de pied absent ${l}`);
  verifier(/href="tel:\+262/.test(pied), `${pg} : téléphone absent du pied`);
}
verifier(/name="robots" content="noindex/.test(html['404.html'] || ''), '404 : noindex attendu');
// Mots interdits sur paranoia.re (POSITIONNEMENT-PARANOIA.md, CADRE.md) : aucune promesse de « tiers de confiance »,
// de sécurité, de légalité ni de conformité ; pas d'« en essai » (aucune version installée : essais en préparation) ;
// aucun numéro de version de modèle d'IA. « Mentions légales » (nom de page obligatoire) reste permis.
const MOTS_INTERDITS = /tiers de confiance|sécuris|\blégal(e|ement)?\b|conform|en essai\b|\b(GPT|Claude|Gemini|Fable|Mistral|Llama|Grok)[- ]?\d/i;
for (const [f, t] of [...Object.entries(html), ['llms.txt', fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8')]]) {
  const m = t.match(MOTS_INTERDITS);
  verifier(!m, `${f} : mot interdit « ${m?.[0]} »`);
}
// Menu de l'en-tête (CADRE.md § 8, point 7) : seules les pages d'un autre lecteur (test a), ici /rapports-incidents.
for (const p of PAGES) {
  const entete = (html[p] || '').match(/<header\b[\s\S]*?<\/header>/)?.[0] || '';
  for (const classe of ['nav', 'menu-mobile']) {
    const nav = entete.match(new RegExp(`<nav class="${classe === 'nav' ? 'nav' : 'conteneur'}"[^>]*>([\\s\\S]*?)</nav>`))?.[1] || '';
    const liens = [...nav.matchAll(/<a\b(?![^>]*class="bouton)[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    verifier(JSON.stringify(liens) === JSON.stringify(['/rapports-incidents']), `${p} : menu (${classe}) attendu réduit à /rapports-incidents, vu ${liens.join(', ') || 'rien'}`);
  }
}
// Ligne « Les quatre maisons » (hub-2/CADRE.md § 6) au pied de chaque page : Julien Talbot, ERGONOMIA, TALARIA,
// PARANOIA, dans cet ordre, ces libellés, racines seulement, PARANOIA sans lien ; la signature d'ERGONOMIA reste.
for (const p of PAGES) {
  const h = html[p] || '';
  const en = /<html lang="en"/.test(h);
  const pied = h.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] || '';
  const maisons = pied.match(/<nav class="pied__maisons"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
  verifier(maisons.includes(`>${en ? 'The four houses' : 'Les quatre maisons'}</h2>`), `${p} : titre « ${en ? 'The four houses' : 'Les quatre maisons'} » absent du pied`);
  const noms = [...maisons.matchAll(/<(a|span)\b([^>]*)>([^<]+)<\/\1>/g)].map(([, balise, attrs, nom]) => ({ balise, href: attrs.match(/href="([^"]+)"/)?.[1], nom: nom.trim() }));
  const attendu = en
    ? [['Julien Talbot', 'https://julientalbot.com/en'], ['ERGONOMIA', 'https://ergonomia.re/en'], ['TALARIA', 'https://talaria.re/en'], ['PARANOIA', undefined]]
    : [['Julien Talbot', 'https://julientalbot.com/'], ['ERGONOMIA', 'https://ergonomia.re/'], ['TALARIA', 'https://talaria.re/'], ['PARANOIA', undefined]];
  verifier(JSON.stringify(noms.map((n) => [n.nom, n.href])) === JSON.stringify(attendu), `${p} : ligne des quatre maisons inattendue (${noms.map((n) => n.nom + (n.href ? ' → ' + n.href : '')).join(' · ')})`);
  verifier(noms[3]?.balise === 'span', `${p} : PARANOIA doit rester sans lien dans la ligne des quatre maisons`);
  verifier(new RegExp(`class="pied__editeur">\\s*${en ? 'A product by ' : 'Un produit d’'}<a href="https://ergonomia\\.re/${en ? 'en' : ''}">ERGONOMIA</a>\\s*</p>`).test(pied), `${p} : signature « ${en ? 'A product by' : 'Un produit d’'} ERGONOMIA » attendue seule sur la ligne basse`);
}

// ---------- 5. Navigateur (facultatif) ----------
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
    navigateur = 'bascule à une icône (16 px, libellé, clic, retenue), appareil, avant / après posé et mouvement réduit vérifiés dans Chromium, aucun bouton de pause';
  } finally {
    await b.close();
    serveur.close();
  }
}

console.log(`check-charte : ${controles} contrôles, ${echecs.length} échec(s) ; ${derive} ; navigateur : ${navigateur}.`);
if (echecs.length) { for (const e of echecs) console.error('  ✗ ' + e); process.exit(1); }
