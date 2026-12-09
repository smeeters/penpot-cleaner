// Nettoyage / Viewer Cleanup — Penpot plugin (logic, plugin sandbox)
// Scope: current selection or current page only (never the whole file).
penpot.ui.open("Nettoyage", `index.html?theme=${penpot.theme}`, { width: 320, height: 400 });

const tick = () => new Promise((r) => setTimeout(r, 0));
const send = (m) => penpot.ui.sendMessage(m);

// API name differs between Penpot versions: try each known spelling.
function isMain(s) {
  if (!s) return false;
  for (const fn of ["isComponentMainInstance", "isMainComponent"]) {
    if (typeof s[fn] === "function") {
      try { if (s[fn]()) return true; } catch (e) {}
    }
  }
  return false;
}

function insideMain(shape) {
  let p = shape.parent;
  while (p) {
    if (isMain(p)) return true;
    if (p.isVariantContainer && p.isVariantContainer()) return true;
    p = p.parent;
  }
  return false;
}

// Walk the scope; collect every board that sits in a component main (all levels).
async function collect(scope) {
  const roots = scope === "page" ? [penpot.currentPage.root] : penpot.selection.slice();
  const stack = roots.map((r) => ({ s: r, inMain: scope === "page" ? false : insideMain(r) }));
  const boards = [];
  const mains = new Set();
  let visited = 0;
  while (stack.length) {
    const { s, inMain } = stack.pop();
    const isMainShape = isMain(s);
    const isVar = !!(s.isVariantContainer && s.isVariantContainer());
    const flag = inMain || isMainShape || isVar;
    if (isMainShape && !inMain) mains.add(s.id); // count each component once, not nested parts
    if (flag && typeof s.showInViewMode === "boolean") boards.push(s);
    (s.children || []).forEach((c) => stack.push({ s: c, inMain: flag }));
    if (++visited % 300 === 0) {
      send({ type: "progress", visited });
      await tick();
    }
  }
  return { boards, mains: mains.size, visited };
}

function summary(r) {
  return {
    visited: r.visited,
    components: r.mains || (r.boards.length ? 1 : 0),
    boards: r.boards.length,
    checked: r.boards.filter((b) => b.showInViewMode).length,
  };
}

penpot.ui.onMessage(async (msg) => {
  if (!msg || !msg.type) return;
  try {
    if (msg.type === "scan") {
      send({ type: "scan-result", data: summary(await collect(msg.scope)) });
    } else if (msg.type === "clean") {
      const r = await collect(msg.scope);
      let changed = 0;
      for (const b of r.boards) {
        if (b.showInViewMode) {
          b.showInViewMode = false;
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
