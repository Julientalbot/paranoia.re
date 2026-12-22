// Identité de paranoia.re, charte v4 : favicon, logotypes, image de partage et visuels des réseaux,
// en noir et blanc (le point du logotype perd son cyan et prend la couleur du « P » ; rien n'est redessiné).
//
// Usage : PLAYWRIGHT_DIR=<node_modules contenant playwright> [CHROMIUM=<chrome>] node scripts/identite.mjs
//   Chaque visuel est d'abord écrit en SVG (source), puis rendu en PNG par Chromium avec Geist
//   (fichiers @fontsource-variable du dépôt). Sans PLAYWRIGHT_DIR, seuls les SVG sont écrits.
//   SEULEMENT=partage : n'écrit que les images de partage des pages (le reste, déposé à la main sur les réseaux, ne bouge pas).
//
// Cache : /favicon*, /logo* et /social/* sont servis avec un cache immuable d'un an (vercel.json).
// Un fichier réécrit sous le même nom resterait ancien chez les visiteurs et dans les caches des réseaux :
// chaque visuel v4 porte donc un nom versionné (suffixe -v4) et les anciens fichiers restent en place.
// L'image de partage des pages suit la même règle depuis sa publication du 07/12 : social/partage.png (accroche
// « Réduire l’exposition avant l’envoi. ») reste en place ; social/partage-v2.png (accroche du 09/12 matin, jamais publiée)
// reste aussi ; l'accroche éprouvée du 09/12 après-midi (paranoia-3) est social/partage-v3.png.
//
// Composition (référence spacexsi.com, jetons de src/styles/tokens.css) : page papier #f4f5f6 ou noire,
// logotype + nom en capitales (Geist 500, +2 %), sur-titre de tête (cobalt en clair, blanc 60 % en sombre),
// titre Geist 475 à −2 %, texte 14 en 450 à +1 % (poids optique v4.1 du 22/12), filet d'une unité avec le tiret rouge, texte à 60 %, faisceau fixe
// du moteur commun (src/faisceau/faisceau.mjs, faisceauSVG) sous le filet, en fondu vers la gauche
// (sauf images de partage : depuis le bord gauche, sans fondu, texte sur bandeau).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = (...p) => path.join(racine, 'public', ...p);
const { faisceauSVG } = await import(pathToFileURL(path.join(racine, 'src/faisceau/faisceau.mjs')).href);

// Valeurs de src/styles/tokens.css (charte v4).
const THEMES = {
  clair: { fond: '#f4f5f6', encre: '#000000', encre2: 'rgb(0 0 0 / 0.6)', filet: 'rgb(0 0 0 / 0.08)', surtitre: '#0055ff', carte: '#ffffff', bandeau: '#ffffff' },
  sombre: { fond: '#000000', encre: '#ffffff', encre2: 'rgb(255 255 255 / 0.6)', filet: 'rgb(255 255 255 / 0.08)', surtitre: 'rgb(255 255 255 / 0.6)', carte: '#141414', bandeau: '#141414' },
};
const COBALT = '#0055ff';
const SIGNAL = '#ff1a1a';
const POLICE = "'Geist Variable', Geist, ui-sans-serif, system-ui, sans-serif";
const MONO = "'Geist Mono Variable', 'Geist Mono', ui-monospace, monospace";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Logotype existant (carré à coins arrondis + « P » Arial Black + point), dessin d'origine (origin/main,
// public/logo-mark.svg, favicon.svg, logo.svg : mêmes coordonnées et rayons), sans couleur.
// RÈGLE UNIQUE PARANOIA : le point prend toujours la couleur du « P » (la contre-forme de la tuile) :
// tuile blanche → P et point noirs (carré clair, décision de Julien du 22/12/2026) ; tuile sombre → P et point blancs ; mot-symbole → texte et point de même couleur.
// Favicon : lettre et point agrandis de 1,35 autour de leur centre, la tuile blanche ne se voyant pas sur un onglet clair.
const POINT = { marque: { cx: 96, cy: 89, r: 11 }, favicon: { cx: 98, cy: 90, r: 11 } }; // favicon : 49/45/5,5 sur 64, ×2
const marque = (taille, rx, fond, lettre, point = POINT.marque, agrandi = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}" viewBox="0 0 128 128" role="img" aria-labelledby="title">
  <title id="title">Paranoia</title>
  <rect width="128" height="128" rx="${rx}" fill="${fond}"/>
  ${agrandi ? '<g transform="translate(64 64) scale(1.35) translate(-69 -65)">' : ''}<text x="28" y="91" fill="${lettre}" font-family="Arial Black, Helvetica Neue, Arial, sans-serif" font-size="82" font-weight="900">P</text>
  <circle cx="${point.cx}" cy="${point.cy}" r="${point.r}" fill="${lettre}"/>${agrandi ? '</g>' : ''}
