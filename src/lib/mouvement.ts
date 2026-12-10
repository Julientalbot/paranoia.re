/**
 * Inventaire du mouvement après passage à la charte v4 (référence : mouvement/mouvement.json).
 *
 * RETIRÉ (aucun équivalent dans la référence) :
 *  - entrée mot à mot des titres (HeroHeadline, keyframes xo-hl-*) ; mot tournant ;
 *  - survols de cartes (bordure éclaircie, xo-card-shimmer), « progressive blur » des consoles ;
 *  - voile flou et ombre de l'en-tête au défilement ; défilement adouci ;
 *  - quadrillage scintillant (GridShimmer, lignes cyan/bleu/violet de la page transparence) ;
 *  - pastille pulsante LivePulse (devenue une étiquette fixe) ; caret clignotant ;
 *  - déroulé des consoles et de l'avant / après (texte posé d'emblée, à l'état final : la référence
 *    n'anime jamais l'entrée du texte).
 *  - bouton « Mettre les animations en pause » du pied (la référence n'en a pas) ;
 *    reste le mouvement réduit du système, respecté comme dans la référence.
 * GARDÉ : boutons (fond 150 ms, chevron → flèche 150 ms : hampe 0 → 1, pointe +3 px, appui 0,98 en 75 ms), bascule 150 ms,
 * ouverture du menu du téléphone (fondu et descente de 8 px, 250 ms, courbe (0, 0, 0.2, 1), ajoutée le 10/12/2026),
 * faisceau commun (figé par le moteur en mouvement réduit, hors écran et onglet caché).
 */
export {};
