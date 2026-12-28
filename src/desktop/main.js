import { app, BrowserWindow, protocol, shell } from 'electron';
import { LIBRARY, makeFolders, own, save, serve } from './library.js';

// Uncapped frames: an aim trainer wants the newest mouse position on screen, not a synced one.
app.commandLine.appendSwitch('disable-frame-rate-limit');
app.commandLine.appendSwitch('disable-gpu-vsync');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{ scheme: 'aim', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

/** What the page can ask for, as POST /do/<name>. */
const actions = {
  async save(o) {
    const [url, old] = save(o);
    if (old) await shell.trashItem(old);
    return url;
  },
  trash: o => shell.trashItem(own(o.url)),
  async folder() {
    makeFolders();
    const error = await shell.openPath(LIBRARY);
    if (error) throw new Error(error);
  },
};

app.whenReady().then(() => {
  protocol.handle('aim', async req => {
    const { pathname } = new URL(req.url), action = pathname.match(/^\/do\/(\w+)$/)?.[1];
    if (action && req.method === 'POST' && Object.hasOwn(actions, action)) {
      try { return new Response(await actions[action](await req.json()) ?? ''); }
      catch (e) { console.error(e); return new Response(e.message, { status: 400 }); }
    }
    const r = serve(pathname);
    return new Response(r?.body ?? 'Not found', { status: r ? 200 : 404, headers: { 'content-type': r?.type ?? 'text/plain' } });
  });
  const win = new BrowserWindow({ width: 1600, height: 900, show: false, backgroundColor: '#aeb4b8', autoHideMenuBar: true, title: 'OpenAimTrain', webPreferences: { backgroundThrottling: false } });
  win.setMenu(null);
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type === 'keyDown' && k.key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (k.type === 'keyDown' && k.key === 'F12') win.webContents.toggleDevTools();
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadURL('aim://app/');
});
app.on('window-all-closed', () => app.quit());
