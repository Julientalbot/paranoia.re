// Lecture minimale du HTML construit par Astro (bien formé) : arbre d'éléments, sans dépendance.
// Assez pour le contrôle de structure : balises, attributs, enfants ; le contenu de <script> et <style> est sauté.
const VIDES = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const BRUTS = new Set(['script', 'style']);

export function lireHtml(html) {
  const racine = { tag: '#racine', attrs: {}, enfants: [], parent: null };
  let cur = racine;
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/gi;
  let m;
  while ((m = re.exec(html))) {
    const [, ferme, nom, attrsTexte, auto, texte] = m;
    if (texte !== undefined) { if (texte.trim()) cur.enfants.push({ tag: '#texte', texte, parent: cur }); continue; }
    if (!nom) continue; // commentaire, doctype
    const tag = nom.toLowerCase();
    if (ferme) {
      let n = cur;
      while (n && n.tag !== tag) n = n.parent;
      if (n) cur = n.parent || racine;
      continue;
    }
    const attrs = {};
    for (const a of attrsTexte.matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
    const el = { tag, attrs, enfants: [], parent: cur };
    cur.enfants.push(el);
    if (BRUTS.has(tag)) {
      const fin = html.toLowerCase().indexOf(`</${tag}`, re.lastIndex);
      re.lastIndex = fin === -1 ? html.length : html.indexOf('>', fin) + 1;
      continue;
    }
    if (!VIDES.has(tag) && !auto) cur = el;
  }
  return racine;
}

export const elements = (n) => n.enfants.filter((e) => e.tag[0] !== '#');
export function* descendants(n) { for (const e of elements(n)) { yield e; yield* descendants(e); } }
export const trouver = (n, test) => { for (const e of descendants(n)) if (test(e)) return e; return null; };
export const classes = (e) => (e.attrs?.class || '').split(/\s+/).filter(Boolean);
export const aClasse = (e, c) => classes(e).includes(c);
export const texte = (n) => (n.tag === '#texte' ? n.texte : (n.enfants || []).map(texte).join('')).replace(/\s+/g, ' ').trim();
