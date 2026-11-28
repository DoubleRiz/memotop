# ✦ Memotop

Une petite to-do toujours au premier plan, avec un pomodoro, dans un style « nuages » : ciel bleu translucide, nuages souriants et typos rondes.

## Utilisation

| Action | Comment |
|---|---|
| Afficher / cacher | `⌘ ⇧ Espace` (ou l'étoile ✦ dans la barre de menus) |
| Cacher | `Échap` ou ✕ |
| Ajouter une tâche | taper puis `Entrée` |
| Ajouter un rappel | finir par `@15h`, `@15h30` ou `@9:05` (heure passée → demain) |
| Accomplir / rouvrir | clic sur le losange ◇ |
| Mettre en focus pomodoro | clic sur le titre (ou ✦ au survol) |
| Modifier | double-clic sur le titre |
| Supprimer | ✕ au survol |
| Pomodoro | ▶ lance 25 min de travail puis 5 min de repos ; ❚❚ pause ; ↺ remet à zéro |

Chaque pomodoro terminé ajoute un point ● à la tâche en focus. Fin de pomodoro et rappels : son doux et notification macOS.

La fenêtre se déplace en la saisissant par le titre. Elle se redimensionne par les bords et retient sa position.

## Installer sur un Mac

1. Ouvrir `dist/Memotop-1.0.0-universal.dmg` et glisser **Memotop** dans **Applications**. Le build est universel : il marche sur Apple Silicon et sur Intel.
2. **Première ouverture** : l'app n'est pas signée par un compte développeur Apple. Fais un clic droit sur Memotop → **Ouvrir** → **Ouvrir**.
   Si macOS dit que l'app est « endommagée », lance ceci une fois dans le Terminal :
   ```bash
   xattr -cr /Applications/Memotop.app
   ```
3. Autoriser les notifications quand macOS le demande (Réglages Système → Notifications → Memotop).
4. *(Optionnel)* Pour lancer Memotop au démarrage : Réglages Système → Général → Ouverture → ajouter Memotop.

## Transférer vers un autre Mac

- **L'app** : copie seulement le fichier `.dmg` (AirDrop, clé USB…), puis suis les étapes « Installer ».
- **Tes tâches** (optionnel) : copie le fichier
  `~/Library/Application Support/memotop/memotop.json` au même endroit sur l'autre Mac, app fermée.
  Le menu de l'étoile ✦ contient « Ouvrir le dossier des données ».
- **Le code source** (pour continuer à développer) : copie le dossier du projet sans `node_modules/` ni `dist/`, puis `npm install` sur l'autre Mac.

## Développement

```bash
npm install
npm start        # lancer en mode développement
npm test         # tests de la logique (rappels, pomodoro)
npm run icons    # régénérer les icônes
npm run dist     # produire dist/Memotop-<version>-universal.dmg
```

Structure :
- `main.js` gère la fenêtre, le raccourci, la barre de menus, la sauvegarde JSON et les notifications.
- `preload.js` est le pont sécurisé vers l'interface.
- `src/core.js` contient la logique pure (lecture de `@15h`, minuteur pomodoro) et est testé.
- `renderer/` contient l'interface (HTML/CSS/JS, polices embarquées, aucune requête réseau).
