# Nothing to See Here

Penpot plugin that unticks **“Show in view mode”** on components imported from Figma (and on any other board that carries the option). Available in English and French ([lire en français](README.md)).

## Install

- [ ] In Penpot: `Ctrl + Alt + P` → paste `https://smeeters.github.io/penpot-cleaner/manifest.json` → Install
- [ ] Self-hosted Docker: if the plugin manager doesn't appear, add `enable-plugins` to `PENPOT_FLAGS` (frontend)

## How it works

- [ ] Pick the scope: **Selection** or **Current page** (never the whole file, so it stays fast on large libraries)
- [ ] Choose what to clean: **component mains**, **component copies**, **free boards** (all on by default)
- [ ] **Scan** shows “ticked / found” for each type; **Clean** unticks the chosen types
- [ ] In “Selection” mode the count refreshes by itself; in “Current page” mode, press **Scan**
- [ ] Undo with `Ctrl + Z`

## Interface

"Lanterne" charter shared with the other plugins: dark theme, Atkinson Hyperlegible and Jersey 10 (embedded), EN / FR selector in the title row (English by default, follows the browser on first run, choice remembered).

## Development / updating the code

- [ ] Node.js ≥ 18, `npm install`
- [ ] Edit files under `src/` (`src/plugin.js` is the sandbox/API code, `src/main.js` is the UI, `index.html` at the repo root)
- [ ] `npm run build` → Vite bundles everything into `docs/` (served by GitHub Pages); `public/` (manifest, icon, fonts) is copied as-is
- [ ] Keep the empty `.nojekyll` file (copied from `public/`) so GitHub Pages serves everything as-is
- [ ] Commit and push to `main` → GitHub Pages republishes `https://smeeters.github.io/penpot-cleaner/`
- [ ] `npm test` evaluates the built `docs/plugin.js` against a mock Penpot

## Version

Manifest format `2` (Penpot's plugin-manifest schema) — see `public/manifest.json`.
