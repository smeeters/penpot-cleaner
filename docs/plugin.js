// Nettoyage / Viewer Cleanup — Penpot plugin (logic, plugin sandbox)
// Unticks "Show in view mode" on any board in the selection or the current page:
// component mains, component copies and free boards (each can be switched on/off in the UI).
penpot.ui.open("Nettoyage", `index.html?theme=${penpot.theme}`, { width: 320, height: 460 });

const tick = () => new Promise((r) => setTimeout(r, 0));
const send = (m) => penpot.ui.sendMessage(m);

// API names differ between Penpot versions: try each known spelling.
function call(s, names) {
  if (!s) return false;
  for (const fn of names) {
    if (typeof s[fn] === "function") {
      try { if (s[fn]()) return true; } catch (e) {}
    }
  }
  return false;
}
const isMain = (s) => call(s, ["isComponentMainInstance", "isMainComponent"]);
const isCopy = (s) => call(s, ["isComponentCopyInstance", "isComponentCopy"]);
const isVariantBox = (s) => call(s, ["isVariantContainer"]);

// Context inherited from ancestors (needed when the scope starts inside a component).
function ancestry(shape) {
  let inMain = false, inCopy = false;
  for (let p = shape.parent; p; p = p.parent) {
    if (isMain(p) || isVariantBox(p)) inMain = true;
    if (isCopy(p)) inCopy = true;
  }
  return { inMain, inCopy };
}

// Walk the scope and collect every shape that has the option, tagged main | copy | free.
async function collect(scope) {
  const roots = scope === "page" ? [penpot.currentPage.root] : penpot.selection.slice();
  const stack = roots.map((r) => ({ s: r, ...(scope === "page" ? { inMain: false, inCopy: false } : ancestry(r)) }));
  const items = [];
  const mains = new Set();
  let visited = 0;
  while (stack.length) {
    const { s, inMain, inCopy } = stack.pop();
    const main = inMain || isMain(s) || isVariantBox(s);
    const copy = !main && (inCopy || isCopy(s));
    if (isMain(s) && !inMain) mains.add(s.id);
    if (typeof s.showInViewMode === "boolean") {
      items.push({ shape: s, kind: main ? "main" : copy ? "copy" : "free" });
    }
    (s.children || []).forEach((c) => stack.push({ s: c, inMain: main, inCopy: copy }));
    if (++visited % 300 === 0) {
      send({ type: "progress", visited });
      await tick();
    }
  }
  return { items, visited, components: mains.size };
}

function summary(r) {
  const out = { visited: r.visited, components: r.components, kinds: {} };
  for (const k of ["main", "copy", "free"]) {
    const list = r.items.filter((i) => i.kind === k);
    out.kinds[k] = { boards: list.length, checked: list.filter((i) => i.shape.showInViewMode).length };
  }
  return out;
}

penpot.ui.onMessage(async (msg) => {
  if (!msg || !msg.type) return;
  try {
    if (msg.type === "scan") {
      send({ type: "scan-result", data: summary(await collect(msg.scope)) });
    } else if (msg.type === "clean") {
      const kinds = new Set(msg.kinds || ["main", "copy", "free"]);
      const r = await collect(msg.scope);
      let changed = 0;
      for (const { shape, kind } of r.items) {
        if (kinds.has(kind) && shape.showInViewMode) {
          shape.showInViewMode = false;
          changed++;
          if (changed % 300 === 0) await tick();
        }
      }
      send({ type: "clean-result", changed, data: summary(r) });
    }
  } catch (e) {
    send({ type: "error", message: String((e && e.message) || e) });
  }
});

// Cheap auto-refresh only when the user works on a selection.
penpot.on("selectionchange", () => send({ type: "selection-changed" }));
penpot.on("themechange", (theme) => send({ type: "theme", theme }));
