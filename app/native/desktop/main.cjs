const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron');
const { readFile } = require('node:fs/promises');
const { extname, resolve, sep } = require('node:path');
const { createUpdateAction } = require('./update.cjs');

const site = new URL('https://phyzix-workshop.glacialeagle2.chatgpt.site');
const downloads = 'https://daforlck.github.io/phyzix-downloads/';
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

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 360,
    minHeight: 540,
    backgroundColor: '#0f172a',
    webPreferences: {
      partition: 'persist:phyzix',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin === site.origin) return;
    event.preventDefault();
    openExternal(url);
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
  const update = app.isPackaged && process.platform === 'win32'
    ? createUpdateAction(require('electron-updater').autoUpdater, showUpdateMessage)
    : null;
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
