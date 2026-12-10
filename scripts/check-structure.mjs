// Contrôle de la structure des pages (alignement du 10/12/2026, § 3) sur le site construit. Branché dans `npm run check`.
// Pour chaque page de dist/ : elle est déclarée dans scripts/structure/pages.mjs avec le gabarit de spacexsi.com
// qu'elle suit ; chaque enfant de <main> porte un data-section ; la liste des blocs est exactement celle déclarée
// (nombre et ordre) ; les blocs repris de la référence gardent l'ordre de la référence ; chaque bloc de la référence
// est repris ou omis avec sa raison ; chaque bloc inséré a sa raison ; cinq à sept blocs sur les gabarits longs, sauf
// exception écrite ; tête (surtitre, titre, filet, faisceau et son motif, chapeau, actions) égale à la déclaration,
// et chaque écart de tête à la référence écrit ; fin de page : dernier bloc déclaré, avec son contenu (formulaire,
// actions ou lien), puis le pied avec son faisceau et la ligne des quatre maisons.
// Échoue si un bloc est ajouté, retiré, déplacé ou renommé sans que la déclaration change : essai par mutation dans
// scripts/check-mutations.mjs. DIST=<dossier> pour contrôler un autre build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireHtml, elements, descendants, trouver, aClasse, classes } from './structure/html.mjs';
import { PAGES, MOTIF_PAR_GABARIT } from './structure/pages.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = process.env.DIST ? path.resolve(process.env.DIST) : path.join(racine, 'dist');
const reference = JSON.parse(fs.readFileSync(path.join(racine, 'scripts/structure/reference-spacexsi.json'), 'utf8')).pages;
const echecs = [];
let controles = 0;
const verifier = (ok, message) => { controles++; if (!ok) echecs.push(message); return ok; };

if (!fs.existsSync(dist)) { console.error(`check-structure : ${dist} absent, lancer astro build avant.`); process.exit(1); }
const marcher = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? marcher(path.join(d, e.name)) : [path.join(d, e.name)]));
const construites = marcher(dist).filter((f) => f.endsWith('.html')).map((f) => path.relative(dist, f).split(path.sep).join('/')).sort();

// Rôles de la tête, dans l'ordre du document.
function roles(bloc) {
  const out = [];
  for (const e of descendants(bloc)) {
    let r = null;
    if (e.tag === 'p' && aClasse(e, 'surtitre-tete')) r = 'surtitre';
    else if (e.tag === 'h1') r = 'titre';
    else if (e.tag === 'hr' && aClasse(e, 'filet')) r = 'filet';
    else if (aClasse(e, 'faisceau') && 'data-faisceau' in e.attrs && !e.attrs['data-faisceau-variante']) r = `faisceau:${e.attrs['data-faisceau']}`;
    else if (e.tag === 'p' && aClasse(e, 'chapeau')) r = 'chapeau';
    else if (aClasse(e, 'actions')) r = `actions:${elements(e).filter((x) => aClasse(x, 'bouton')).length}`;
    else if (aClasse(e, 'coches--ligne')) r = 'coches';
    if (r) out.push(r);
  }
  return out;
}
const base = (r) => r.split(':')[0];
// Différence de multiensembles : rôles de a absents de b.
const moins = (a, b) => { const reste = [...b]; return a.filter((x) => { const i = reste.indexOf(x); if (i === -1) return true; reste.splice(i, 1); return false; }); };

verifier(construites.length > 0, 'aucune page construite');
for (const p of construites) verifier(p in PAGES, `${p} : page construite sans déclaration de structure (scripts/structure/pages.mjs)`);
for (const p of Object.keys(PAGES)) verifier(construites.includes(p), `${p} : page déclarée mais pas construite`);

