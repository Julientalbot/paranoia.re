// Mêmes règles sur le HTML construit et sur les réponses de la sonde, sans accès réseau ici.
export const MOTS_INTERDITS = /plus puissante|most powerful|LimitedAvailability|tiers de confiance|sécuris|\blégal(e|ement)?\b|conform|en essai\b|\b(GPT|Claude|Gemini|Fable|Mistral|Llama|Grok)[- ]?\d/i;

export function verifierPage(p, h, verifier) {
  const interdit = h.match(MOTS_INTERDITS);
  verifier(!interdit, `${p} : mot interdit « ${interdit?.[0]} »`);
  if (p === 'mentions-legales/index.html') {
    verifier(/<section class="heros conteneur heros--legal"[^>]*>\s*<p class="surtitre-tete">Éditeur et hébergeur<\/p>\s*<h1\b/.test(h), 'mentions-legales/index.html : surtitre « Éditeur et hébergeur » attendu au-dessus du titre');
  }
  const en = p === 'en/index.html';
  verifier(h.includes(`<html lang="${en ? 'en' : 'fr'}"`), `${p} : langue inattendue pour les quatre maisons`);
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
