// Déclaration de structure des pages de paranoia.re : pour chaque page construite, le gabarit de spacexsi.com
// qu'elle suit (hub-2/CADRE.md § 8), ses blocs dans l'ordre (data-section de chaque enfant de <main>) avec le bloc de
// la référence que chacun reprend, les blocs de la référence omis et les blocs insérés (avec leur raison), la tête
// (surtitre, titre, filet, faisceau, chapeau, actions) et la fin de page. Lue par scripts/check-structure.mjs, qui
// compare le site construit (dist/) à cette table et la table au squelette versionné de la référence
// (scripts/structure/reference-spacexsi.json). Ajouter, retirer ou déplacer un bloc demande de changer cette table.
//
// Rôles de la tête, dans l'ordre du document : surtitre (p.surtitre-tete), titre (h1), filet (hr.filet),
// faisceau:<motif> (div.faisceau de tête), chapeau (p.chapeau), actions:<nombre de boutons> (div.actions),
// coches (ul.coches--ligne). Dans la référence, faisceau sans motif (relevé DOM) et actions sans nombre.

// Motif du faisceau de tête par gabarit (comme julientalbot.com ; /safety : voir check-charte.mjs, FAISCEAU_TETE).
export const MOTIF_PAR_GABARIT = { enterprise: 'rangees', safety: 'rangees', 'contact-sales': null, 'privacy-policy': null };

// Écarts de tête communs aux pages sur /enterprise et /safety : la référence pose un second filet entre le faisceau
// et le chapeau ; le héros de paranoia.re n'en a qu'un, sous le titre (hérité de la charte v4, hors de cette passe).
const SECOND_FILET = 'second filet de la référence (sous le faisceau, au-dessus du chapeau) absent du héros de paranoia.re : hérité, signalé dans paranoia-5/RAPPORT.md';