const resume = [];
for (const p of construites.filter((x) => x in PAGES)) {
  const d = PAGES[p];
  const doc = lireHtml(fs.readFileSync(path.join(dist, p), 'utf8'));
  const main = trouver(doc, (e) => e.tag === 'main');
  if (!verifier(Boolean(main), `${p} : pas de <main>`)) continue;
  const ref = d.gabarit ? reference[d.gabarit] : null;
  verifier(d.gabarit === null ? Boolean(d.raison) : Boolean(ref), `${p} : gabarit « ${d.gabarit} » inconnu du squelette de la référence (ou page hors squelette sans raison)`);

  // Blocs : data-section sur chaque enfant de <main>, liste égale à la déclaration (nombre, ordre, noms).
  const enfants = elements(main);
  for (const [i, e] of enfants.entries()) verifier(Boolean(e.attrs['data-section']), `${p} : bloc n° ${i + 1} de <main> (<${e.tag} class="${classes(e).join(' ')}">) sans data-section : bloc non déclaré`);
  const vus = enfants.map((e) => e.attrs['data-section'] || `<${e.tag}>`);
  const declares = d.blocs.map((b) => b.section);
  verifier(JSON.stringify(vus) === JSON.stringify(declares), `${p} : blocs ${vus.length} [${vus.join(' · ')}], déclarés ${declares.length} [${declares.join(' · ')}] : bloc ajouté, retiré ou déplacé sans déclaration`);

  // Déclaration contre la référence : ordre gardé, chaque bloc de la référence repris ou omis avec raison.
  if (ref) {
    const cles = ref.blocs.map((b) => b.cle);
    const repris = d.blocs.filter((b) => b.ref).map((b) => b.ref);
    for (const r of repris) verifier(cles.includes(r), `${p} : bloc de référence inconnu « ${r} » (${d.gabarit} : ${cles.join(', ')})`);
    const rangs = repris.map((r) => cles.indexOf(r));
    verifier(rangs.every((x, i) => i === 0 || x > rangs[i - 1]), `${p} : les blocs repris ne suivent pas l'ordre de ${ref.url} (${repris.join(' · ')})`);
    for (const c of cles) verifier(repris.includes(c) || Boolean(d.omis?.[c]), `${p} : bloc « ${c} » de ${ref.url} ni repris ni omis avec raison`);
    for (const c of Object.keys(d.omis || {})) verifier(cles.includes(c) && !repris.includes(c), `${p} : omission « ${c} » inattendue (inconnue de ${ref.url} ou pourtant reprise)`);
    verifier(d.blocs[0]?.ref === cles[0], `${p} : le premier bloc doit reprendre la tête de ${ref.url}`);
    if (cles.length >= 5) verifier((d.blocs.length >= 5 && d.blocs.length <= 7) || Boolean(d.exception), `${p} : ${d.blocs.length} blocs, cinq à sept attendus sur le gabarit ${ref.url} (CADRE § 8), sauf exception écrite`);
  }
  for (const b of d.blocs) if (!b.ref) verifier(Boolean(b.raison), `${p} : bloc inséré « ${b.section} » sans raison`);

  // Tête : rôles égaux à la déclaration ; motif du faisceau = celui du gabarit ; écarts à la référence écrits.
  const tete = enfants[0];
  const vue = tete ? roles(tete) : [];
  verifier(JSON.stringify(vue) === JSON.stringify(d.tete), `${p} : tête [${vue.join(' → ')}], déclarée [${d.tete.join(' → ')}]`);
  const motif = MOTIF_PAR_GABARIT[d.gabarit] ?? null;
  const faisceau = d.tete.find((r) => r.startsWith('faisceau:'));
  verifier(d.gabarit === null ? true : (faisceau ? faisceau === `faisceau:${motif}` : motif === null), `${p} : faisceau de tête ${faisceau || 'absent'}, attendu ${motif ? `faisceau:${motif}` : 'aucun'} pour le gabarit ${d.gabarit}`);
  if (ref) {
    const declares = d.tete.map(base);
    const ecarts = [...moins(ref.tete, declares), ...moins(declares, ref.tete)];
    for (const r of new Set(ecarts)) verifier(Boolean(d.ecartsTete?.[r]), `${p} : tête : rôle « ${r} » ${ref.tete.includes(r) && declares.filter((x) => x === r).length < ref.tete.filter((x) => x === r).length ? 'manquant' : 'en plus'} par rapport à ${ref.url}, sans raison écrite`);
    for (const r of Object.keys(d.ecartsTete || {})) verifier(ecarts.includes(r), `${p} : écart de tête « ${r} » déclaré mais absent : retirer la raison`);
    const ordre = (seq) => seq.filter((r) => ['surtitre', 'titre', 'chapeau', 'actions'].includes(r));
    const communs = ordre(ref.tete).filter((r) => declares.includes(r));
    verifier(JSON.stringify(ordre(declares).filter((r) => communs.includes(r))) === JSON.stringify(communs), `${p} : tête : surtitre, titre, chapeau et actions hors de l'ordre de ${ref.url}`);
  }

  // Fin de page : dernier bloc et son contenu, puis pied avec faisceau et quatre maisons.
  const dernier = enfants.at(-1);
  verifier(dernier?.attrs['data-section'] === d.fin.section, `${p} : fin de page : dernier bloc « ${dernier?.attrs['data-section']} », attendu « ${d.fin.section} »`);
  const contient = { formulaire: (e) => e.tag === 'form', actions: (e) => aClasse(e, 'actions') && elements(e).some((x) => aClasse(x, 'bouton')), lien: (e) => e.tag === 'a' && Boolean(e.attrs.href) }[d.fin.contient];
  verifier(Boolean(dernier && contient && trouver(dernier, contient)), `${p} : fin de page : le dernier bloc doit contenir ${d.fin.contient}`);
  const apres = [];
  for (let n = main.parent ? elements(main.parent).indexOf(main) + 1 : 0, freres = main.parent ? elements(main.parent) : []; n < freres.length; n++) apres.push(freres[n]);
  const pied = apres.find((e) => e.tag === 'footer');
  verifier(Boolean(pied), `${p} : fin de page : <footer> attendu après <main>`);
  if (pied) {
    verifier(Boolean(trouver(pied, (e) => aClasse(e, 'faisceau') && e.attrs['data-faisceau-variante'] === 'pied')), `${p} : fin de page : faisceau du pied absent`);
    verifier(Boolean(trouver(pied, (e) => aClasse(e, 'pied__maisons'))), `${p} : fin de page : ligne des quatre maisons absente du pied`);
    if (ref) verifier(ref.fin.faisceauPied, `${p} : la référence n'a pas de faisceau de pied sur ${ref.url}`);
  }
  resume.push(`${d.chemin} ${d.gabarit ? `(${ref?.url})` : '(hors squelette)'} ${d.blocs.length}/${ref ? ref.blocs.length : '—'}`);
}

console.log(`check-structure : ${controles} contrôles, ${echecs.length} échec(s) ; ${resume.join(' ; ')}.`);
if (echecs.length) { for (const e of echecs) console.error('  ✗ ' + e); process.exit(1); }
