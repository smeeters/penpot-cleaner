// Nettoyage / Viewer Cleanup — Penpot plugin (logic, runs in the plugin sandbox)
penpot.ui.open("Nettoyage", `index.html?theme=${penpot.theme}`, { width: 320, height: 380 });

// Every board of a component main: the root, nested boards and, for variants, the container.
function collectBoards(main) {
  const out = [];
  const walk = (s) => {
    if (typeof s.showInViewMode === "boolean") out.push(s);
    (s.children || []).forEach(walk);
  };
  walk(main);
  const p = main.parent;
  if (p && p.isVariantContainer && p.isVariantContainer() && typeof p.showInViewMode === "boolean") {
    out.push(p);
  }
  return out;
}

function scan() {
  const comps = penpot.library.local.components;
  let boards = 0;
  let checked = 0;
  let componentsAffected = 0;
  const seen = new Set();
  for (const c of comps) {
    const main = c.mainInstance();
    if (!main) continue;
    const list = collectBoards(main).filter((b) => !seen.has(b.id));
    list.forEach((b) => seen.add(b.id));
    const on = list.filter((b) => b.showInViewMode).length;
    boards += list.length;
    checked += on;
    if (on) componentsAffected++;
  }
  return { components: comps.length, componentsAffected, boards, checked };
}

function clean() {
  const comps = penpot.library.local.components;
  const seen = new Set();
  let changed = 0;
  for (const c of comps) {
    const main = c.mainInstance();
    if (!main) continue;
    for (const b of collectBoards(main)) {
      if (seen.has(b.id)) continue;
      seen.add(b.id);
      if (b.showInViewMode) {
        b.showInViewMode = false;
        changed++;
      }
    }
  }
  return changed;
}

penpot.ui.onMessage((msg) => {
  if (!msg || !msg.type) return;
  if (msg.type === "scan") {
    penpot.ui.sendMessage({ type: "scan-result", data: scan() });
  } else if (msg.type === "clean") {
    const changed = clean();
    penpot.ui.sendMessage({ type: "clean-result", changed, data: scan() });
  }
});

penpot.on("themechange", (theme) => penpot.ui.sendMessage({ type: "theme", theme }));