</svg>
`;
const motMarque = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="260" viewBox="0 0 760 260" role="img" aria-labelledby="title">
  <title id="title">Paranoia</title>
  <rect width="760" height="260" fill="#ffffff"/>
  <text x="58" y="166" fill="#000000" font-family="Arial Black, Helvetica Neue, Arial, sans-serif" font-size="112" font-weight="900">Paranoia</text>
  <circle cx="636" cy="145" r="21" fill="#000000"/>
</svg>
`;
// Logotype posé dans une composition : même dessin, tuile au fond du bandeau, P et point à l'encre.
const marqueEn = (x, y, taille, t) => `<svg x="${x}" y="${y}" width="${taille}" height="${taille}" viewBox="0 0 128 128"><rect width="128" height="128" rx="22" fill="${t.bandeau}"/><text x="28" y="91" fill="${t.encre}" font-family="Arial Black, Helvetica Neue, Arial, sans-serif" font-size="82" font-weight="900">P</text><circle cx="${POINT.marque.cx}" cy="${POINT.marque.cy}" r="${POINT.marque.r}" fill="${t.encre}"/></svg>`;

/**
 * Composition v4 d'un visuel. u = unité (1 px de la référence à cette échelle).
 * texte : { surtitre, lignes: [titre…], sous, x, yMarque, y, filetFin } ; demo : blocs à droite (facultatif).
 * partage : images de partage des pages (modèle reseaux/gabarits/carte-x-take-over.html) : le faisceau part du bord gauche
 * de l'image et s'effile à la fin du filet ; texte à 60 % sur bandeau, adresse à la marge du filet.
 */
