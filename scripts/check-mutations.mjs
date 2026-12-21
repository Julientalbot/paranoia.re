// Essai par mutation des contrôles de structure et de mouvement : chaque mutation casse une page construite (ou une
// règle du CSS, ou le moteur du faisceau) dans une copie du dépôt, et le contrôle concerné doit échouer avec le
// message attendu. Un témoin sans mutation doit passer. Branché dans `npm run check`, après check-charte et
// check-structure ; ne touche ni dist/ ni src/ du dépôt (copie dans le dossier temporaire du système).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!fs.existsSync(path.join(racine, 'dist'))) { console.error('check-mutations : dist/ absent, lancer astro build avant.'); process.exit(1); }
const copie = fs.mkdtempSync(path.join(os.tmpdir(), 'paranoia-mutations-'));
for (const x of ['dist', 'scripts', 'src', 'public', 'vercel.json', 'package.json']) fs.cpSync(path.join(racine, x), path.join(copie, x), { recursive: true });
const cssConstruit = fs.readdirSync(path.join(copie, 'dist/_astro')).filter((f) => f.endsWith('.css')).map((f) => `dist/_astro/${f}`)
  .find((f) => fs.readFileSync(path.join(copie, f), 'utf8').includes('.bouton__chevron'));

const sans = (re) => (t) => { if (!re.test(t)) throw new Error(`motif introuvable : ${re}`); return t.replace(re, ''); };
const remplacer = (a, b) => (t) => { if (!t.includes(a)) throw new Error(`texte introuvable : ${a.slice(0, 60)}`); return t.replace(a, b); };
const section = (nom) => new RegExp(`<section[^>]*data-section="${nom}"[\\s\\S]*?</section>`);
const echanger = (a, b) => (t) => { const A = t.match(section(a))[0], B = t.match(section(b))[0]; return t.replace(A, '\u0000A').replace(B, A).replace('\u0000A', B); };
const NOUVEAU = '<section data-section="nouveau" class="section conteneur"><h2>Nouveau bloc</h2></section>';

