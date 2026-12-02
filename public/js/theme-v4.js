/* Thème et mouvement, posés AVANT le premier rendu (script bloquant dans <head>) : pas d'éclair.
   Thème : l'appareil décide (prefers-color-scheme) ; « ecosystem-theme » = light|dark force et retient.
   Mouvement : « paranoia-motion » = paused fige les animations. */
(function () {
  var root = document.documentElement;
  try {
    var t = window.localStorage.getItem('ecosystem-theme');
    if (t === 'light' || t === 'dark') root.dataset.theme = t;
    if (window.localStorage.getItem('paranoia-motion') === 'paused') { root.dataset.motion = 'paused'; root.setAttribute('data-motion-paused', ''); }
  } catch (e) { /* stockage indisponible : on suit l'appareil */ }
})();
