/**
 * Faisceau — signature graphique de la charte v4 (Julien Talbot), version 1.0.0.
 *
 * Module ES sans dépendance, navigateur et Node :
 *   monterFaisceau(canvas, options) → { pause, reprendre, detruire }   (navigateur, canevas 2D animé)
 *   faisceauSVG(options)            → chaîne SVG                         (partout, image fixe)
 *   MOTIFS                          → noms des motifs
 *
 * Une seule source du dessin : geometrie(motif, largeur, hauteur, graine, lignes) est une
 * fonction pure qui rend les lignes ; le canevas et le SVG la tracent tous les deux.
 *
 * Grammaire mesurée sur spacexsi.com le 02/12/2026 (mesure/mouvement/RAPPORT.md, mouvement.json) :
 * deux familles de lignes fines, cobalt #0055ff et rouge signal #ff1a1a, 40 % d'opacité,
 * 40 lignes par famille ; tirets bleus 2 sur 4, tirets rouges 3 sur 14 à 20 avec départ
 * aléatoire ; tirets qui avancent lentement ; démarrage ×10 qui retombe sur 6 000 ms
 * (1 − (1 − r)^4) ; révélation 1 200 ms (smoothstep) ; résolution plafonnée à 2× ;
 * arrêt hors écran (marge 200 px) et onglet caché ; mouvement réduit = image fixe.
 * Les dessins (équations, proportions) sont propres à ce module.
 */

export const VERSION = '1.0.0'

export const MOTIFS = Object.freeze([
  'trajectoire',
  'rangees',
  'ondes',
  'perspective',
  'orbites',
  'paraboles',
  'sillage',
])

/* ------------------------------------------------------------------ réglages mesurés */

export const REGLAGES = Object.freeze({
  lignes: 40, // lignes par famille (accueil de la référence)
  bleu: { couleur: '#0055ff', rgb: [0, 85, 255], tiret: 2, periode: 4 },
  rouge: { couleur: '#ff1a1a', rgb: [255, 26, 26], tiret: 3, periodeMin: 14, periodeMax: 20 },
  opacite: { sombre: 0.4, clair: 0.4 },
  // Thème clair : mêmes couleurs et même opacité. Le pixel le plus soutenu de la nappe de
  // référence vaut rgb(146,181,250), soit exactement le cobalt à 40 % sur #f4f5f6 ; la nappe
  // paraît plus pâle (rgb(184,205,248) typique) parce que le trait d'1 px ne couvre pas tout
  // le pixel. Le rouge le plus soutenu, rgb(248,157,158), est le rouge signal à 40 %.
  fond: { clair: '#f4f5f6', sombre: '#000000' },
  // Trait d'un pixel physique : 1 px CSS en 1×, 0,5 px CSS en 2×. C'est le trait le plus fin
  // possible et le moins coûteux (tracé « hairline » : 10 fois moins cher qu'un trait de 2 px
  // physiques en rendu logiciel, mesuré, voir RAPPORT.md). Dans le SVG : 1 unité.
  epaisseur: 1,
  vitesse: 21, // px CSS par seconde le long des lignes (« speed 21 » de la référence)
  demarrage: { facteur: 10, duree: 6000 },
  revelation: 1200,
  dprMax: 2,
  margeHorsEcran: '200px',
})

/* ------------------------------------------------------------------ hasard reproductible */

function hasard(graine) {
  let a = (Math.floor(Number(graine) || 0) ^ 0x9e3779b9) >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const lisse = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}
const r1 = (v) => Math.round(v * 10) / 10

/** Échantillonne y = f(x) de x0 à x1 en points espacés d'environ `pas` px. */
function courbe(f, x0, x1, pas = 20) {
  const n = Math.max(2, Math.ceil(Math.abs(x1 - x0) / pas) + 1)
  const p = []
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1)
    p.push(x, f(x))
  }
  return p
}

