/* Nothing to See Here — interface « Lanterne ». Communique avec plugin.js par messages. */
'use strict';
import { LOGO } from './icons.js';
import { initLang, getLang, setLang, t } from './i18n.js';
import './ui.css';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KINDS = ['main', 'copy', 'free'];

function trErr(msg) {
  if (typeof msg !== 'string') return msg;
  if (msg.startsWith('UNKNOWN_ACTION:')) return t('rpc.unknownAction', { type: msg.slice('UNKNOWN_ACTION:'.length) });
  const k = 'err.' + msg, v = t(k);
  return v === k ? msg : v;
}
const fmtInt = n => new Intl.NumberFormat(getLang()).format(n);
$('#logo').innerHTML = LOGO;

// ================================================================ RPC
let reqSeq = 0; const pending = new Map();
function call(type, payload) {
  return new Promise((resolve, reject) => {
    const reqId = ++reqSeq;
    const timer = setTimeout(() => { if (pending.has(reqId)) { pending.delete(reqId); reject(new Error(t('rpc.timeout', { type }))); } }, 60000);
    pending.set(reqId, { resolve: v => { clearTimeout(timer); resolve(v); }, reject: e => { clearTimeout(timer); reject(e); } });
    parent.postMessage({ type, reqId, payload }, '*');
  });
}
window.addEventListener('message', ev => {
  if (ev.source !== parent) return; // n'accepte que les messages du plugin hôte (penpot.js)
  const m = ev.data; if (!m || !m.type) return;
  if (m.type === 'reply') { const p = pending.get(m.reqId); if (!p) return; pending.delete(m.reqId); m.error ? p.reject(new Error(m.error)) : p.resolve(m.result); }
  else if (m.type === 'selection') { if (S.scope === 'selection') scan(); }
});
function toast(msg) { const t2 = $('#toast'); t2.textContent = msg; t2.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t2.classList.remove('show'), 2400); }

// ================================================================ langue
initLang({
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* noop */ } },
});
const S = { scope: 'selection', last: null };

function render() {
  document.documentElement.lang = getLang();
  document.title = t('app.title');
  $('.name').textContent = t('app.title');
  $('#lang').setAttribute('aria-label', t('lang.label'));
  $('#lang [data-l="en"]').title = t('lang.en.title');
  $('#lang [data-l="fr"]').title = t('lang.fr.title');
  $$('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === getLang()));
  $('#intro').textContent = t('intro');
  $('#scope').setAttribute('aria-label', t('scope.group'));
  $$('#scope button').forEach(b => { b.textContent = t('scope.' + b.dataset.s); b.setAttribute('aria-pressed', b.dataset.s === S.scope); });
  KINDS.forEach(k => {
    $(`[data-k="${k}"]`).textContent = t('kind.' + k);
    const d = S.last && S.last.kinds[k], pill = $('#n-' + k);
    pill.textContent = d ? `${fmtInt(d.checked)} / ${fmtInt(d.boards)}` : '–';
    pill.className = 'pill ' + (!d ? 'n' : d.checked > 0 ? 'w' : d.boards > 0 ? 'p' : 'n');
  });
  $('#scan').textContent = t('btn.scan');
  $('#clean').textContent = t('btn.clean');
  const toClean = S.last ? KINDS.filter(k => $('#k-' + k).checked).reduce((n, k) => n + S.last.kinds[k].checked, 0) : 0;
  $('#clean').disabled = toClean === 0;
}
function changeLang(lang) {
  setLang(lang);
  call('setSetting', { key: 'lang', value: lang }).catch(() => {});
  render();
}
$$('#lang button').forEach(b => b.onclick = () => changeLang(b.dataset.l));

// ================================================================ actions
const wanted = () => KINDS.filter(k => $('#k-' + k).checked);
async function scan() {
  $('#status').textContent = t('status.busy');
  try {
    S.last = await call('scan', { scope: S.scope });
    const total = KINDS.reduce((n, k) => n + S.last.kinds[k].boards, 0);
    $('#status').textContent = total === 0
      ? (S.scope === 'selection' && S.last.visited === 0 ? t('status.selectHint') : t('status.empty', { visited: fmtInt(S.last.visited) }))
      : '';
  } catch (e) { $('#status').textContent = trErr(e.message); }
  render();
}
async function clean() {
  $('#clean').disabled = true;
  try {
    const r = await call('clean', { scope: S.scope, kinds: wanted() });
    S.last = r.summary;
    const msg = r.changed ? t('status.done', { n: fmtInt(r.changed) }) : t('status.none');
    $('#status').textContent = msg; toast(msg);
  } catch (e) { $('#status').textContent = trErr(e.message); }
  render();
}
$$('#scope button').forEach(b => b.onclick = () => { S.scope = b.dataset.s; S.last = null; render(); if (S.scope === 'selection') scan(); });
KINDS.forEach(k => $('#k-' + k).onchange = render);
$('#scan').onclick = scan;
$('#clean').onclick = clean;

// ================================================================ démarrage
render();
call('init').then(r => { if (r && r.lang) { setLang(r.lang); render(); } }).catch(() => {}).finally(scan);
