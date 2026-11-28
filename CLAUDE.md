# CLAUDE.md

Memotop est une to-do de bureau pour macOS. La fenêtre reste toujours au premier plan, un raccourci global l'affiche ou la cache, et elle intègre un pomodoro. Le style « Nuages » est épuré et chaleureux : ciel bleu translucide, nuages dessinés qui flottent et clignent des yeux, typos rondes. L'app est faite avec Electron, en JavaScript vanilla, sans framework ni bundler.

## Commandes

```bash
npm start        # lancer en dev
npm test         # node:test sur test/*.test.js
npm run icons    # régénérer build/icon.png et renderer/trayTemplate*.png
npm run dist     # .dmg universel non signé (ad hoc) dans dist/
```

## Architecture

- `main.js` est le processus principal. Il gère :
  - la fenêtre sans bordure et transparente, toujours au premier plan au niveau `'screen-saver'` (le niveau `'floating'` passe sous les apps en plein écran), visible sur tous les Spaces et par-dessus le plein écran. `pinAbove()` réapplique ces réglages à chaque affichage ;
  - le raccourci global `CommandOrControl+Shift+Space` ;
  - l'icône de la barre de menus, le Dock caché (`LSUIElement`) et l'instance unique ;
  - la persistance JSON dans `userData/memotop.json`, avec écriture atomique tmp + rename. Un fichier corrompu est mis de côté et l'app démarre à vide ;
  - les notifications.
- `preload.js` expose `window.memo` : `load`, `save`, `notify`, `hide`, `onShown`. Le renderer n'a jamais accès à Node (`contextIsolation`).
- `src/core.js` contient la logique **pure**, partagée entre Node (tests) et le navigateur (`window.Core`) : `parseInput` (rappels `@15h`, `@15h30`, `@9:05` ; une heure passée renvoie au lendemain) et la machine d'état du pomodoro (`startPomo`, `pausePomo`, `resetPomo`, `tick`, `remaining`), qui prend des durées réglables en option (`durations`, `clampMinutes`, de 1 à 180 min). Toute nouvelle logique testable va ici, avec un test dans `test/core.test.js`.
- `artifact/memotop.html` est la version artifact Claude (https://claude.ai/artifact/FAjM76BCwjdi51yVewoHai), en un seul fichier : habillage « Nuages », durées du pomodoro réglables, données dans la base privée de l'artifact, et app de bureau via la capacité `desktop` (fenêtre flottante, raccourci global, notifications, barre de menus). Sa logique pomodoro est une copie de `src/core.js` : garde les deux cohérentes. L'artifact ne peut pas passer par-dessus une app en plein écran (limite de l'app Claude), d'où l'app Electron.
- `renderer/` contient l'interface (`index.html`, `styles.css`, `app.js`). `app.js` a une version simulée de `window.memo` basée sur localStorage, pour un aperçu hors Electron.

## Conventions

- Interface, textes et commits en français.
- Le pomodoro est basé sur un horodatage de fin (`endsAt`), pas sur un décompte, et `backgroundThrottling: false`. Il doit continuer quand la fenêtre est cachée.
- L'app ne fait aucune requête réseau. Les polices viennent de `@fontsource` (Fredoka pour les titres et chiffres, M PLUS Rounded 1c pour le texte), sous-ensemble latin uniquement, chargées depuis `node_modules` ; seuls ces fichiers latins sont dans les `files` du build (le paquet M PLUS complet pèse plus de 40 Mo). La CSP de `index.html` est en `'self'` uniquement : pas d'attribut `style` dans le HTML, les variantes passent par des classes (voir `.kumo.k1` à `.k4`).
- La palette est définie dans les variables CSS de `:root` (ciel, encre bleu nuit, blanc translucide) : réutilise-les plutôt que des couleurs en dur. Les animations utilisent transform et opacity, pas width ou height.
- Le build mac est universel, signé ad hoc (`identity: "-"`), avec `hardenedRuntime: false`. Sans ce dernier réglage, l'app refuse de démarrer.

## Vérifier un changement visuel

L'aperçu du navigateur intégré ne charge ni les polices ni localStorage, car la page y est ouverte en `data:`. Pour voir le vrai rendu, il faut capturer la fenêtre Electron avec un petit script : une `BrowserWindow` avec le preload, des handlers IPC `load` et `save` qui renvoient des données d'exemple, puis `webContents.capturePage()`.