/** Garde les morceaux d'une polyligne qui passent dans le cadre élargi de `m` px. */
function decouper(p, W, H, m = 8) {
  const dedans = (i) => p[i] >= -m && p[i] <= W + m && p[i + 1] >= -m && p[i + 1] <= H + m
  const morceaux = []
  let cur = null
  for (let i = 0; i < p.length; i += 2) {
    if (dedans(i)) {
      if (!cur) {
        cur = []
        if (i > 0) cur.push(p[i - 2], p[i - 1]) // un point de raccord hors cadre
      }
      cur.push(p[i], p[i + 1])
    } else if (cur) {
      cur.push(p[i], p[i + 1])
      morceaux.push(cur)
      cur = null
    }
  }
  if (cur) morceaux.push(cur)
  return morceaux.filter((c) => c.length >= 4)
}

/* ------------------------------------------------------------------ les motifs
 * Chaque motif rend deux listes de polylignes (coordonnées en px) : bleu (nappe dense)
 * et rouge (poussière clairsemée). u = x / W, v = y / H.
 */

const DESSINS = {
  /** Courbe qui monte : la nappe part du bas-gauche, s'amincit et file vers le haut-droit. */
  trajectoire(W, H, n, rnd) {
    // axe : part à 42 % de la hauteur au bord gauche et sort par le haut vers 85 % de la largeur
    const yc = (u) => H * (0.42 - 0.47 * (1 - Math.pow(Math.max(0, 1 - u), 1.6)))
    const ec = (u) => H * (0.36 * Math.max(0, 1 - u) + 0.012)
    const bleu = []
    const rouge = []
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) : 0
      const kb = Math.pow(k, 1.9) * (1 + (rnd() - 0.5) * 0.02)
      bleu.push(courbe((x) => { const u = x / W; return yc(u) + ec(u) * 0.5 * kb }, -0.02 * W, 1.02 * W, 22))
      const kr = 0.08 + 1.5 * Math.pow(k, 1.2) + (rnd() - 0.5) * 0.03
      rouge.push(courbe((x) => { const u = x / W; return yc(u) + ec(u) * kr }, -0.02 * W, 1.02 * W, 22))
    }
    return { bleu, rouge }
  },

  /** Rangées qui convergent : des écheveaux de lignes étalés à gauche se resserrent en fuseau à droite. */
  rangees(W, H, n, rnd) {
    const B = 5 // écheveaux
    const par = Math.ceil(n / B)
    const centres = Array.from({ length: B }, (_, b) => W * (0.2 + (0.5 * b) / (B - 1) + (rnd() - 0.5) * 0.06))
    const ligne = (i, dy) => {
      const b = Math.min(B - 1, Math.floor((i * B) / n))
      const j = i - b * par
      const y0 = H * (0.04 + (0.58 * (b + 0.12 + (0.6 * j) / Math.max(1, par - 1))) / B) + dy
      const y1 = H * (0.13 + (0.1 * i) / Math.max(1, n - 1)) + dy * 0.3
      const xc = centres[b] + W * 0.004 * j
      const larg = W * 0.24
      return courbe((x) => y0 + (y1 - y0) * lisse(xc - larg / 2, xc + larg / 2, x), -0.01 * W, 1.01 * W, 16)
    }
    const bleu = []
    const rouge = []
    for (let i = 0; i < n; i++) {
      bleu.push(ligne(i, 0))
      rouge.push(ligne(i, H * (0.008 + 0.01 * rnd())))
    }
    return { bleu, rouge }
  },

  /** Rangées ondulées : une houle dont l'amplitude grandit vers la droite ; nappe bleue en haut,
   *  trois laizes de rouge dessous, prises dans la même étoffe. */
  ondes(W, H, n, rnd) {
    const ph = rnd() * Math.PI * 2
    const y = (v) => (x) => {
      const u = x / W
      const amp = H * (0.025 + 0.075 * u)
      return H * v + amp * Math.sin(Math.PI * 2 * (1.15 * u + 0.55 * v) + ph)
        + H * 0.01 * Math.sin(Math.PI * 2 * (2.9 * u - 1.3 * v) + ph * 0.5)
    }
    const bleu = []
    const rouge = []
    const laizes = [[0.33, 0.43], [0.5, 0.6], [0.67, 0.77]]
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) : 0
      bleu.push(courbe(y(0.03 + 0.27 * k + (rnd() - 0.5) * 0.002), -0.01 * W, 1.01 * W, 14))
      const l = laizes[Math.min(2, Math.floor(k * 3))]
      const kk = (k * 3) % 1 || (k === 1 ? 1 : 0)
      rouge.push(courbe(y(l[0] + (l[1] - l[0]) * kk), -0.01 * W, 1.01 * W, 14))
    }
    return { bleu, rouge }
  },

  /** Grille en perspective : rayons bleus vers un point de fuite décentré, traverses rouges
   *  bornées au coin de sol qu'ouvrent les rayons extrêmes. */
  perspective(W, H, n, rnd) {
    const vx = W * (0.56 + (rnd() - 0.5) * 0.04)
    const vy = H * 0.05
    const bas = H * 1.02
    const demi = W * 1.6 // demi-largeur du sol au bas de l'image
    const bleu = []
    const rouge = []
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) : 0
      const xb = vx + (k - 0.5) * 2 * demi
      const p = []
      for (let s = 0; s <= 1.0001; s += 0.25) p.push(vx + (xb - vx) * s, vy + (bas - vy) * s)
      bleu.push(...decouper(p, W, H))
      // traverses : profondeur en 1/z, de z = 10 (près de l'horizon) à z = 1
      const z = 1 + 9 * Math.pow(1 - k, 1.3)
      const yy = vy + (bas - vy) / z
      const e = (demi * (yy - vy)) / (bas - vy)
      rouge.push([Math.max(-0.01 * W, vx - e), yy, Math.min(1.01 * W, vx + e), yy])
    }
    return { bleu, rouge }
  },

  /** Arcs concentriques : horizons d'un astre dont le centre est sous la page, à droite. */
  orbites(W, H, n, rnd) {
    const cx = W * 0.7
    const cy = H * 1.55
    const arc = (r) => {
      const p = []
      const m = Math.max(24, Math.ceil((Math.PI * r) / 18))
      for (let j = 0; j <= m; j++) {
        const a = Math.PI + (Math.PI * j) / m
        p.push(cx + r * Math.cos(a), cy + r * Math.sin(a))
      }
      return decouper(p, W, H)
    }
    const bleu = []
    const rouge = []
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) : 0
      bleu.push(...arc(H * (1.16 + 0.3 * Math.pow(k, 0.9) + rnd() * 0.003)))
      rouge.push(...arc(H * (0.9 + 0.4 * k + rnd() * 0.01)))
    }
    return { bleu, rouge }
  },

  /** Arcs paraboliques : trajectoires lancées d'un même point en bas à gauche. */
  paraboles(W, H, n, rnd) {
    const x0 = W * 0.05
    const y0 = H * 0.7
    const para = (xa, ya) => (x) => ya + (y0 - ya) * Math.pow((x - xa) / (x0 - xa), 2)
    const bleu = []
    const rouge = []
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) : 0
      const kb = Math.pow(k, 1.2)
      bleu.push(...decouper(courbe(para(W * (0.34 + 0.18 * kb), H * (0.03 + 0.13 * kb + rnd() * 0.004)), x0, W * 1.05, 16), W, H))
      rouge.push(...decouper(courbe(para(W * (0.42 + 0.33 * k), H * (0.12 + 0.24 * k + rnd() * 0.01)), x0, W * 1.05, 16), W, H))
    }
    return { bleu, rouge }
  },

  /** Sillage : lignes qui partent d'un point à droite et s'ouvrent vers la gauche. */
  sillage(W, H, n, rnd) {
    const px = W * 1.04
    const py = H * 0.16
    const ligne = (yg, creux) => {
      // courbe de Bézier quadratique : point de départ à droite, arrivée sur le bord gauche
      const cx = W * 0.55
      const cyc = py + (yg - py) * creux
      const p = []
      const m = Math.ceil(W / 20)
      for (let j = 0; j <= m; j++) {
        const t = j / m
        const a = (1 - t) * (1 - t)
        const b = 2 * (1 - t) * t
        const c = t * t
        p.push(a * px + b * cx + c * (-0.02 * W), a * py + b * cyc + c * yg)
      }
      return p
    }
    const bleu = []
    const rouge = []
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) : 0
      bleu.push(ligne(H * (0.1 + 0.3 * Math.pow(k, 1.3)), 0.12 + rnd() * 0.04))
      rouge.push(ligne(H * (0.22 + 0.55 * k + rnd() * 0.01), 0.2 + rnd() * 0.05))
    }
    return { bleu, rouge }
  },
}

