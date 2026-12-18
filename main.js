const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');

app.commandLine.appendSwitch('unsafely-treat-insecure-origin-as-secure', 'file://');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'Jessa Tools',
          icon: path.join(__dirname, 'icon.ico'),
    backgroundColor: '#f8fafc',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile('index.html');

  win.webContents.session.setPermissionRequestHandler((wc, permission, callback) => {
    if (permission === 'media' || permission === 'camera') return callback(true);
    callback(false);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  win.webContents.on('did-finish-load', () => {
    const navCode = `
      (function () {
        if (document.getElementById('jessa-nav-bar')) return;

        var cssRules = [
          '#jessa-nav-bar{position:fixed;top:84px;left:20px;z-index:99999;display:inline-flex;align-items:center;gap:2px;padding:5px;background:rgba(255,255,255,0.85);backdrop-filter:blur(14px) saturate(180%);-webkit-backdrop-filter:blur(14px) saturate(180%);border-radius:999px;border:1px solid rgba(0,0,0,0.06);box-shadow:0 4px 20px rgba(0,0,0,0.08);font-family:Inter,sans-serif;}',
          'body.dark #jessa-nav-bar{background:rgba(30,41,59,0.85);border-color:rgba(255,255,255,0.08);box-shadow:0 4px 20px rgba(0,0,0,0.35);}',
          '#jessa-nav-bar button{width:32px;height:32px;border-radius:50%;border:none;background:transparent;color:#64748b;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;transition:background 0.15s,color 0.15s,transform 0.1s;}',
          'body.dark #jessa-nav-bar button{color:#94a3b8;}',
          '#jessa-nav-bar button:hover{background:rgba(34,197,94,0.12);color:#22c55e;}',
          'body.dark #jessa-nav-bar button:hover{background:rgba(34,197,94,0.2);color:#4ade80;}',
          '#jessa-nav-bar button:active{transform:scale(0.88);}',
          '#jessa-nav-bar button svg{width:16px;height:16px;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;fill:none;}',
          '#jessa-nav-bar .jessa-divider{width:1px;height:18px;background:rgba(0,0,0,0.08);margin:0 3px;}',
          'body.dark #jessa-nav-bar .jessa-divider{background:rgba(255,255,255,0.1);}'
        ];
        var style = document.createElement('style');
        style.textContent = cssRules.join('');
        document.head.appendChild(style);

        var svgB = '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>';
        var svgF = '<svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>';
        var svgH = '<svg viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>';

        var nav = document.createElement('div');
        nav.id = 'jessa-nav-bar';
        nav.innerHTML =
          '<button id="jessa-back" title="Back">' + svgB + '</button>' +
          '<button id="jessa-forward" title="Forward">' + svgF + '</button>' +
          '<div class="jessa-divider"></div>' +
          '<button id="jessa-home" title="Home">' + svgH + '</button>';
        document.body.appendChild(nav);

        document.getElementById('jessa-back').onclick = function () { history.back(); };
        document.getElementById('jessa-forward').onclick = function () { history.forward(); };
        document.getElementById('jessa-home').onclick = function () { window.location.href = 'index.html'; };
      })();
    `;
    win.webContents.executeJavaScript(navCode).catch((e) => console.error('Nav inject failed:', e));
  });
}

function buildMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Go Home', accelerator: 'Alt+Home', click: (item, win) => win && win.loadFile('index.html') },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }
      ]
    },
    {
      label: 'Navigate',
      submenu: [
        { label: 'Back',    accelerator: 'Alt+Left',  click: (item, win) => win && win.webContents.goBack() },
        { label: 'Forward', accelerator: 'Alt+Right', click: (item, win) => win && win.webContents.goForward() },
        { label: 'Home',    accelerator: 'Alt+Home',  click: (item, win) => win && win.loadFile('index.html') },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'View',
      submenu: [{ role: 'toggleDevTools' }]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  buildMenu();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});