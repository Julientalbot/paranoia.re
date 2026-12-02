// Identité de paranoia.re, charte v4 : favicon, logotypes et images de partage, en noir et blanc
// (le point cyan du logotype est retiré ; le logotype n'est pas redessiné).
//
// Usage : node scripts/identite.mjs
//   Les SVG sont écrits directement ; les PNG sont rendus par Chromium (Playwright).
//   Playwright n'est pas une dépendance du dépôt : indiquer son dossier node_modules par
//   PLAYWRIGHT_DIR=/chemin/vers/node_modules (et, si besoin, CHROMIUM=/chemin/vers/chrome).
//
// Image de partage (1200 × 630) : page papier #f4f5f6, sur-titre cobalt, titre 500 sans
// interlettrage, filet d'1 px avec le tiret rouge 8 × 1 px (à l'échelle ×2), coin bas gauche vide.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = (...p) => path.join(racine, 'public', ...p);

// Valeurs de src/styles/tokens.css (charte v4).
const V = { fond: '#f4f5f6', encre: '#000000', blanc: '#ffffff', cobalt: '#0055ff', signal: '#ff1a1a', filet: 'rgb(0 0 0 / 0.08)', encre2: 'rgb(0 0 0 / 0.6)' };

// Logotype existant (carré à coins arrondis + « P » Arial Black), sans le point de couleur.
const marque = (taille, rx, fond, lettre) => `<svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}" viewBox="0 0 128 128" role="img" aria-labelledby="title">
  <title id="title">Paranoia</title>
  <rect width="128" height="128" rx="${rx}" fill="${fond}"/>
  <text x="28" y="91" fill="${lettre}" font-family="Arial Black, Helvetica Neue, Arial, sans-serif" font-size="82" font-weight="900">P</text>
</svg>
`;
const motMarque = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="260" viewBox="0 0 760 260" role="img" aria-labelledby="title">
  <title id="title">Paranoia</title>
  <rect width="760" height="260" fill="${V.encre}"/>
  <text x="58" y="166" fill="${V.blanc}" font-family="Arial Black, Helvetica Neue, Arial, sans-serif" font-size="112" font-weight="900">Paranoia</text>
</svg>
`;

fs.writeFileSync(pub('favicon.svg'), marque(64, 24, V.encre, V.blanc));
fs.writeFileSync(pub('logo-mark.svg'), marque(128, 22, V.encre, V.blanc));
fs.writeFileSync(pub('logo.svg'), motMarque);

const geist = path.join(racine, 'node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2');
const partage = ({ largeur, hauteur, surtitre, titre }) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Geist Variable'; src: url('data:font/woff2;base64,${fs.readFileSync(geist).toString('base64')}') format('woff2'); font-weight: 100 900; }
html, body { margin: 0; }
body { width: ${largeur}px; height: ${hauteur}px; background: ${V.fond}; color: ${V.encre}; font-family: 'Geist Variable', sans-serif; position: relative; overflow: hidden; }
.marque { position: absolute; left: 72px; top: 64px; display: flex; align-items: center; gap: 16px; font-weight: 500; font-size: 28px; letter-spacing: 0.02em; text-transform: uppercase; }
.marque svg { width: 48px; height: 48px; display: block; }
.bloc { position: absolute; left: 72px; right: 72px; top: ${Math.round(hauteur * 0.36)}px; }
.surtitre { font-weight: 500; font-size: 28px; line-height: 32px; color: ${V.cobalt}; }
h1 { margin: 16px 0 0; font-weight: 500; font-size: 64px; line-height: 80px; letter-spacing: normal; max-width: 980px; }
.filet { position: relative; height: 2px; background: ${V.filet}; margin-top: 32px; }
.filet::before { content: ''; position: absolute; left: 0; top: 0; width: 16px; height: 2px; background: ${V.signal}; }
.adresse { position: absolute; right: 72px; bottom: 56px; font-weight: 500; font-size: 24px; color: ${V.encre2}; }
</style></head><body>
<div class="marque">${marque(48, 22, V.encre, V.blanc).replace(/<title[^>]*>.*?<\/title>/, '')}<span>Paranoia</span></div>
<div class="bloc"><div class="surtitre">${surtitre}</div><h1>${titre}</h1><div class="filet"></div></div>
<div class="adresse">paranoia.re</div>
</body></html>`;

const TEXTE = { surtitre: 'Confidentialité des prompts IA · pilote privé', titre: 'Réduire l’exposition avant l’envoi.' };
const IMAGES = [
  { fichier: 'social/partage.png', largeur: 1200, hauteur: 630 },
  { fichier: 'social/linkedin-share.png', largeur: 1200, hauteur: 627 },
  { fichier: 'social/x-card.png', largeur: 1200, hauteur: 600 },
];
const ICONES = [
  { fichier: 'favicon.png', svg: 'favicon.svg', taille: 512 },
  { fichier: 'logo-mark.png', svg: 'logo-mark.svg', taille: 1024 },
];

const dossier = process.env.PLAYWRIGHT_DIR;
if (!dossier) {
  console.log('SVG écrits. PNG non rendus : définir PLAYWRIGHT_DIR (dossier node_modules contenant playwright).');
  process.exit(0);
}
const { chromium } = createRequire(path.join(dossier, 'x.js'))('playwright');
const navigateur = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const img of IMAGES) {
  const page = await navigateur.newPage({ viewport: { width: img.largeur, height: img.hauteur }, deviceScaleFactor: 1 });
  await page.setContent(partage({ ...img, ...TEXTE }), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: pub(img.fichier) });
  await page.close();
  console.log('écrit', img.fichier);
}
for (const ic of ICONES) {
  const page = await navigateur.newPage({ viewport: { width: ic.taille, height: ic.taille }, deviceScaleFactor: 1 });
  const svg = fs.readFileSync(pub(ic.svg), 'utf8').replace(/width="\d+" height="\d+"/, `width="${ic.taille}" height="${ic.taille}"`);
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await page.screenshot({ path: pub(ic.fichier), omitBackground: true, clip: { x: 0, y: 0, width: ic.taille, height: ic.taille } });
  await page.close();
  console.log('écrit', ic.fichier);
}
{
  const page = await navigateur.newPage({ viewport: { width: 1520, height: 520 }, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0">${motMarque.replace('width="760" height="260"', 'width="1520" height="520"')}</body></html>`);
  await page.screenshot({ path: pub('logo.png'), clip: { x: 0, y: 0, width: 1520, height: 520 } });
  await page.close();
  console.log('écrit logo.png');
}
await navigateur.close();
