# Memotop — design

## Intention
Une to-do de bureau en surimpression, invocable par raccourci, pour noter vite, voir ses rappels et se discipliner avec un pomodoro. Usage personnel, sur deux Mac (développement ici, puis copie vers un autre Mac).

## Objectifs
- Fenêtre compacte toujours au premier plan (y compris apps plein écran, tous les Spaces).
- Raccourci global `⌘⇧Espace` : afficher/cacher, focus direct sur la saisie. Icône barre de menus.
- Tâches : ajout (Entrée), cocher, supprimer, rappel optionnel via `@15h` / `@15:30` → notification macOS.
- Pomodoro : tâche en focus, 25 min travail / 5 min pause, son + notification en fin, compteur par tâche.
- Style minimaliste fantasy : encre sombre translucide, or pâle, serif gravée embarquée (hors ligne).
- Données en JSON local (`userData/memotop.json`).
- Export : `npm run dist` → `.dmg` (non signé, 1re ouverture par clic droit → Ouvrir).

## Non-objectifs
- Intégration Claude (abandonnée par l'utilisateur).
- Synchronisation entre machines, comptes, cloud.
- Windows.

## Approches
- **Electron (choisi)** : Node déjà installé, API natives pour always-on-top, raccourci global, tray, notifications, packaging `.dmg`. Coût : ~100 Mo.
- Tauri : plus léger, mais nécessite la toolchain Rust.
- Swift natif : nécessite Xcode, itération plus lente.

## Laissé au constructeur
Structure des fichiers, son de fin (généré en WebAudio), détails visuels, persistance de la position de fenêtre.
