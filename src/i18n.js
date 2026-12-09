/* i18n — dictionnaire FR/EN, détection de langue, sélecteur.
 * Anglais par défaut ; la langue du navigateur est utilisée si elle est reconnue ;
 * le choix explicite de l'utilisateur (sélecteur) est mémorisé et toujours prioritaire. */
'use strict';

export const LANGS = ['en', 'fr'];
export const DEFAULT_LANG = 'en';

const DICT = {
  en: {
    'app.title': 'Nothing to See Here',
    'lang.label': 'Language',
    'lang.en.title': 'English',
    'lang.fr.title': 'Français',
    'intro': 'Unticks “Show in view mode” on the selection or on the page. Figures read: ticked / found.',
    'scope.group': 'Scope',
    'scope.selection': 'Selection',
    'scope.page': 'Current page',
    'kind.main': 'Component mains',
    'kind.copy': 'Component copies',
    'kind.free': 'Free boards',
    'btn.scan': 'Scan',
    'btn.clean': 'Clean',
    'status.busy': 'Scanning…',
    'status.empty': 'Nothing found in this scope ({visited} shapes scanned).',
    'status.selectHint': 'Select an element, or switch to “Current page”.',
    'status.done': '{n} board(s) unticked.',
    'status.none': 'Nothing to clean.',
    'rpc.timeout': 'No answer from the plugin ({type}). Reload the plugin.',
    'rpc.unknownAction': 'Unknown action: {type}. Reload the plugin.',
    'err.INVALID_SCOPE': 'Invalid scope: choose Selection or Current page.',
    'err.NO_PAGE': 'No page is open.',
    'err.NO_SELECTION': 'Nothing is selected.',
  },
  fr: {
    'app.title': "Circulez, y'a rien à voir",
    'lang.label': 'Langue',
    'lang.en.title': 'English',
    'lang.fr.title': 'Français',
    'intro': 'Décoche « Afficher en mode visualisation » sur la sélection ou sur la page. Les chiffres se lisent : cochées / trouvées.',
    'scope.group': 'Périmètre',
    'scope.selection': 'Sélection',
    'scope.page': 'Page courante',
    'kind.main': 'Composants principaux',
    'kind.copy': 'Copies de composants',
    'kind.free': 'Boards libres',
    'btn.scan': 'Analyser',
    'btn.clean': 'Nettoyer',
    'status.busy': 'Analyse…',
    'status.empty': 'Rien trouvé dans ce périmètre ({visited} éléments parcourus).',
    'status.selectHint': 'Sélectionnez un élément, ou passez sur « Page courante ».',
    'status.done': '{n} board(s) décochée(s).',
    'status.none': 'Rien à nettoyer.',
    'rpc.timeout': 'Pas de réponse du plugin ({type}). Rechargez le plugin.',
    'rpc.unknownAction': 'Action inconnue : {type}. Rechargez le plugin.',
    'err.INVALID_SCOPE': 'Périmètre invalide : choisissez Sélection ou Page courante.',
    'err.NO_PAGE': 'Aucune page ouverte.',
    'err.NO_SELECTION': 'Rien n’est sélectionné.',
  },
};

function detectBrowserLang() {
  try {
    const langs = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
    for (const l of langs) {
      const base = String(l || '').slice(0, 2).toLowerCase();
      if (LANGS.includes(base)) return base;
    }
  } catch (e) { /* noop */ }
  return DEFAULT_LANG;
}

let current = null;

function makeStore(custom) {
  if (custom) return custom;
  try {
    if (typeof localStorage !== 'undefined') {
      return { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) };
    }
  } catch (e) { /* noop */ }
  return { get: () => null, set: () => {} };
}

export function initLang(store) {
  const s = makeStore(store);
  const saved = s.get('lang');
  current = LANGS.includes(saved) ? saved : detectBrowserLang();
  initLang._store = s;
  return current;
}

export function getLang() { return current || initLang(); }

export function setLang(lang) {
  if (!LANGS.includes(lang)) return getLang();
  current = lang;
  try { (initLang._store || makeStore()).set('lang', lang); } catch (e) { /* noop */ }
  return current;
}

/** Traduction + interpolation `{var}`. Retombe sur l'anglais puis sur la clé elle-même. */
export function t(key, vars) {
  const lang = getLang();
  let str = (DICT[lang] && DICT[lang][key]) ?? DICT.en[key] ?? key;
  if (vars) for (const k in vars) str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
  return str;
}

export default { LANGS, DEFAULT_LANG, initLang, getLang, setLang, t };
