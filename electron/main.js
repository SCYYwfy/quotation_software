const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

// Detect if running in development mode
// Set via: cross-env ELECTRON_DEV=true electron .
const isDev = process.env.ELECTRON_DEV === 'true' || !app.isPackaged;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: '报价管理系统',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // Remove default menu bar
  mainWindow.setMenuBarVisibility(false);

  if (isDev) {
    // Development: load from Vite dev server (port 5000)
    const devUrl = 'http://localhost:5000';
    console.log(`[Electron] Loading dev URL: ${devUrl}`);
    mainWindow.loadURL(devUrl).catch((err) => {
      console.error(`[Electron] Failed to load dev URL: ${err.message}`);
      console.log('[Electron] Make sure the Vite dev server is running on port 5000');
      console.log('[Electron] Run: pnpm dev');
    });
    mainWindow.webContents.openDevTools();
  } else {
    // Production: load built files
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    console.log(`[Electron] Loading production file: ${indexPath}`);

    if (fs.existsSync(indexPath)) {
      mainWindow.loadFile(indexPath).catch((err) => {
        console.error(`[Electron] Failed to load file: ${err.message}`);
      });
    } else {
      console.error(`[Electron] Build output not found at: ${indexPath}`);
      console.log('[Electron] Run: pnpm build  first, then try again');
      // Fallback: try loading dev server
      console.log('[Electron] Falling back to dev server on port 5000...');
      mainWindow.loadURL('http://localhost:5000').catch(() => {
        mainWindow.loadURL(
          `data:text/html,<h1 style="font-family:sans-serif;text-align:center;margin-top:100px">构建文件未找到</h1><p style="text-align:center">请先运行 <code>pnpm build</code> 构建项目，然后重新启动应用。</p>`
        );
      });
    }
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
