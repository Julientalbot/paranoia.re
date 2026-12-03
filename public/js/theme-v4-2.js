/* Thème, posé AVANT le premier rendu (script bloquant dans <head>) : pas d'éclair.
   L'appareil décide (prefers-color-scheme) ; « ecosystem-theme » = light|dark force et retient.
   Nouveau nom (theme-v4.js reste en place) : /js/* est servi avec un cache immuable d'un an. */
(function () {
  try {
    var t = window.localStorage.getItem('ecosystem-theme');
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  } catch (e) { /* stockage indisponible : on suit l'appareil */ }
})();
