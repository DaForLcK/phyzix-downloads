const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell, nativeTheme } = require('electron');
const { readFile } = require('node:fs/promises');
const { extname, resolve, sep } = require('node:path');
const { compareVersions, createManualUpdateController, createUpdateController } = require('./update.cjs');

const site = new URL('https://phyzix.tail67d4c3.ts.net');
const downloads = 'https://phyzix.tail67d4c3.ts.net/download/';
let mainWindow = null;
let updateController = null;
const titleBarHeight = 36;
const hasTitleBarOverlay = process.platform === 'win32';
const titleBarCss = `
  html { background: var(--bg-app, #0f172a); }
  body { padding-top: ${titleBarHeight}px; box-sizing: border-box; }
  body::before {
    content: 'PHYZIX';
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: ${titleBarHeight}px;
    display: flex;
    align-items: center;
    padding: 0 16px;
    box-sizing: border-box;
    font: 700 12px/1 system-ui, sans-serif;
    letter-spacing: .14em;
    color: #7dd3fc;
    background: var(--bg-header, #0f172a);
    border-bottom: 1px solid #1e293b;
    -webkit-app-region: drag;
    user-select: none;
    z-index: 2147483647;
  }
  .min-h-screen { min-height: calc(100vh - ${titleBarHeight}px) !important; }
  header.sticky { top: ${titleBarHeight}px !important; }
`;
nativeTheme.themeSource = 'dark';
const webDirectory = resolve(__dirname, 'web');
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function openExternal(url) {
  if (new URL(url).protocol === 'https:') void shell.openExternal(url);
}

async function localResponse(request, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (pathname === '/') pathname = '/index.html';
  const file = resolve(webDirectory, '.' + pathname);
  if (!file.startsWith(webDirectory + sep)) return new Response('Not found', { status: 404 });

  try {
    const bytes = await readFile(file);
    return new Response(request.method === 'HEAD' ? null : bytes, {
      headers: { 'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream' },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

function showUpdateMessage(window, message, type = 'info') {
  const options = { type, title: 'Обновление PHYZIX', message, buttons: ['OK'] };
  return window && !window.isDestroyed()
    ? dialog.showMessageBox(window, options)
    : dialog.showMessageBox(options);
}

async function latestDesktopVersion() {
  const response = await fetch('https://api.github.com/repos/DaForLcK/phyzix-downloads/releases?per_page=20', {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'PHYZIX' },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('GitHub API ' + response.status);
  const releases = await response.json();
  const versions = releases
    .map(release => typeof release?.tag_name === 'string' ? release.tag_name.match(/^v(\d+\.\d+\.\d+)$/)?.[1] : null)
    .filter(Boolean);
  if (!versions.length) return null;
  return versions.sort((a, b) => compareVersions(b, a))[0];
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 360,
    minHeight: 540,
    backgroundColor: '#0f172a',
    autoHideMenuBar: true,
    ...(hasTitleBarOverlay ? {
      titleBarStyle: 'hidden',
      titleBarOverlay: { color: '#0f172a', symbolColor: '#e2e8f0', height: titleBarHeight },
    } : {}),
    webPreferences: {
      partition: 'persist:phyzix',
      preload: resolve(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow = window;
  if (hasTitleBarOverlay) {
    window.webContents.on('dom-ready', () => { void window.webContents.insertCSS(titleBarCss); });
  }
  window.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin === site.origin) return;
    event.preventDefault();
    openExternal(url);
  });
  const initialCheck = setTimeout(() => {
    if (updateController && !window.isDestroyed()) void updateController.check();
  }, 5000);
  const periodicCheck = setInterval(() => {
    if (updateController && !window.isDestroyed()) void updateController.check();
  }, 30 * 60 * 1000);
  window.on('closed', () => {
    clearTimeout(initialCheck);
    clearInterval(periodicCheck);
    if (mainWindow === window) mainWindow = null;
  });
  void window.loadURL(site.href);
}

app.whenReady().then(() => {
  const profile = session.fromPartition('persist:phyzix');
  profile.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  profile.protocol.handle('https', async request => {
    const url = new URL(request.url);
    if (url.origin === site.origin && !/^\/(?:api|signin-with-chatgpt|signout-with-chatgpt|callback)(?:\/|$)/.test(url.pathname)) {
      return localResponse(request, url);
    }

    try {
      return await profile.fetch(request, { bypassCustomProtocolHandlers: true });
    } catch {
      return new Response('Network unavailable', { status: 503 });
    }
  });
  if (app.isPackaged) {
    const sendStatus = status => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('phyzix:update-status', status);
    };
    updateController = process.platform === 'win32'
      ? createUpdateController(require('electron-updater').autoUpdater, { onStatus: sendStatus })
      : createManualUpdateController({
          currentVersion: app.getVersion(),
          latestVersion: latestDesktopVersion,
          openDownloads: () => openExternal(downloads),
          onStatus: sendStatus,
        });
    ipcMain.handle('phyzix:update-status', () => updateController.getState());
    ipcMain.handle('phyzix:update-install', () => updateController.install());
  }
  const update = updateController ? async (_item, window) => {
    const current = updateController.getState();
    if (current.status === 'downloading' || current.status === 'installing') {
      await showUpdateMessage(window, 'PHYZIX уже скачивает обновление. Подожди немного.');
      return;
    }
    const result = await updateController.install();
    if (result.status === 'current') await showUpdateMessage(window, 'У тебя уже последняя версия PHYZIX.');
    else if (result.status === 'error') {
      await showUpdateMessage(window, result.message || 'Не удалось обновить PHYZIX. Проверь интернет и попробуй ещё раз.', 'error');
    }
  } : null;
  const menu = [];
  if (process.platform === 'darwin') menu.push({ role: 'appMenu' });
  menu.push(
    { role: 'editMenu', label: 'Правка' },
    { role: 'viewMenu', label: 'Вид' },
    { label: 'Справка', submenu: [
      { label: 'PHYZIX ' + app.getVersion(), enabled: false },
      update ? { label: 'Обновить PHYZIX', click: (_item, window) => { void update(window); } }
        : { label: 'Скачать обновление', click: () => openExternal(downloads) },
      { label: 'Сайт PHYZIX', click: () => openExternal(site.href) },
    ] },
  );
  Menu.setApplicationMenu(Menu.buildFromTemplate(menu));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
