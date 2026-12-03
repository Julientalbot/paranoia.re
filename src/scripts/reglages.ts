/**
 * Réglages du pied de page (charte v4) et mesure d'audience.
 * - Thème : l'appareil décide par défaut (prefers-color-scheme) ; la bascule à une icône du pied passe du
 *   thème affiché à l'autre et retient le choix dans localStorage « ecosystem-theme », relu avant le rendu
 *   par /js/theme-v4.js (pas d'éclair).
 * - Mouvement : « Mettre les animations en pause » fige les animations ; retenu dans « paranoia-motion ».
 */
import { CLE_MOUVEMENT, EVENEMENT_MOUVEMENT } from '../lib/mouvement';

const CLE_THEME = 'ecosystem-theme';
const FOND = { light: '#f4f5f6', dark: '#000000' } as const;
const root = document.documentElement;

const lire = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const ecrire = (k: string, v: string | null) => {
  try { if (v === null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch { /* ignoré */ }
};

type Theme = 'light' | 'dark';
const appareilSombre = window.matchMedia('(prefers-color-scheme: dark)');
const affiche = (): Theme => (root.dataset.theme === 'light' || root.dataset.theme === 'dark' ? root.dataset.theme : appareilSombre.matches ? 'dark' : 'light');

/** Thème forcé (light|dark) ou rendu à l'appareil (null) ; met à jour theme-color et le libellé de la bascule. */
function appliquerTheme(force: Theme | null) {
  if (force === null) delete root.dataset.theme;
  else root.dataset.theme = force;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const media = m.dataset.media || m.getAttribute('media') || '';
    if (!m.dataset.media) m.dataset.media = media;
    if (force === null) { m.setAttribute('media', media); m.content = media.includes('dark') ? FOND.dark : FOND.light; }
    else { m.removeAttribute('media'); m.content = FOND[force]; }
  });
  marquerBascule();
}

/** Le libellé de la bascule dit l'action : « Passer au thème sombre » quand le clair est affiché, et inversement. */
function marquerBascule() {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-label', (affiche() === 'dark' ? b.dataset.versClair : b.dataset.versSombre) || '');
    b.hidden = false;
  });
}

function appliquerMouvement(pause: boolean) {
  if (pause) root.dataset.motion = 'paused'; else delete root.dataset.motion;
  // Attribut lu par le module commun du faisceau (brancher.mjs) pour la pause globale.
  root.toggleAttribute('data-motion-paused', pause);
  document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(pause));
    const libelle = b.querySelector('[data-motion-label]');
    if (libelle) libelle.textContent = pause ? b.dataset.labelResume || '' : b.dataset.labelPause || '';
  });
  window.dispatchEvent(new CustomEvent(EVENEMENT_MOUVEMENT));
}

const stocke = lire(CLE_THEME);
appliquerTheme(stocke === 'light' || stocke === 'dark' ? stocke : null);
appareilSombre.addEventListener('change', marquerBascule);
appliquerMouvement(lire(CLE_MOUVEMENT) === 'paused');

document.addEventListener('click', (event) => {
  const cible = event.target instanceof Element ? event.target : null;
  const theme = cible?.closest<HTMLButtonElement>('[data-theme-toggle]');
  if (theme) {
    const suivant: Theme = affiche() === 'dark' ? 'light' : 'dark';
    ecrire(CLE_THEME, suivant);
    appliquerTheme(suivant);
    return;
  }
  const mouvement = cible?.closest<HTMLButtonElement>('[data-motion-toggle]');
  if (mouvement) {
    const pause = root.dataset.motion !== 'paused';
    ecrire(CLE_MOUVEMENT, pause ? 'paused' : null);
    appliquerMouvement(pause);
    return;
  }
  const suivi = cible?.closest<HTMLElement>('[data-event]');
  if (suivi) {
    const va = (window as unknown as { va?: (...a: unknown[]) => void }).va;
    if (typeof va === 'function') va('event', suivi.dataset.event, {
      href: suivi.getAttribute('href') || undefined,
      label: suivi.textContent?.trim() || undefined,
    });
  }
});
