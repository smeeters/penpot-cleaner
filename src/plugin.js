/* Plugin sandbox — Nothing to See Here for Penpot. Bundlé par Vite en plugin.js (IIFE autonome :
 * Penpot l'exécute via un eval restreint, aucun import/export n'est permis). */
'use strict';

// ---------------------------------------------------------------- réglages
function getSetting(k, d) { try { const v = penpot.localStorage.getItem(k); return v == null || v === '' ? d : v; } catch (e) { return d; } }
function setSetting(k, v) { try { penpot.localStorage.setItem(k, v); } catch (e) { /* noop */ } }

// Le titre du panneau suit la dernière langue choisie dans l'UI ; par défaut : anglais.
const PANEL_TITLE = { en: 'Nothing to See Here', fr: "Circulez, y'a rien à voir" };
penpot.ui.open(PANEL_TITLE[getSetting('lang', 'en')] || PANEL_TITLE.en, 'index.html', { width: 400, height: 560 });

const tick = () => new Promise((r) => setTimeout(r, 0));

// ---------------------------------------------------------------- détection (noms d'API variables selon la version de Penpot)
function call(s, names) {
  if (!s) return false;
  for (const fn of names) {
    if (typeof s[fn] === 'function') {
      try { if (s[fn]()) return true; } catch (e) { /* noop */ }
    }
  }
  return false;
}
const isMain = (s) => call(s, ['isComponentMainInstance', 'isMainComponent']);
const isCopy = (s) => call(s, ['isComponentCopyInstance', 'isComponentCopy']);
const isVariantBox = (s) => call(s, ['isVariantContainer']);

// Contexte hérité des ancêtres (quand le périmètre démarre à l'intérieur d'un composant).
function ancestry(shape) {
  let inMain = false, inCopy = false;
  for (let p = shape.parent; p; p = p.parent) {
    if (isMain(p) || isVariantBox(p)) inMain = true;
    if (isCopy(p)) inCopy = true;
  }
  return { inMain, inCopy };
}

// Parcourt le périmètre et collecte tout élément portant l'option, classé main | copy | free.
async function collect(scope) {
  if (scope !== 'page' && scope !== 'selection') throw new Error('INVALID_SCOPE'); // jamais le fichier entier
  const roots = scope === 'page' ? [penpot.currentPage.root] : penpot.selection.slice();
  if (!roots.length || !roots[0]) throw new Error(scope === 'page' ? 'NO_PAGE' : 'NO_SELECTION');
  const stack = roots.map((r) => ({ s: r, ...(scope === 'page' ? { inMain: false, inCopy: false } : ancestry(r)) }));
  const items = [];
  let visited = 0;
  while (stack.length) {
    const { s, inMain, inCopy } = stack.pop();
    const main = inMain || isMain(s) || isVariantBox(s);
    const copy = !main && (inCopy || isCopy(s));
    if (typeof s.showInViewMode === 'boolean') items.push({ shape: s, kind: main ? 'main' : copy ? 'copy' : 'free' });
    (s.children || []).forEach((c) => stack.push({ s: c, inMain: main, inCopy: copy }));
    if (++visited % 300 === 0) await tick();
  }
  return { items, visited };
}

function summary(r) {
  const out = { visited: r.visited, kinds: {} };
  for (const k of ['main', 'copy', 'free']) {
    const list = r.items.filter((i) => i.kind === k);
    out.kinds[k] = { boards: list.length, checked: list.filter((i) => i.shape.showInViewMode).length };
  }
  return out;
}

// ---------------------------------------------------------------- actions appelées par l'interface
const handlers = {
  init: () => ({ lang: getSetting('lang', null) }),
  setSetting: ({ key, value }) => { setSetting(key, value); return true; },
  scan: async ({ scope }) => summary(await collect(scope)),
  clean: async ({ scope, kinds }) => {
    const want = new Set(kinds && kinds.length ? kinds : ['main', 'copy', 'free']);
    const r = await collect(scope);
    let changed = 0;
    for (const { shape, kind } of r.items) {
      if (want.has(kind) && shape.showInViewMode) {
        shape.showInViewMode = false;
        changed++;
        if (changed % 300 === 0) await tick();
      }
    }
    return { changed, summary: summary(r) };
  },
};

penpot.ui.onMessage(async (msg) => {
  if (!msg || !msg.type) return;
  if (!handlers[msg.type]) { penpot.ui.sendMessage({ type: 'reply', reqId: msg.reqId, error: `UNKNOWN_ACTION:${msg.type}` }); return; }
  try {
    const result = await handlers[msg.type](msg.payload || {});
    penpot.ui.sendMessage({ type: 'reply', reqId: msg.reqId, result });
  } catch (e) {
    penpot.ui.sendMessage({ type: 'reply', reqId: msg.reqId, error: String((e && e.message) || e) });
  }
});

// Rafraîchit le décompte quand la sélection change (l'interface ne relance l'analyse qu'en mode « Sélection »).
let selTimer = null;
penpot.on('selectionchange', () => {
  clearTimeout(selTimer);
  selTimer = setTimeout(() => { try { penpot.ui.sendMessage({ type: 'selection' }); } catch (e) { /* noop */ } }, 150);
});