/**
 * Géométrie d'un motif : fonction pure, déterministe pour une graine donnée.
 * @returns {{motif:string, largeur:number, hauteur:number, lignes:Array<{famille:'bleu'|'rouge', points:number[], tiret:number, periode:number, decalage:number}>}}
 */
export function geometrie(motif, largeur, hauteur, graine = 1, lignes = REGLAGES.lignes) {
  if (!MOTIFS.includes(motif)) {
    throw new Error(`faisceau : motif inconnu « ${motif} ». Motifs : ${MOTIFS.join(', ')}`)
  }
  const W = Math.max(1, Number(largeur) || 1)
  const H = Math.max(1, Number(hauteur) || 1)
  const n = Math.max(1, Math.min(200, Math.round(Number(lignes) || REGLAGES.lignes)))
  const rnd = hasard(graine)
  const { bleu, rouge } = DESSINS[motif](W, H, n, rnd)
  const rndTirets = hasard((Number(graine) || 0) + 7919)
  const R = REGLAGES.rouge
  const out = []
  for (const p of bleu) {
    out.push({ famille: 'bleu', points: p.map(r1), tiret: REGLAGES.bleu.tiret, periode: REGLAGES.bleu.periode, decalage: 0 })
  }
  for (const p of rouge) {
    const periode = R.periodeMin + Math.floor(rndTirets() * (R.periodeMax - R.periodeMin + 1))
    const decalage = Math.floor(rndTirets() * periode)
    out.push({ famille: 'rouge', points: p.map(r1), tiret: R.tiret, periode, decalage })
  }
  return { motif, largeur: W, hauteur: H, lignes: out }
}

