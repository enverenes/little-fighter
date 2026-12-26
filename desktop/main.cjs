// The desktop app: one window that shows the game from its own files, and a file for the saved game.
const { app, BrowserWindow, ipcMain, Menu, net, powerSaveBlocker, protocol } = require('electron');
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');

const GAME = path.join(__dirname, 'game'), START = 'kessai://game/index.html';
protocol.registerSchemesAsPrivileged([{ scheme: 'kessai', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); // the game speaks before anything is pressed
app.commandLine.appendSwitch('disable-component-update'); // it never asks the internet for anything
let window = null;
const toggle = () => window?.setFullScreen(!window.isFullScreen());

function open() {
  window = new BrowserWindow({
    width: 1280, height: 720, minWidth: 640, minHeight: 360, useContentSize: true, fullscreen: !process.argv.includes('--windowed'), show: false, backgroundColor: '#000000', title: 'Kessai',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), devTools: !app.isPackaged, spellcheck: false },
  });
  window.once('ready-to-show', () => window.show()); window.on('closed', () => { window = null; });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); window.webContents.on('will-navigate', e => e.preventDefault());
  window.webContents.on('before-input-event', (e, key) => { if (key.type === 'keyDown' && !key.isAutoRepeat && (key.key === 'F11' || key.alt && key.key === 'Enter')) { e.preventDefault(); toggle(); } });
  void window.loadURL(START);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  const file = path.join(app.getPath('userData'), 'save.json');
  ipcMain.on('quit', () => app.quit()); ipcMain.on('full', toggle);
  ipcMain.on('read', e => { try { e.returnValue = fs.readFileSync(file, 'utf8'); } catch { e.returnValue = null; } });
  // Written beside the old one first, so a power cut never leaves half a save.
  ipcMain.on('write', (_, save) => { try { fs.writeFileSync(file + '.new', save); fs.renameSync(file + '.new', file); } catch (error) { console.error('The game could not be saved:', error); } });
  app.on('second-instance', () => { if (window?.isMinimized()) window.restore(); window?.focus(); });
  app.on('window-all-closed', () => app.quit());
  void app.whenReady().then(() => {
    protocol.handle('kessai', request => {
      const at = path.normalize(path.join(GAME, decodeURIComponent(new URL(request.url).pathname)));
      return at.startsWith(GAME + path.sep) ? net.fetch(pathToFileURL(at).toString()) : new Response(null, { status: 404 });
    });
    Menu.setApplicationMenu(null); powerSaveBlocker.start('prevent-display-sleep'); // a controller doesn't count as being there
    open();
  });
}
