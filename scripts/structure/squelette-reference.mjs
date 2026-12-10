// Squelette des pages de la référence spacexsi.com, tiré des relevés DOM du 02/12/2026
// (_design-system/reference/spacexsi-2026-12-02/dom/<page>.txt), versionné dans scripts/structure/reference-spacexsi.json
// pour que le contrôle de structure tourne sans iCloud (alignement du 10/12/2026, § 3, point 1).
//
// À relancer seulement si la référence est remesurée :
//   node scripts/structure/squelette-reference.mjs <dossier dom> [scripts/structure/reference-spacexsi.json]
// Sur iCloud, un relevé évincé peut se lire vide ou en erreur -11 : copier d'abord le dossier hors iCloud depuis un
// processus Python qui appelle ctypes.CDLL(None).setiopolicy_np(3, 0, 2), et passer la copie.
//
// Blocs : enfants de <body> entre la barre de navigation fixe et le pied (le relevé n'a pas de <main>), un conteneur
// <div> fait seulement de <section> étant déballé. Tête du premier bloc : surtitre (p.text-eyebrow-lead), titre (h1),
// filet (div border-t après le h1), faisceau (canvas), chapeau (p text-lg leading-8), actions (rangée de boutons).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const PAGES = {
  enterprise: { url: '/enterprise', cles: ['tete', 'customers', 'business', 'quotes', 'security', 'deployment', 'plans'] },
  safety: { url: '/safety', cles: ['tete', 'commitments', 'model-cards', 'lifecycle', 'report'] },
  'contact-sales': { url: '/contact-sales', cles: ['tete', 'formulaire'] },
  'privacy-policy': { url: '/legal/privacy-policy', cles: ['tete-et-texte'] },
};

export function lireReleve(texte) {
  const racine = { prof: -1, tag: 'racine', enfants: [] };
  const pile = [racine];
  for (const ligne of texte.split('\n')) {
    if (!ligne.trim() || ligne.startsWith('URL ')) continue;
    const prof = Math.floor((ligne.length - ligne.trimStart().length) / 2);
    const m = ligne.trim().match(/^([a-z0-9-]+)(#\S+)?(?: \[([^\]]*)\])?(.*)$/);
    if (!m) continue;
    const [, tag, ident, classes = '', reste = ''] = m;
    const n = { prof, tag, id: ident ? ident.slice(1) : null, classes, reste, texte: (reste.match(/«(.*)»/) || [])[1] ?? null, enfants: [] };
    while (pile.at(-1).prof >= prof) pile.pop();
    pile.at(-1).enfants.push(n);
    pile.push(n);
  }
  return racine;
}
const tous = function* (n) { yield n; for (const e of n.enfants) yield* tous(e); };

export function squelette(texte) {
  const body = lireReleve(texte).enfants.find((x) => x.tag === 'body');
  let blocs = body.enfants.filter((e) => {
    if (e.tag === 'footer' || e.tag === 'next-route-announcer') return false;
    if (e.tag === 'header' && /\bfixed\b/.test(e.classes)) return false; // barre de navigation
    if (e.tag === 'div' && ((!e.classes && !e.enfants.length) || /\bhidden\b/.test(e.reste) || (e.id || '').startsWith('_R_'))) return false;
    if (e.tag === 'section' && /Notifications/.test(e.reste)) return false;
    if (e.tag === 'div' && !e.classes && !e.id && ![...tous(e)].some((x) => ['h1', 'h2', 'section'].includes(x.tag))) return false;
    return true;
  });
  blocs = blocs.flatMap((b) => {
    const secs = b.enfants.filter((x) => x.tag === 'section');
    return b.tag === 'div' && secs.length >= 2 && secs.length === b.enfants.length ? secs : [b];
  });
  const decrire = (b) => {
    const h = [...tous(b)].find((x) => x.tag === 'h1' || x.tag === 'h2');
    const surtitre = [...tous(b)].find((x) => x.tag === 'p' && x.texte && /text-sm leading-4 font-medium|text-eyebrow/.test(x.classes));
    return { balise: b.tag, id: b.id, aria: (b.reste.match(/aria="([^"]+)"/) || [])[1] ?? null, surtitre: surtitre?.texte ?? null,
      titre: h ? `${h.tag}: ${(h.texte || '').trim().slice(0, 60)}` : null, formulaire: [...tous(b)].some((x) => x.tag === 'form') };
  };
  const tete = [];
  let h1 = false;
  for (const x of tous(blocs[0])) {
    const c = x.classes;
    let r = null;
    if (x.tag === 'p' && /text-eyebrow-lead/.test(c)) r = 'surtitre';
    else if (x.tag === 'h1') { r = 'titre'; h1 = true; }
    else if (x.tag === 'div' && c === 'border-primary/8 border-t' && h1) r = 'filet';
    else if (x.tag === 'canvas') r = 'faisceau';
    else if (x.tag === 'p' && /text-lg leading-8/.test(c)) r = 'chapeau';
    else if (x.tag === 'div' && /flex-wrap items-center gap-x-4/.test(c)) r = 'actions';
    if (r && tete.at(-1) !== r) tete.push(r);
  }
  const footer = body.enfants.find((x) => x.tag === 'footer');
  return { blocs: blocs.map(decrire), tete, piedFaisceau: Boolean(footer && [...tous(footer)].some((x) => x.tag === 'canvas')) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [dom, sortie = path.join(path.dirname(new URL(import.meta.url).pathname), 'reference-spacexsi.json')] = process.argv.slice(2);
  if (!dom) { console.error('usage : node scripts/structure/squelette-reference.mjs <dossier dom> [sortie.json]'); process.exit(2); }
  const out = { source: '_design-system/reference/spacexsi-2026-12-02/dom (relevé du 02/12/2026)', extrait: 'scripts/structure/squelette-reference.mjs', pages: {} };
  for (const [nom, { url, cles }] of Object.entries(PAGES)) {
    const brut = fs.readFileSync(path.join(dom, `${nom}.txt`));
    if (!brut.length) throw new Error(`${nom}.txt vide (relevé évincé par iCloud ?)`);
    const s = squelette(brut.toString('utf8'));
    if (s.blocs.length !== cles.length) throw new Error(`${nom} : ${s.blocs.length} blocs relevés, ${cles.length} clés prévues`);
    out.pages[nom] = { url, fichier: `dom/${nom}.txt`, md5: crypto.createHash('md5').update(brut).digest('hex'),
      blocs: s.blocs.map((b, i) => ({ cle: cles[i], ...b })), tete: s.tete, fin: { dernierBloc: cles.at(-1), faisceauPied: s.piedFaisceau } };
  }
  fs.writeFileSync(sortie, JSON.stringify(out, null, 1) + '\n');
  for (const [nom, p] of Object.entries(out.pages)) console.log(nom, p.blocs.length, 'blocs', p.blocs.map((b) => b.cle).join(' · '), '| tête', p.tete.join(' → '));
}