/* ------------------------------------------------------------------ couleurs */

export function palette(theme, opacite = 1) {
  const sombre = theme === 'sombre'
  const a = (sombre ? REGLAGES.opacite.sombre : REGLAGES.opacite.clair) * Math.max(0, Math.min(1, opacite))
  return {
    fond: sombre ? REGLAGES.fond.sombre : REGLAGES.fond.clair,
    bleu: REGLAGES.bleu.couleur,
    rouge: REGLAGES.rouge.couleur,
    alpha: a,
  }
}

/* ------------------------------------------------------------------ SVG (partout) */

function cheminSVG(p) {
  // coordonnées absolues arrondies au dixième, puis écarts relatifs (pas de dérive)
  const n = (v) => {
    const s = (Math.round(v * 10) / 10).toString()
    return s.replace(/^(-?)0\./, '$1.')
  }
  let d = `M${n(p[0])} ${n(p[1])}l`
  for (let i = 2; i < p.length; i += 2) {
    const dx = Math.round((p[i] - p[i - 2]) * 10) / 10
    const dy = Math.round((p[i + 1] - p[i - 1]) * 10) / 10
    const sx = n(dx)
    const sy = n(dy)
    d += (i === 2 || dx < 0 ? sx : ' ' + sx) + (dy < 0 ? sy : ' ' + sy)
  }
  return d
}

