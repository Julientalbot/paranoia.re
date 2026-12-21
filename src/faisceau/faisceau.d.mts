// Types du module faisceau 1.1.0 (pour les sites en TypeScript : julientalbot.com, talaria.re…).
export type Motif = 'trajectoire' | 'rangees' | 'ondes' | 'perspective' | 'orbites' | 'paraboles' | 'sillage' | 'ruban'
export type Theme = 'auto' | 'clair' | 'sombre'

export const VERSION: string
export const MOTIFS: readonly Motif[]

export interface OptionsCanevas {
  motif?: Motif
  theme?: Theme
  graine?: number
  /** multiplicateur d'opacité, 0 à 1 (1 = 40 % par famille) */
  opacite?: number
  /** lignes par famille (40 par défaut) */
  lignes?: number
  /** épaisseur du trait en px CSS (défaut : un pixel physique, 1 px en 1×, 0,5 px en 2×) */
  epaisseur?: number | null
  /** multiplicateur de vitesse (1 = 21 px/s le long des lignes) */
  vitesse?: number
  /** images par seconde au plus (60 par défaut) */
  cadence?: number
  /** démarrage ×10 qui retombe sur 6 s (true par défaut) */
  demarrage?: boolean
  /** révélation en 1 200 ms (true par défaut) */
  revelation?: boolean
  /** 'auto' (défaut) lit data-faisceau-variante sur l'emplacement ; pied = encre ; panneau = thème sombre forcé */
  variante?: 'auto' | 'tete' | 'pied' | 'panneau'
}

export interface Faisceau {
  pause(): void
  reprendre(): void
  detruire(): void
}

export function monterFaisceau(canvas: HTMLCanvasElement, options?: OptionsCanevas): Faisceau

export interface OptionsSVG {
  motif?: Motif
  largeur?: number
  hauteur?: number
  theme?: 'clair' | 'sombre'
  graine?: number
  opacite?: number
  lignes?: number
  epaisseur?: number
  /** rectangle de fond du thème (true par défaut) */
  fond?: boolean
  /** 'bas' : éteint les 22 % du bas ; 'gauche' : éteint les 40 % de gauche */
  fondu?: 'bas' | 'gauche' | null
  /** tout à l'encre du thème (pied de page) */
  encre?: boolean
  /** motif trajectoire : hauteur de la montée (1 par défaut, 0.46 au pied) */
  cambrure?: number
  /** taille d'affichage, ex. '210mm' (sinon largeur/hauteur en px) */
  largeurAffichee?: string | number
  hauteurAffichee?: string | number
}

export function faisceauSVG(options?: OptionsSVG): string

export interface Ligne {
  famille: 'bleu' | 'rouge'
  points: number[]
  tiret: number
  periode: number
  decalage: number
}
export function geometrie(motif: Motif, largeur: number, hauteur: number, graine?: number, lignes?: number, reglages?: { cambrure?: number }): {
  motif: Motif
  largeur: number
  hauteur: number
  lignes: Ligne[]
}