const MUTATIONS = [
  // Structure : blocs
  { nom: 'bloc ajouté et nommé, non déclaré (accueil)', controle: 'structure', fichiers: { 'dist/index.html': remplacer('<section id="contact"', NOUVEAU + '<section id="contact"') }, attendu: /blocs 7 .*ajouté, retiré ou déplacé/ },
  { nom: 'bloc ajouté sans data-section (accueil)', controle: 'structure', fichiers: { 'dist/index.html': remplacer('<section id="contact"', '<section class="section conteneur"><h2>x</h2></section><section id="contact"') }, attendu: /sans data-section/ },
  { nom: 'bloc retiré (accueil, « limites »)', controle: 'structure', fichiers: { 'dist/index.html': sans(section('limites')) }, attendu: /blocs 5 .*ajouté, retiré ou déplacé/ },
  { nom: 'blocs déplacés (accueil, « limites » ↔ « etat »)', controle: 'structure', fichiers: { 'dist/index.html': echanger('limites', 'etat') }, attendu: /etat · limites.*ajouté, retiré ou déplacé/ },
  { nom: 'déplacement déclaré dans la table aussi (accueil) : ordre de /enterprise', controle: 'structure', fichiers: { 'dist/index.html': echanger('limites', 'etat'), 'scripts/structure/pages.mjs': (t) => { const a = t.match(/ {6}\{ section: 'limites'[^\n]*\n/)[0], b = t.match(/ {6}\{ section: 'etat'[^\n]*\n/)[0]; return t.replace(a + b, b + a); } }, attendu: /ne suivent pas l'ordre de \/enterprise/ },
  { nom: 'sixième bloc sur /en', controle: 'structure', fichiers: { 'dist/en/index.html': remplacer('<section data-section="renvoi-fr"', NOUVEAU + '<section data-section="renvoi-fr"') }, attendu: /en\/index\.html : blocs 6/ },
  { nom: '/en réduit à quatre blocs sans dérogation', controle: 'structure', fichiers: { 'scripts/structure/pages.mjs': (t) => t.replace(/ {4}  \{ section: 'exemple'[^\n]*\n/, '') }, attendu: /en\/index\.html : 4 blocs, cinq à sept attendus/ },
  { nom: 'bloc retiré (/rapports-incidents, « site »)', controle: 'structure', fichiers: { 'dist/rapports-incidents/index.html': sans(section('site')) }, attendu: /rapports-incidents\/index\.html : blocs 3/ },
  { nom: 'blocs déplacés (/pilote, « essai » ↔ « contact »)', controle: 'structure', fichiers: { 'dist/pilote/index.html': echanger('essai', 'contact') }, attendu: /pilote\/index\.html : blocs 3 \[tete · contact · essai\]/ },
  { nom: 'page construite non déclarée', controle: 'structure', fichiers: { 'dist/nouvelle/index.html': () => fs.readFileSync(path.join(copie, 'dist/index.html'), 'utf8') }, attendu: /nouvelle\/index\.html : page construite sans déclaration/ },
  // Structure : tête et fin
  { nom: 'tête : surtitre retiré (/rapports-incidents)', controle: 'structure', fichiers: { 'dist/rapports-incidents/index.html': sans(/<p class="surtitre-tete">[^<]*<\/p>/) }, attendu: /rapports-incidents\/index\.html : tête \[titre/ },
  { nom: 'tête : actions retirées (/en)', controle: 'structure', fichiers: { 'dist/en/index.html': (t) => { const i = t.indexOf('<main'); return t.slice(0, i) + sans(/<div class="actions">[\s\S]*?<\/div>/)(t.slice(i)); } }, attendu: /en\/index\.html : tête \[surtitre → titre → filet → faisceau:rangees → filet → chapeau → coches\]/ },
  { nom: 'tête : surtitre retiré (/mentions-legales)', controle: 'structure', fichiers: { 'dist/mentions-legales/index.html': sans(/<p class="surtitre-tete">[^<]*<\/p>/) }, attendu: /mentions-legales\/index\.html : tête \[titre → chapeau\]/ },
  { nom: 'tête : motif trajectoire au lieu de rangees (accueil)', controle: 'structure', fichiers: { 'dist/index.html': remplacer('data-faisceau="rangees"', 'data-faisceau="trajectoire"') }, attendu: /index\.html : tête \[surtitre → titre → filet → faisceau:trajectoire/ },
  { nom: 'tête : second filet retiré (accueil)', controle: 'structure', fichiers: { 'dist/index.html': sans(/<hr class="filet filet--faisceau"[^>]*>/) }, attendu: /index\.html : tête \[surtitre → titre → filet → faisceau:rangees → chapeau/ },
  { nom: 'fin : formulaire retiré (/pilote)', controle: 'structure', fichiers: { 'dist/pilote/index.html': sans(/<form[\s\S]*?<\/form>/) }, attendu: /pilote\/index\.html : fin de page : le dernier bloc doit contenir formulaire/ },
  { nom: 'fin : faisceau du pied retiré (/mentions-legales)', controle: 'structure', fichiers: { 'dist/mentions-legales/index.html': sans(/<div class="faisceau"[^>]*data-faisceau-variante="pied"[^>]*>/) }, attendu: /mentions-legales\/index\.html : fin de page : faisceau du pied absent/ },
  // Charte v4.1
  { nom: 'second bandeau sur la page (titre de carte)', controle: 'charte', fichiers: { 'dist/index.html': (t) => t.replace(/<h3 class="titre-carte"[^>]*>([^<]*)<\/h3>/, '<h3 class="titre-carte bandeau"><span>$1</span></h3>') }, attendu: /index\.html : bandeau attendu sur le seul chapeau du héros/ },
  { nom: 'carré de tuile sans pictogramme', controle: 'charte', fichiers: { 'dist/index.html': (t) => t.replace(/(class="tuile__carre"[^>]*>)\s*<svg class="picto"[\s\S]*?<\/svg>/, '$1') }, attendu: /1 carré\(s\) de tête sans pictogramme/ },
  { nom: 'filet de l’en-tête toujours visible', controle: 'charte', fichiers: { [cssConstruit]: (t) => t.replace(/(\.entete__barre:+after\{[^}]*)opacity:0;/, '$1') }, attendu: /filet à l’opacité 0 en haut de page/ },
  { nom: 'coches recentrées sur la hauteur', controle: 'charte', fichiers: { [cssConstruit]: (t) => t.replace(/(\.coches li\{[^}]*)align-items:flex-start/, '$1align-items:center') }, attendu: /case sur la première ligne/ },
  { nom: 'interlettrage des titres remis à zéro', controle: 'charte', fichiers: { [cssConstruit]: remplacer('letter-spacing:var(--v4-titre-interlettrage)', 'letter-spacing:normal') }, attendu: /poids optique : interlettrages/ },
  // Mouvement
  { nom: 'moteur du faisceau d’avant (trait de 1 px CSS)', controle: 'charte', fichiers: { 'src/faisceau/faisceau.mjs': remplacer('const ep = epaisseur ?? REGLAGES.epaisseur / echelle', 'const ep = epaisseur ?? REGLAGES.epaisseur') }, attendu: /faisceau\.mjs ne correspond plus à son empreinte/ },
  { nom: 'faisceau de tête retiré (/en)', controle: 'charte', fichiers: { 'dist/en/index.html': sans(/<div class="faisceau" data-faisceau="rangees"[^>]*>/) }, attendu: /en\/index\.html : faisceau de tête attendu rangees, vu aucun/ },
  { nom: 'faisceau de tête arrêté aux bords du conteneur', controle: 'charte', fichiers: { 'dist/index.html': remplacer(' data-faisceau-debord="128"', '') }, attendu: /index\.html : le faisceau de tête doit déborder/ },
  { nom: 'faisceau de tête posé sur /pilote (gabarit /contact-sales)', controle: 'charte', fichiers: { 'dist/pilote/index.html': (t) => t.replace(/(<h1[^>]*>[\s\S]*?<\/h1>)/, '$1<div class="faisceau" data-faisceau="rangees" data-faisceau-graine="1" aria-hidden="true"><canvas></canvas></div>') }, attendu: /pilote\/index\.html : faisceau de tête attendu aucun, vu rangees/ },
  { nom: 'menu du téléphone sans état de départ (@starting-style)', controle: 'charte', fichiers: { [cssConstruit]: sans(/@starting-style\{[^{}]*\{[^{}]*\}\}/) }, attendu: /état de départ @starting-style/ },
  { nom: 'menu du téléphone en 200 ms', controle: 'charte', fichiers: { [cssConstruit]: (t) => t.replace(/opacity var\(--v4-duree-menu-mobile\)/, 'opacity var(--v4-duree-menu)') }, attendu: /menu du téléphone : transition d’opacité/ },
  { nom: 'flèche : pointe +1 px', controle: 'charte', fichiers: { [cssConstruit]: remplacer('transform:translate(3px)', 'transform:translate(1px)') }, attendu: /la pointe doit avancer de 3 px/ },
  { nom: 'flèche : hampe sans échelle', controle: 'charte', fichiers: { [cssConstruit]: remplacer('transform:scaleX(0);', '') }, attendu: /hampe à l’échelle 0 au repos/ },
  { nom: 'surtitre de /mentions-legales retiré (contrôle de contenu)', controle: 'charte', fichiers: { 'dist/mentions-legales/index.html': sans(/<p class="surtitre-tete">[^<]*<\/p>/) }, attendu: /surtitre « Éditeur et hébergeur » attendu/ },
  { nom: 'langue du pied anglais faussée', controle: 'charte', fichiers: { 'dist/en/index.html': remplacer('<html lang="en"', '<html lang="fr"') }, attendu: /langue inattendue pour les quatre maisons/ },
  { nom: 'destination anglaise remplacée par la racine', controle: 'charte', fichiers: { 'dist/en/index.html': remplacer('href="https://talaria.re/en">TALARIA', 'href="https://talaria.re/">TALARIA') }, attendu: /ligne des quatre maisons inattendue/ },
  { nom: 'indice retiré du texte après remplacement', controle: 'charte', fichiers: { 'dist/index.html': remplacer('[Cliente], qui tient le seul garage de la commune', '[Cliente]') }, attendu: /nom remplacé mais indice conservé/ },
];

const SCRIPTS = { structure: 'scripts/check-structure.mjs', charte: 'scripts/check-charte.mjs' };
const env = { ...process.env };
delete env.PLAYWRIGHT_DIR; delete env.DIST;
const lancer = (controle) => spawnSync(process.execPath, [path.join(copie, SCRIPTS[controle])], { cwd: copie, env, encoding: 'utf8' });

let rates = 0;
let detectees = 0;
const lignes = [];
for (const controle of Object.keys(SCRIPTS)) {
  const t = lancer(controle);
  const ok = t.status === 0;
  if (!ok) rates++;
  lignes.push(`${ok ? 'ok ' : 'RATÉ'} témoin sans mutation, ${SCRIPTS[controle]} : code ${t.status}${ok ? '' : ` (${(t.stderr || t.stdout).trim().split('\n').slice(0, 3).join(' | ')})`}`);
}
for (const m of MUTATIONS) {
  const avant = {};
  let res;
  try {
    for (const [rel, f] of Object.entries(m.fichiers)) {
      const p = path.join(copie, rel);
      avant[rel] = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, f(avant[rel] ?? ''));
    }
    res = lancer(m.controle);
  } catch (e) {
    res = { status: 'mutation impossible', stderr: e.message, stdout: '' };
  } finally {
    for (const [rel, t] of Object.entries(avant)) { const p = path.join(copie, rel); if (t === null) fs.rmSync(path.dirname(p), { recursive: true, force: true }); else fs.writeFileSync(p, t); }
  }
  const sortie = `${res.stdout}\n${res.stderr}`;
  const detecte = res.status === 1 && m.attendu.test(sortie);
  if (detecte) detectees++; else rates++;
  const message = sortie.split('\n').find((l) => l.includes('✗') && m.attendu.test(l)) || sortie.split('\n').find((l) => l.includes('✗')) || sortie.trim().split('\n')[0];
  lignes.push(`${detecte ? 'ok ' : 'RATÉ'} ${m.nom} → ${SCRIPTS[m.controle]} code ${res.status} : ${(message || '').replace(/^\s*✗\s*/, '').slice(0, 170)}`);
}
fs.rmSync(copie, { recursive: true, force: true });
for (const l of lignes) console.log('  ' + l);
console.log(`check-mutations : ${detectees}/${MUTATIONS.length} mutations détectées par le contrôle attendu, témoins sans mutation ${lignes.slice(0, 2).every((l) => l.startsWith('ok')) ? 'verts' : 'ROUGES'} ; ${rates} raté(s).`);
if (rates) process.exit(1);