/**
 * Image fixe du faisceau, en SVG. Options : motif, largeur, hauteur, theme ('clair'|'sombre'),
 * graine, opacite, lignes, epaisseur, fond (true par défaut : rectangle de fond du thème),
 * largeurAffichee / hauteurAffichee (ex. '210mm') pour l'impression.
 */
export function faisceauSVG(options = {}) {
  const {
    motif = 'trajectoire',
    largeur = 1336,
    hauteur = 575,
    theme = 'clair',
    graine = 1,
    opacite = 1,
    lignes = REGLAGES.lignes,
    epaisseur = REGLAGES.epaisseur,
    fond = true,
    largeurAffichee,
    hauteurAffichee,
  } = options
  const th = theme === 'sombre' || theme === 'dark' ? 'sombre' : 'clair'
  const W = Math.round(largeur)
  const H = Math.round(hauteur)
  const geo = geometrie(motif, W, H, graine, lignes)
  const pal = palette(th, opacite)
  const a = Math.round(pal.alpha * 1000) / 1000
  const bleus = geo.lignes.filter((l) => l.famille === 'bleu')
  const rouges = geo.lignes.filter((l) => l.famille === 'rouge')
  const w = largeurAffichee ?? W
  const h = hauteurAffichee ?? H
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${w}" height="${h}" aria-hidden="true" data-faisceau="${motif}" data-theme="${th}" data-graine="${graine}">`
  if (fond) s += `<rect width="${W}" height="${H}" fill="${pal.fond}"/>`
  s += `<g fill="none" stroke-width="${epaisseur}">`
  // Famille rouge d'abord (sous la nappe), puis la nappe bleue, comme au canevas. L'opacité
  // est posée sur le groupe (un calque) : les croisements ne s'additionnent pas.
  s += `<g stroke="${pal.rouge}" opacity="${a}">`
  for (const l of rouges) {
    s += `<path stroke-dasharray="${l.tiret} ${l.periode - l.tiret}" stroke-dashoffset="${l.decalage}" d="${cheminSVG(l.points)}"/>`
  }
  s += `</g>`
  // Nappe bleue : un seul chemin (chaque sous-chemin repart au début du motif de tirets).
  s += `<path stroke="${pal.bleu}" opacity="${a}" stroke-dasharray="${REGLAGES.bleu.tiret} ${REGLAGES.bleu.periode - REGLAGES.bleu.tiret}" d="${bleus.map((l) => cheminSVG(l.points)).join('')}"/>`
  s += `</g></svg>`
  return s
}

/* ------------------------------------------------------------------ canevas (navigateur) */

/**
 * Trace une image du faisceau dans un contexte 2D. Unités : px CSS ; `rendu.echelle` = px du
 * tampon par px CSS. `phase` en px : avance des tirets le long des lignes ; `revele` de 0 à 1.
 *
 * Opacité : chaque famille doit être posée à 40 % comme un calque, sans que les lignes qui se
 * croisent s'additionnent (mesure : le pixel le plus soutenu de la référence vaut exactement 40 %
 * de la couleur, en clair comme en sombre). Trois façons :
 *   - rendu.opaque = true : familles tracées pleines, l'appelant pose l'opacité (pal.alpha) sur
 *     le canevas entier (style.opacity). Le moins coûteux ; c'est ce que fait monterFaisceau.
 *   - rendu.calques = { rouge, bleu } (contextes 2D de même taille) : chaque famille dans son
 *     calque, posé à pal.alpha. Image exacte, pré-composée (export d'images, vidéo).
 *   - ni l'un ni l'autre : globalAlpha direct (les croisements s'additionnent un peu).
 */