function composer({ largeur: W, hauteur: H, theme, u, texte, demo, graine = 1, faisceauHaut, partage = false }) {
  const t = THEMES[theme];
  const x0 = texte.x;
  let y = texte.y;
  const corps = [];
  const tm = 24 * u;
  corps.push(marqueEn(x0, texte.yMarque, tm, t));
  corps.push(`<text x="${x0 + tm + 8 * u}" y="${texte.yMarque + tm * 0.72}" fill="${t.encre}" font-family="${POLICE}" font-weight="500" font-size="${14 * u}" letter-spacing="${0.02 * 14 * u}">PARANOIA</text>`);
  corps.push(`<text x="${x0}" y="${y}" fill="${t.surtitre}" font-family="${POLICE}" font-weight="450" letter-spacing="${0.01 * 14 * u}" font-size="${14 * u}">${esc(texte.surtitre)}</text>`);
  y += 8 * u + 32 * u;
  for (const l of texte.lignes) { corps.push(`<text x="${x0}" y="${y}" fill="${t.encre}" font-family="${POLICE}" font-weight="475" letter-spacing="${-0.02 * 32 * u}" font-size="${32 * u}">${esc(l)}</text>`); y += 40 * u; }
  y += 16 * u - 40 * u + 10 * u;
  const filetFin = texte.filetFin ?? W - x0;
  corps.push(`<rect x="${x0}" y="${y}" width="${filetFin - x0}" height="${u}" fill="${t.filet}"/><rect x="${x0}" y="${y}" width="${8 * u}" height="${u}" fill="${SIGNAL}"/>`);
  const yFilet = y;
  if (texte.sous) {
    y += 24 * u + 14 * u;
    // Bandeau du site : il commence à la marge, texte à 8 u du bord, 24 u de haut ; largeur posée au rendu, d'après le texte mesuré.
    if (partage) corps.push(`<rect data-bandeau="${8 * u}" x="${x0}" y="${y - 17 * u}" width="0" height="${24 * u}" fill="${t.bandeau}"/>`);
    corps.push(`<text x="${partage ? x0 + 8 * u : x0}" y="${y}" fill="${t.encre2}" font-family="${POLICE}" font-weight="450" letter-spacing="${0.01 * 14 * u}" font-size="${14 * u}">${esc(texte.sous)}</text>`);
  }
  corps.push(`<text x="${partage ? filetFin : W - 24 * u}" y="${H - 20 * u}" text-anchor="end" fill="${t.encre2}" font-family="${POLICE}" font-weight="450" letter-spacing="${0.01 * 14 * u}" font-size="${14 * u}">paranoia.re</text>`);
  // Blocs avant / après (contenu des anciens visuels) : cartes, la version relue marquée d'une barre cobalt.
  if (demo) {
    let yd = demo.y;
    for (const b of demo.blocs) {
      const hb = (b.lignes.length * 24 + 16 + 24) * u;
      corps.push(`<rect x="${demo.x}" y="${yd}" width="${demo.largeur}" height="${hb}" fill="${t.carte}"/>`);
      if (b.retenu) corps.push(`<rect x="${demo.x}" y="${yd}" width="${2 * u}" height="${hb}" fill="${COBALT}"/>`);
      corps.push(`<text x="${demo.x + 16 * u}" y="${yd + 24 * u}" fill="${t.encre2}" font-family="${POLICE}" font-weight="450" letter-spacing="${0.01 * 12 * u}" font-size="${12 * u}">${esc(b.titre)}</text>`);
      b.lignes.forEach((l, i) => {
        const yl = yd + 22 * u + 24 * u * (i + 1);
        corps.push(`<text x="${demo.x + 16 * u}" y="${yl}" fill="${t.encre}" font-family="${MONO}" font-size="${13 * u}">${esc(l.texte)}</text>`);
        if (l.etiquette) {
          const le = (l.etiquette.length * 7.4 + 12) * u;
          corps.push(`<rect x="${demo.x + demo.largeur - 16 * u - le}" y="${yl - 13 * u}" width="${le}" height="${18 * u}" fill="${COBALT}"/><text x="${demo.x + demo.largeur - 16 * u - le / 2}" y="${yl}" text-anchor="middle" fill="#ffffff" font-family="${POLICE}" font-weight="600" font-size="${11 * u}" letter-spacing="${0.025 * 11 * u}">${esc(l.etiquette.toUpperCase())}</text>`);
        }
      });
      yd += hb + u;
    }
  }
  // Faisceau fixe sous le filet et le texte, en fondu vers la gauche : jamais derrière un texte.
  const fy = faisceauHaut ?? (texte.sous ? y + 12 * u : yFilet + u); // sous le texte à 60 %, qui n'est pas sur bandeau
  const fh = Math.max(H - fy, 120);
  // Partage : tracé du modèle (1242 × 307, même proportion et même épaisseur relative), jamais écrasé ; le bas sort de l'image.
  const dessin = partage
    ? { largeur: 1242, hauteur: 307, largeurAffichee: filetFin, hauteurAffichee: Math.round(filetFin * 307 / 1242) }
    : { largeur: W, hauteur: fh };
  const fsvg = faisceauSVG({ motif: 'trajectoire', ...dessin, theme, graine, fond: false })
    .replace(/^<svg /, `<svg x="0" y="${partage ? yFilet + u : fy}" `);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Paranoia : ${esc(texte.lignes.join(' '))}">
<defs><linearGradient id="fondu" x1="0" x2="1" y1="0" y2="0"><stop offset="0.3" stop-color="#fff" stop-opacity="0"/><stop offset="0.62" stop-color="#fff" stop-opacity="1"/></linearGradient><mask id="masque"><rect width="${W}" height="${H}" fill="url(#fondu)"/></mask></defs>
<rect width="${W}" height="${H}" fill="${t.fond}"/>
${partage ? fsvg : `<g mask="url(#masque)">${fsvg}</g>`}
${corps.join('\n')}
</svg>
`;
}

const FR = { surtitre: 'Confidentialité des prompts IA · pilote privé', lignes: ['Réduire l’exposition avant l’envoi.'], sous: 'Détecter, masquer, relire. Limites documentées.' };
const carte = (W, H) => composer({ largeur: W, hauteur: H, theme: 'clair', u: 2, texte: { ...FR, x: 72, yMarque: 56, y: Math.round(H * 0.4) } });
// Accueils du 13/12, charte v4.1 (v5 le 22/12 : poids optique, faisceau 1.1.0). Les versions antérieures restent disponibles pour les liens en cache.
const PARTAGE = [
  { fichier: 'social/partage-v6', surtitre: 'Logiciel en développement', lignes: ['Retirer les noms de vos clients', 'd’un texte avant de l’envoyer', 'à une IA.'], sous: 'Avant l’envoi, vérifiez si le contexte peut identifier votre client.' },
  { fichier: 'social/partage-en-v6', surtitre: 'Software in development', lignes: ['Remove your clients’ names', 'from a text before sending it', 'to an AI.'], sous: 'Before sending, check whether the context could identify your client.' },
];
const VISUELS = [
  ...PARTAGE.map(({ fichier, ...texte }) => ({ fichier, w: 1200, h: 630, svg: () => composer({ largeur: 1200, hauteur: 630, theme: 'clair', u: 2, partage: true, texte: { ...texte, x: 72, yMarque: 56, y: 156 } }), source: false })),
  { fichier: 'social/linkedin-share-v5', w: 1200, h: 627, svg: () => carte(1200, 627) },
  { fichier: 'social/x-card-v5', w: 1200, h: 600, svg: () => carte(1200, 600) },
  // Couverture LinkedIn (4200 × 700) : zone du logo de la page, en bas à gauche, laissée libre.
  { fichier: 'social/linkedin-cover-v5', w: 4200, h: 700, svg: () => composer({
    largeur: 4200, hauteur: 700, theme: 'sombre', u: 3, graine: 2, faisceauHaut: 470,
    texte: { surtitre: 'Prompts IA · pilote', lignes: ['Réduire l’exposition avant l’envoi'], sous: 'Détecter, masquer, relire. Limites documentées.', x: 930, yMarque: 96, y: 260, filetFin: 2350 },
    demo: { x: 2430, y: 150, largeur: 1100, blocs: [
      { titre: 'Prompt original', lignes: [{ texte: 'Maya Hoarau · maya@example · K-47B' }] },
      { titre: 'Prompt masqué', retenu: true, lignes: [{ texte: '[Prénom] [Nom] · [Email] · [ID]' }] },
    ] },
  }) },
  // En-tête X (1500 × 500, anglais) : photo de profil, en bas à gauche, laissée libre.
  { fichier: 'social/x-header-v5', w: 1500, h: 500, svg: () => composer({
    largeur: 1500, hauteur: 500, theme: 'sombre', u: 2, graine: 3, faisceauHaut: 360,
    texte: { surtitre: 'Prompts IA', lignes: ['Inspect before', 'sending'], sous: 'Detect, mask, review. Documented limits.', x: 380, yMarque: 48, y: 150, filetFin: 900 },
    demo: { x: 980, y: 110, largeur: 440, blocs: [
      { titre: 'Rules applied', retenu: true, lignes: [{ texte: 'PII', etiquette: 'Masked' }, { texte: 'Secrets', etiquette: 'Masked' }] },
    ] },
  }) },
];
const MARQUE = marque(128, 22, '#ffffff', '#000000');
const ICONES = [
  { fichier: 'favicon-v5', svg: marque(64, 24, '#ffffff', '#000000', POINT.favicon, true), taille: 512, source: true },
  { fichier: 'logo-mark-v5', svg: MARQUE, taille: 1024, source: true },
  { fichier: 'social/linkedin-profile-v5', svg: MARQUE, taille: 400 },
  { fichier: 'social/x-profile-v5', svg: MARQUE, taille: 400 },
];

const partageSeul = process.env.SEULEMENT === 'partage';
if (partageSeul) { VISUELS.splice(PARTAGE.length); ICONES.length = 0; }
const svgs = new Map(VISUELS.map((v) => [v.fichier, v.svg()]));
for (const v of VISUELS) if (v.source !== false) fs.writeFileSync(pub(v.fichier + '.svg'), svgs.get(v.fichier));
for (const ic of ICONES) if (ic.source) fs.writeFileSync(pub(ic.fichier + '.svg'), ic.svg);
if (!partageSeul) fs.writeFileSync(pub('logo-v5.svg'), motMarque);
// Anciens noms réécrits au premier passage (sans le point) : remis d'accord avec la règle, contenu identique à la dernière version.
// Ils ne sont plus cités par les pages ; les visiteurs qui les ont en cache gardent l'ancienne version.
const ANCIENS = { 'favicon': 'favicon-v5', 'logo-mark': 'logo-mark-v5', 'logo': 'logo-v5', 'social/linkedin-share': 'social/linkedin-share-v5', 'social/x-card': 'social/x-card-v5' };
const copierAnciens = (ext) => { for (const [ancien, v4] of Object.entries(ANCIENS)) if (fs.existsSync(pub(v4 + ext)) && (ext === '.png' || !ancien.startsWith('social/'))) fs.copyFileSync(pub(v4 + ext), pub(ancien + ext)); };
if (!partageSeul) copierAnciens('.svg');

const dossier = process.env.PLAYWRIGHT_DIR;
if (!dossier) {
  console.log('SVG écrits. PNG non rendus : définir PLAYWRIGHT_DIR (dossier node_modules contenant playwright).');
  process.exit(0);
}
const b64 = (f) => fs.readFileSync(path.join(racine, 'node_modules/@fontsource-variable', f)).toString('base64');
const polices = `@font-face{font-family:'Geist Variable';src:url(data:font/woff2;base64,${b64('geist/files/geist-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900}`
  + `@font-face{font-family:'Geist Mono Variable';src:url(data:font/woff2;base64,${b64('geist-mono/files/geist-mono-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900}`;
const { chromium } = createRequire(path.join(dossier, 'x.js'))('playwright');
const navigateur = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const rendre = async (svg, w, h, fichier, transparent = false) => {
  const page = await navigateur.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(`<html><head><style>${polices}html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${svg}</body></html>`, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.load("500 20px 'Geist Variable'"); await document.fonts.load("20px 'Geist Mono Variable'"); await document.fonts.ready;
    for (const r of document.querySelectorAll('[data-bandeau]')) r.setAttribute('width', r.nextElementSibling.getComputedTextLength() + 2 * r.dataset.bandeau); });
  await page.screenshot({ path: pub(fichier), omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
  await page.close();
  console.log('écrit', fichier);
};
for (const v of VISUELS) await rendre(svgs.get(v.fichier), v.w, v.h, v.fichier + '.png');
for (const ic of ICONES) await rendre(ic.svg.replace(/width="\d+" height="\d+"/, `width="${ic.taille}" height="${ic.taille}"`), ic.taille, ic.taille, ic.fichier + '.png', true);
if (!partageSeul) await rendre(motMarque.replace('width="760" height="260"', 'width="1520" height="520"'), 1520, 520, 'logo-v5.png');
await navigateur.close();
if (!partageSeul) copierAnciens('.png');
