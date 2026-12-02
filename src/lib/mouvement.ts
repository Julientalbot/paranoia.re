/**
 * Inventaire du mouvement après passage à la charte v4 (référence : mouvement/mouvement.json).
 *
 * RETIRÉ (aucun équivalent dans la référence) :
 *  - entrée mot à mot des titres (HeroHeadline, keyframes xo-hl-*) ; mot tournant ;
 *  - survols de cartes (bordure éclaircie, xo-card-shimmer), « progressive blur » des consoles ;
 *  - voile flou et ombre de l'en-tête au défilement ; défilement adouci ;
 *  - quadrillage scintillant (GridShimmer, lignes cyan/bleu/violet de la page transparence) ;
 *  - pastille pulsante LivePulse (devenue une étiquette fixe) ; caret clignotant ;
 *  - boucle infinie des consoles et des bulles (elles se déroulent une seule fois).
 * GARDÉ (porte le sens du produit : un contrôle en cours) :
 *  - déroulé des consoles (lignes + progression cobalt) et de l'avant / après ;
 *    apparition 400 ms (--v4-duree-apparition), courbe unique --v4-courbe ;
 *  - boutons : fond 150 ms, chevron → flèche 150 ms, appui 0,98 en 75 ms ; bascule 150 ms.
 * FIGÉ à l'état final : prefers-reduced-motion, ou bouton « Mettre les animations en pause » du pied.
 */
/**
 * Mouvement du site (charte v4). Une seule règle : les consoles qui montrent un contrôle
 * en cours se déroulent UNE fois quand elles entrent à l'écran, puis restent à l'état final.
 * Elles sont figées à l'état final si l'appareil demande moins de mouvement
 * (prefers-reduced-motion) ou si la personne a mis les animations en pause (bouton du pied,
 * mémorisé dans localStorage « paranoia-motion »).
 */
export const CLE_MOUVEMENT = 'paranoia-motion';
export const EVENEMENT_MOUVEMENT = 'paranoia:mouvement';

/** Rythme du déroulé (ms) : contenu, pas décor. Une ligne apparaît en 400 ms (--v4-duree-apparition). */
export const RYTHME = { depart: 400, ligne: 500, etape: 800, bloc: 850 } as const;

export function delaiEtape(step: { prompt?: string } | undefined): number {
  if (!step) return RYTHME.ligne;
  return step.prompt === '◆' || step.prompt === '✓' ? RYTHME.etape : RYTHME.ligne;
}

export function mouvementCoupe(): boolean {
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.motion === 'paused'
  );
}

export function surChangementMouvement(cb: () => void): void {
  window.addEventListener(EVENEMENT_MOUVEMENT, cb);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', cb);
}

/** Déroule `n` étapes une fois, à l'entrée à l'écran ; `fin()` fige l'état final. */
export function deroulerUneFois(
  el: HTMLElement,
  n: number,
  montrer: (i: number) => void,
  delai: (i: number) => number,
  fin: () => void,
): void {
  let timer = 0;
  let i = 0;
  let fini = false;
  const terminer = () => {
    if (timer) window.clearTimeout(timer);
    timer = 0;
    fini = true;
    fin();
  };
  const suivante = () => {
    if (i >= n) { fini = true; return; }
    montrer(i);
    const d = delai(i);
    i++;
    timer = window.setTimeout(suivante, d);
  };
  if (mouvementCoupe()) { terminer(); return; }
  surChangementMouvement(() => { if (!fini && mouvementCoupe()) terminer(); });
  const obs = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      obs.disconnect();
      if (!fini && !timer) timer = window.setTimeout(suivante, RYTHME.depart);
    }
  }, { threshold: 0 });
  obs.observe(el);
}