export function dessinerImage(ctx, geo, pal, phase = 0, revele = 1, epaisseur = null, rendu = {}) {
  const { calques = null, echelle = 1, opaque = false } = rendu
  const ep = epaisseur ?? REGLAGES.epaisseur / echelle // un pixel physique par défaut
  const W = geo.largeur
  const H = geo.hauteur
  const tampon = (c) => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    c.setTransform(echelle, 0, 0, echelle, 0, 0)
  }
  tampon(ctx)
  if (revele <= 0) return
  const famille = (c, nom) => {
    c.save()
    if (revele < 1) {
      c.beginPath()
      c.rect(0, 0, W * revele, H)
      c.clip()
    }
    c.lineWidth = ep
    c.lineCap = 'butt'
    if (nom === 'rouge') {
      c.strokeStyle = pal.rouge
      for (const l of geo.lignes) {
        if (l.famille !== 'rouge') continue
        c.setLineDash([l.tiret, l.periode - l.tiret])
        c.lineDashOffset = l.decalage - phase * 0.85
        const p = l.points
        c.beginPath()
        c.moveTo(p[0], p[1])
        for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
        c.stroke()
      }
    } else {
      // nappe bleue : un seul chemin, chaque sous-chemin repart au début des tirets
      c.strokeStyle = pal.bleu
      c.setLineDash([REGLAGES.bleu.tiret, REGLAGES.bleu.periode - REGLAGES.bleu.tiret])
      c.lineDashOffset = -phase
      c.beginPath()
      for (const l of geo.lignes) {
        if (l.famille !== 'bleu') continue
        const p = l.points
        c.moveTo(p[0], p[1])
        for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
      }
      c.stroke()
    }
    c.restore()
  }
  for (const nom of ['rouge', 'bleu']) {
    if (opaque) {
      famille(ctx, nom)
    } else if (calques) {
      const c = calques[nom]
      tampon(c)
      famille(c, nom)
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = pal.alpha
      ctx.drawImage(c.canvas, 0, 0)
      ctx.restore()
    } else {
      ctx.save()
      ctx.globalAlpha = pal.alpha
      famille(ctx, nom)
      ctx.restore()
    }
  }
}

function themeDeLaPage() {
  const html = document.documentElement
  const dt = html.getAttribute('data-theme')
  if (html.classList.contains('dark') || dt === 'dark' || dt === 'sombre') return 'sombre'
  if (html.classList.contains('light') || dt === 'light' || dt === 'clair') return 'clair'
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair'
}

/**
 * Monte un faisceau animé dans un <canvas>. Options : motif, theme ('auto'|'clair'|'sombre'),
 * graine, opacite, lignes, epaisseur, vitesse (multiplicateur, 1 = 21 px/s), cadence (i/s max),
 * demarrage (true : ×10 qui retombe sur 6 s), revelation (true : 1 200 ms).
 * Rend { pause, reprendre, detruire }.
 */
