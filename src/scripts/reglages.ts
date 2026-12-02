/**
 * Réglages du pied de page (charte v4) et mesure d'audience.
 * - Thème : « Appareil » (par défaut, prefers-color-scheme), « Clair » ou « Sombre » ; le choix forcé est
 *   retenu dans localStorage « ecosystem-theme » et relu avant le rendu par /js/theme-v4.js (pas d'éclair).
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

type Choix = 'system' | 'light' | 'dark';

function appliquerTheme(choix: Choix) {
  if (choix === 'system') delete root.dataset.theme;
  else root.dataset.theme = choix;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const media = m.dataset.media || m.getAttribute('media') || '';
    if (!m.dataset.media) m.dataset.media = media;
    if (choix === 'system') { m.setAttribute('media', media); m.content = media.includes('dark') ? FOND.dark : FOND.light; }
    else { m.removeAttribute('media'); m.content = FOND[choix]; }
  });
  document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.themeChoice === choix));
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
appliquerTheme(stocke === 'light' || stocke === 'dark' ? stocke : 'system');
appliquerMouvement(lire(CLE_MOUVEMENT) === 'paused');

document.addEventListener('click', (event) => {
  const cible = event.target instanceof Element ? event.target : null;
  const theme = cible?.closest<HTMLButtonElement>('[data-theme-choice]');
  if (theme) {
    const choix = (theme.dataset.themeChoice || 'system') as Choix;
    ecrire(CLE_THEME, choix === 'system' ? null : choix);
    appliquerTheme(choix);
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