export const PAGES = {
  'index.html': {
    chemin: '/',
    gabarit: 'enterprise',
    blocs: [
      { section: 'tete', ref: 'tete' },
      { section: 'pour-qui', ref: 'business', note: 'pour qui, à quoi sert le produit (« Grok for business »)' },
      { section: 'concrete', ref: null, raison: 'un exemple de fonctionnement : la référence n’en montre pas ; le lecteur veut voir ce qui part avant de croire (CADRE § 8, honnêteté)' },
      { section: 'limites', ref: 'security', note: 'ce que PARANOIA ne fait pas, à la place de la section confiance et sécurité de la référence' },
      { section: 'etat', ref: 'deployment', note: 'comment il s’installe (logiciel sur le poste) et où il en est' },
      { section: 'cta', ref: 'plans', note: 'comment commencer : contact' },
    ],
    omis: {
      customers: 'logos de clients : aucun client, aucune version installée (CONTROLE.md, point 5)',
      quotes: 'citations de clients : rien à citer (CONTROLE.md, point 5)',
    },
    tete: ['surtitre', 'titre', 'filet', 'faisceau:rangees', 'chapeau', 'actions:2', 'coches'],
    ecartsTete: { filet: SECOND_FILET, coches: 'trois coches « en bref » sous les actions (passe 2), sans équivalent dans la référence' },
    fin: { section: 'cta', contient: 'formulaire' },
  },
  'en/index.html': {
    chemin: '/en',
    gabarit: 'enterprise',
    exception: 'quatre blocs au lieu de cinq à sept : forme courte de la page anglaise, choisie aux passes 2 et 3 et gardée à la passe 4 (paranoia-4/CONTROLE.md, /en, point 5) ; mêmes faits que la page française, limites comprises ; l’allonger reviendrait à traduire toute la page française',
    blocs: [
      { section: 'tete', ref: 'tete' },
      { section: 'cinq-lignes', ref: 'business', note: 'PARANOIA en cinq lignes, limites comprises' },
      { section: 'contact', ref: 'plans' },
      { section: 'renvoi-fr', ref: null, raison: 'renvoi aux pages françaises (pas de miroir anglais de /pilote ni de /rapports-incidents)' },
    ],
    omis: {
      customers: 'aucun client (comme l’accueil français)',
      quotes: 'rien à citer (comme l’accueil français)',
      security: 'forme courte : les limites sont dans « PARANOIA in five lines »',
      deployment: 'forme courte : l’installation et l’état sont dans « PARANOIA in five lines »',
    },
    tete: ['surtitre', 'titre', 'filet', 'faisceau:rangees', 'chapeau', 'actions:2', 'coches'],
    ecartsTete: { filet: SECOND_FILET, coches: 'trois coches « in brief », comme l’accueil français' },
    fin: { section: 'renvoi-fr', contient: 'lien' },
  },
  'rapports-incidents/index.html': {
    chemin: '/rapports-incidents',
    gabarit: 'safety',
    exception: 'quatre blocs, un de moins que /safety (paranoia-4/CONTROLE.md, /rapports-incidents, point 5) : rien n’est ajouté, tout bloc de plus serait du texte technique',
    blocs: [
      { section: 'tete', ref: 'tete' },
      { section: 'logiciel', ref: 'commitments', note: 'où va chaque donnée, de bout en bout (« Safety, end to end »)' },
      { section: 'site', ref: null, raison: 'ce que le site lui-même mesure (Vercel Analytics, formulaire) : sans équivalent dans la référence' },
      { section: 'contact', ref: 'report', note: 'une question sur ce qui part du poste (« Report a concern »)' },
    ],
    omis: {
      'model-cards': 'fiches de modèles : PARANOIA n’est pas un modèle d’IA',
      lifecycle: 'cycle de vie des modèles : sans objet pour un logiciel installé sur le poste',
    },
    tete: ['surtitre', 'titre', 'filet', 'faisceau:rangees', 'chapeau', 'actions:2'],
    ecartsTete: { filet: SECOND_FILET },
    fin: { section: 'contact', contient: 'actions' },
  },
  'pilote/index.html': {
    chemin: '/pilote',
    gabarit: 'contact-sales',
    blocs: [
      { section: 'tete', ref: 'tete' },
      { section: 'essai', ref: null, raison: 'l’essai en quatre tuiles (ce qui s’installe, ce qui reste, ce qui part) avant le formulaire : la question du cabinet avant d’écrire (CONTROLE.md, /pilote, point 5)' },
      { section: 'contact', ref: 'formulaire' },
    ],
    omis: {},
    tete: ['surtitre', 'titre', 'filet', 'chapeau', 'actions:2'],
    ecartsTete: {
      filet: 'la référence pose un second filet sous le chapeau ; le héros de paranoia.re n’en a qu’un, sous le titre (hérité)',
      actions: 'deux boutons sous le chapeau (vers le formulaire et vers /rapports-incidents) : la référence n’en a pas, son formulaire suit la tête',
    },
    fin: { section: 'contact', contient: 'formulaire' },
  },
  'mentions-legales/index.html': {
    chemin: '/mentions-legales',
    gabarit: 'privacy-policy',
    blocs: [
      { section: 'tete', ref: 'tete-et-texte', note: 'surtitre et titre' },
      { section: 'texte', ref: null, raison: 'le texte, dans son propre conteneur : la référence met tête et texte dans un même bloc' },
    ],
    omis: {},
    tete: ['surtitre', 'titre', 'chapeau'],
    ecartsTete: { chapeau: 'une ligne sous le titre, « PARANOIA est un produit d’ERGONOMIA. » (passe 3) ; la référence enchaîne sur la date de mise à jour' },
    fin: { section: 'texte', contient: 'lien' },
  },
  '404.html': {
    chemin: '/404',
    gabarit: null,
    raison: 'page d’erreur : hors squelette (CADRE § 8, « les confirmations et étapes : une phrase et un lien suffisent »)',
    blocs: [{ section: 'tete', ref: null, raison: 'une phrase et deux liens' }],
    omis: {},
    tete: ['surtitre', 'titre', 'filet', 'chapeau', 'actions:2'],
    ecartsTete: {},
    fin: { section: 'tete', contient: 'actions' },
  },
};