export function monterFaisceau(canvas, options = {}) {
  if (typeof window === 'undefined' || !canvas || typeof canvas.getContext !== 'function') {
    throw new Error('faisceau : monterFaisceau demande un <canvas> dans un navigateur ; utiliser faisceauSVG ailleurs.')
  }
  const o = {
    motif: 'trajectoire',
    theme: 'auto',
    graine: 1,
    opacite: 1,
    lignes: REGLAGES.lignes,
    epaisseur: null, // null : un pixel physique
    vitesse: 1,
    cadence: 60,
    demarrage: true,
    revelation: true,
    ...options,
  }
  if (!MOTIFS.includes(o.motif)) throw new Error(`faisceau : motif inconnu « ${o.motif} ». Motifs : ${MOTIFS.join(', ')}`)
  const ctx = canvas.getContext('2d')
  let echelle = 1
  const opaciteAvant = canvas.style.opacity
  const mqReduit = matchMedia('(prefers-reduced-motion: reduce)')
  const mqSombre = matchMedia('(prefers-color-scheme: dark)')

  let W = 0
  let H = 0
  let geo = null
  let pal = null
  let phase = 0
  let ecoule = 0 // ms d'animation réellement jouées (démarrage et révélation)
  let raf = 0
  let dernier = 0
  let enPause = false
  let visible = true
  let detruit = false
  let reduit = mqReduit.matches

  const resoudreTheme = () => (o.theme === 'auto' ? themeDeLaPage() : o.theme === 'sombre' || o.theme === 'dark' ? 'sombre' : 'clair')
  const majPalette = () => {
    const th = resoudreTheme()
    pal = palette(th, o.opacite)
    canvas.style.opacity = String(pal.alpha) // les deux familles posées à 40 % comme un seul calque
    canvas.setAttribute('data-faisceau-theme-actif', th) // lisible par les feuilles de style et les tests
  }

  function mesurer() {
    const r = canvas.getBoundingClientRect()
    const w = Math.max(1, Math.round(r.width || canvas.clientWidth || canvas.width))
    const h = Math.max(1, Math.round(r.height || canvas.clientHeight || canvas.height))
    const dpr = Math.min(REGLAGES.dprMax, window.devicePixelRatio || 1)
    const bw = Math.round(w * dpr)
    const bh = Math.round(h * dpr)
    if (w !== W || h !== H || canvas.width !== bw || canvas.height !== bh) {
      W = w
      H = h
      canvas.width = bw
      canvas.height = bh
      geo = geometrie(o.motif, W, H, o.graine, o.lignes)
    }
    echelle = canvas.width / W
  }

  function revele() {
    if (reduit || !o.revelation) return 1
    return lisse(0, 1, ecoule / REGLAGES.revelation)
  }

  function image() {
    if (!geo) mesurer()
    dessinerImage(ctx, geo, pal, phase, revele(), o.epaisseur, { opaque: true, echelle })
  }

  const doitTourner = () => !detruit && !enPause && visible && !reduit && !document.hidden

  function boucle(t) {
    raf = 0
    if (!doitTourner()) return
    const dt = dernier ? Math.min(100, t - dernier) : 0
    const pasMin = 1000 / Math.max(1, o.cadence)
    if (dernier && dt < pasMin - 1) { raf = requestAnimationFrame(boucle); return }
    dernier = t
    ecoule += dt
    let m = 1
    if (o.demarrage) {
      const r = Math.min(1, ecoule / REGLAGES.demarrage.duree)
      m = 1 + (REGLAGES.demarrage.facteur - 1) * Math.pow(1 - r, 4) // retombe en 1 − (1 − r)^4
    }
    phase += (REGLAGES.vitesse * o.vitesse * m * dt) / 1000
    image()
    raf = requestAnimationFrame(boucle)
  }

  function relancer() {
    if (raf || !doitTourner()) return
    dernier = 0
    raf = requestAnimationFrame(boucle)
  }
  function arreter() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
  }

  // Thème : suit <html class="dark"> / data-theme, et le système quand rien n'est posé.
  const surTheme = () => { majPalette(); image() }
  const obsTheme = new MutationObserver(surTheme)
  if (o.theme === 'auto') {
    obsTheme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    mqSombre.addEventListener('change', surTheme)
  }
  const surReduit = () => { reduit = mqReduit.matches; image(); if (reduit) arreter(); else relancer() }
  mqReduit.addEventListener('change', surReduit)
  const surOnglet = () => { if (document.hidden) arreter(); else relancer() }
  document.addEventListener('visibilitychange', surOnglet)

  const obsTaille = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => { mesurer(); image() })
    : null
  obsTaille?.observe(canvas)
  const obsEcran = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((e) => {
        visible = e[e.length - 1].isIntersecting
        if (visible) relancer(); else arreter()
      }, { rootMargin: REGLAGES.margeHorsEcran })
    : null
  obsEcran?.observe(canvas)

  majPalette()
  mesurer()
  if (reduit) image()
  else { ecoule = 0; image(); relancer() }

  return {
    pause() { enPause = true; arreter() },
    reprendre() { enPause = false; relancer() },
    detruire() {
      detruit = true
      arreter()
      obsTheme.disconnect()
      obsTaille?.disconnect()
      obsEcran?.disconnect()
      mqSombre.removeEventListener('change', surTheme)
      mqReduit.removeEventListener('change', surReduit)
      document.removeEventListener('visibilitychange', surOnglet)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      canvas.style.opacity = opaciteAvant
    },
  }
}
