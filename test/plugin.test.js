/* Évalue le plugin.js construit (docs/plugin.js) avec un faux Penpot, comme le fait Penpot : script autonome. */
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const code = readFileSync(new URL('../docs/plugin.js', import.meta.url), 'utf8');
assert(!/^\s*(import|export)\s/m.test(code), 'plugin.js ne doit contenir ni import ni export');

const mk = (name, extra = {}) => ({ name, id: name, children: [], showInViewMode: true, ...extra });
const link = (p, ...cs) => { cs.forEach(c => { c.parent = p; p.children.push(c); }); return p; };
const main = link(mk('main', { isComponentMainInstance: () => true }), mk('main-inner'));
const copy = link(mk('copy', { isComponentCopyInstance: () => true }), mk('copy-inner'));
const free = mk('free');
const text = { name: 'txt', id: 'txt', type: 'text', children: [] }; // pas d'option : ignoré
const root = link(mk('root'), main, copy, free, text);
root.showInViewMode = false;

const messages = []; let onMsg; const store = {};
const penpot = {
  currentPage: { root }, selection: [],
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
  ui: { open: () => {}, sendMessage: m => messages.push(m), onMessage: f => { onMsg = f; } },
  on: () => {},
};
new Function('penpot', code)(penpot);

const rpc = async (type, payload) => { messages.length = 0; await onMsg({ type, reqId: 1, payload }); const r = messages.pop(); assert(!r.error, r.error); return r.result; };

// erreurs : codes (traduits côté interface), jamais le fichier entier
messages.length = 0; await onMsg({ type: 'scan', reqId: 9, payload: { scope: 'file' } });
assert.strictEqual(messages.pop().error, 'INVALID_SCOPE');
penpot.selection = [];
messages.length = 0; await onMsg({ type: 'scan', reqId: 9, payload: { scope: 'selection' } });
assert.strictEqual(messages.pop().error, 'NO_SELECTION');

let r = await rpc('scan', { scope: 'page' });
assert.deepStrictEqual(r.kinds, { main: { boards: 2, checked: 2 }, copy: { boards: 2, checked: 2 }, free: { boards: 2, checked: 1 } }); // root (déjà décochée) + free

r = await rpc('clean', { scope: 'page', kinds: ['main'] });
assert.strictEqual(r.changed, 2);
assert.strictEqual(r.summary.kinds.copy.checked, 2, 'les copies ne sont pas touchées');

penpot.selection = [copy];
r = await rpc('scan', { scope: 'selection' });
assert.strictEqual(r.kinds.copy.boards, 2);
r = await rpc('clean', { scope: 'selection', kinds: ['main', 'copy', 'free'] });
assert.strictEqual(r.changed, 2);
assert.strictEqual(free.showInViewMode, true, 'hors sélection : intact');

r = await rpc('clean', { scope: 'page', kinds: ['free'] });
assert.strictEqual(r.changed, 1);
await rpc('setSetting', { key: 'lang', value: 'fr' });
assert.strictEqual((await rpc('init')).lang, 'fr');
console.log('plugin.test.js OK');
