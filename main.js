const { app, BrowserWindow, globalShortcut, Tray, Menu, ipcMain, Notification, nativeImage, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const SHORTCUT = 'CommandOrControl+Shift+Space';
const DATA_FILE = () => path.join(app.getPath('userData'), 'memotop.json');
const EMPTY = () => ({ tasks: [], focusId: null, pomo: { phase: 'idle', endsAt: null, pausedLeft: null }, durations: { work: 25, break: 5 }, bounds: null });

let win = null;
let tray = null;
let data = EMPTY();

// ---------- Persistance ----------
function loadData() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE(), 'utf8'));
    data = { ...EMPTY(), ...parsed, tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [] };
  } catch (e) {
    if (e.code !== 'ENOENT') {
      console.error('[memotop] Données illisibles, sauvegarde et démarrage à vide :', e.message);
      try { fs.copyFileSync(DATA_FILE(), DATA_FILE() + '.corrupt-' + Date.now()); } catch {}
    }
    data = EMPTY();
  }
}

function saveData() {
  const file = DATA_FILE();
  const tmp = file + '.tmp';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

// ---------- Fenêtre ----------
function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const w = 360, h = 520;
  const b = data.bounds || { width: w, height: h, x: workArea.x + workArea.width - w - 24, y: workArea.y + 24 };

  win = new BrowserWindow({
    ...b,
    minWidth: 280,
    minHeight: 220,
    frame: false,
    transparent: true,
    resizable: true,
    show: false,
    skipTaskbar: true,
    fullscreenable: false,
    hasShadow: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  pinAbove();
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => showWindow());

  let boundsTimer;
  const rememberBounds = () => {
    clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => { data.bounds = win.getBounds(); saveData(); }, 400);
  };
  win.on('move', rememberBounds);
  win.on('resize', rememberBounds);
}

// Au-dessus de tout, y compris d'une app en plein écran (bouton vert).
// Le niveau 'floating' passe sous les apps en plein écran : il faut 'screen-saver'.
// Réappliqué à chaque affichage, car macOS peut l'oublier après un changement de bureau.
function pinAbove() {
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
}

function showWindow() {
  if (!win) return;
  pinAbove();
  win.show();
  win.focus();
  win.webContents.send('shown');
}

function toggleWindow() {
  if (!win) return;
  if (win.isVisible() && win.isFocused()) win.hide();
  else showWindow();
}

// ---------- Barre de menus ----------
function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'renderer', 'trayTemplate.png'));
  icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip('Memotop — ⌘⇧Espace');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Afficher / Cacher   ⌘⇧Espace', click: toggleWindow },
    { type: 'separator' },
    { label: 'Ouvrir le dossier des données', click: () => require('electron').shell.showItemInFolder(DATA_FILE()) },
    { type: 'separator' },
    { label: 'Quitter Memotop', role: 'quit' },
  ]));
}

// ---------- IPC ----------
ipcMain.handle('load', () => data);
ipcMain.on('save', (_e, next) => { data = { ...data, ...next, bounds: data.bounds }; saveData(); });
ipcMain.on('hide', () => win && win.hide());
ipcMain.on('notify', (_e, { title, body }) => {
  if (Notification.isSupported()) new Notification({ title, body, silent: false }).show();
});

// ---------- Cycle de vie ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);

  app.whenReady().then(() => {
    if (process.platform === 'darwin' && app.dock) app.dock.hide();
    loadData();
    createWindow();
    createTray();
    if (!globalShortcut.register(SHORTCUT, toggleWindow)) {
      console.error(`[memotop] Raccourci ${SHORTCUT} indisponible (déjà utilisé ?). Utilise l'icône de la barre de menus.`);
    }
  });

  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', (e) => e.preventDefault());
}
