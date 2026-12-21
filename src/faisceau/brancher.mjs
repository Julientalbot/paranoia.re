/**
 * Branche un faisceau sur chaque [data-faisceau] de la page, avec une pause globale.
 *
 *   <link rel="stylesheet" href="/faisceau/faisceau.css">
 *   <script type="module" src="/faisceau/brancher.mjs"></script>
 *
 * Attributs de l'emplacement :
 *   data-faisceau="<motif>"            motif (vide = trajectoire) ; voir MOTIFS
 *   data-faisceau-graine="1"           graine du dessin (entier)
 *   data-faisceau-theme="auto"         auto (défaut) | clair | sombre
 *   data-faisceau-variante="pied"      pied de page : à l'encre, demi-vitesse, 30 i/s, sans démarrage
 *   data-faisceau-variante="panneau"   droite d'un panneau noir : thème sombre forcé, fondu à gauche
 *   data-faisceau-debord="gauche|128|" sort d'un conteneur centré (voir faisceau.css)
 *   data-faisceau-monte                posé par ce script quand le canevas tourne (retire le repli SVG)
 *
 * Pause globale (bouton « Mettre les animations en pause » des sites de Julien) :
 *   - attribut data-motion-paused sur <html> (celui que pose déjà julientalbot.com) : présent = pause ;
 *   - ou événements : document.dispatchEvent(new Event('faisceau:pause')) / new Event('faisceau:reprendre') ;
 *   - ou window.faisceaux.pause() / window.faisceaux.reprendre().
 * Le mouvement réduit du système, l'onglet caché et la sortie d'écran sont gérés par monterFaisceau.
 *
 * Importé, le module branche la page tout seul (une fois le DOM prêt) ; brancher() peut être
 * rappelé après l'ajout de contenu (il ignore les emplacements déjà montés).
 */
import { monterFaisceau, MOTIFS } from './faisceau.mjs'

export const ATTRIBUT_PAUSE = 'data-motion-paused'

const montes = new Map() // élément → { f, pauseLocale }
let pauseGlobale = false
let ecoute = false

function appliquer() {
  for (const { f } of montes.values()) {
    if (pauseGlobale) f.pause()
    else f.reprendre()
  }
}

function ecouter() {
  if (ecoute) return
  ecoute = true
  const html = document.documentElement
  pauseGlobale = html.hasAttribute(ATTRIBUT_PAUSE)
  new MutationObserver(() => {
    const p = html.hasAttribute(ATTRIBUT_PAUSE)
    if (p !== pauseGlobale) { pauseGlobale = p; appliquer() }
  }).observe(html, { attributes: true, attributeFilter: [ATTRIBUT_PAUSE] })
  document.addEventListener('faisceau:pause', () => { pauseGlobale = true; appliquer() })
  document.addEventListener('faisceau:reprendre', () => { pauseGlobale = html.hasAttribute(ATTRIBUT_PAUSE); appliquer() })
}

export function brancher(racine = document) {
  ecouter()
  for (const el of racine.querySelectorAll('[data-faisceau]')) {
    if (montes.has(el)) continue
    const motif = el.getAttribute('data-faisceau') || 'trajectoire'
    if (!MOTIFS.includes(motif)) {
      console.warn(`faisceau : motif inconnu « ${motif} » (${MOTIFS.join(', ')})`)
      continue
    }
    let canvas = el.querySelector('canvas')
    if (!canvas) { canvas = document.createElement('canvas'); el.appendChild(canvas) }
    const pied = el.getAttribute('data-faisceau-variante') === 'pied'
    const f = monterFaisceau(canvas, {
      motif,
      graine: Number(el.getAttribute('data-faisceau-graine') || 1),
      theme: el.getAttribute('data-faisceau-theme') || 'auto',
      ...(pied ? { vitesse: 0.5, cadence: 30, demarrage: false, revelation: false } : {}),
    })
    if (pauseGlobale) f.pause()
    montes.set(el, { f })
    el.setAttribute('data-faisceau-monte', '')
  }
  return controle
}

export const controle = {
  pause() { pauseGlobale = true; appliquer() },
  reprendre() { pauseGlobale = document.documentElement.hasAttribute(ATTRIBUT_PAUSE); appliquer() },
  detruire() {
    for (const [el, { f }] of montes) { f.detruire(); el.removeAttribute('data-faisceau-monte') }
    montes.clear()
  },
  get nombre() { return montes.size },
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.faisceaux = controle
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => brancher(), { once: true })
  else brancher()
}
