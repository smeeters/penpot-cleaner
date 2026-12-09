# Circulez, y'a rien à voir

Plugin Penpot qui décoche **« Afficher en mode visualisation »** sur les composants importés de Figma (et sur toute autre board qui porte l'option). Disponible en français et en anglais ([read in English](README.en.md)).

## Installation

- [ ] Dans Penpot : `Ctrl + Alt + P` → coller `https://smeeters.github.io/penpot-cleaner/manifest.json` → Installer
- [ ] Penpot auto-hébergé (Docker) : si le gestionnaire de plugins n'apparaît pas, ajouter `enable-plugins` à `PENPOT_FLAGS` (frontend)

## Utilisation

- [ ] Choisir le périmètre : **Sélection** ou **Page courante** (jamais le fichier entier, pour rester rapide sur les grandes librairies)
- [ ] Choisir quoi nettoyer : **composants principaux**, **copies de composants**, **boards libres** (tout est activé par défaut)
- [ ] **Analyser** affiche « cochées / trouvées » par type ; **Nettoyer** décoche les types choisis
- [ ] En mode « Sélection », le décompte se met à jour tout seul ; en mode « Page courante », cliquer sur **Analyser**
- [ ] Annuler avec `Ctrl + Z`

## Interface

Charte « Lanterne » commune aux autres plugins : thème sombre, Atkinson Hyperlegible et Jersey 10 (embarquées), sélecteur EN / FR dans la ligne du titre (anglais par défaut, suit le navigateur au premier lancement, choix mémorisé).

## Développement / mise à jour du code

- [ ] Node.js ≥ 18, `npm install`
- [ ] Modifier `src/` (`src/plugin.js` : code sandbox/API, `src/main.js` : interface, `index.html` à la racine)
- [ ] `npm run build` → Vite produit tout dans `docs/` (servi par GitHub Pages) ; `public/` (manifest, icône, polices) est copié tel quel
- [ ] Garder le fichier vide `.nojekyll` (copié depuis `public/`) pour que GitHub Pages serve tout tel quel
- [ ] Commit et push sur `main` → GitHub Pages republie `https://smeeters.github.io/penpot-cleaner/`
- [ ] `npm test` évalue le `docs/plugin.js` construit avec un faux Penpot

## Version

Format de manifest `2` (schéma de manifest des plugins Penpot) — voir `public/manifest.json`.
