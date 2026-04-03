const { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage } = require('electron')
const path = require('path')

let tray = null;
let win = null;

function createWindow () {
  win = new BrowserWindow({
    width: 280, // Increased width slightly to prevent clipping of the shadow
    height: 280, // Increased height slightly
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false, // We handle shadow in CSS now to prevent clipping
    resizable: false,
    skipTaskbar: true, // Don't show in alt-tab or taskbar
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      // Security settings for making fetch requests from the renderer
      webSecurity: true, 
      allowRunningInsecureContent: false
    }
  })
  
  // Keep it on all workspaces (macOS & Linux)
  if (process.platform === 'darwin' || process.platform === 'linux') {
    try {
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    } catch (e) {
      console.log('Failed to set visible on all workspaces', e);
    }
  }
  
  win.loadFile('index.html')

  ipcMain.on('hide-app', () => win.hide());
  ipcMain.on('open-external', (e, url) => shell.openExternal(url));
  ipcMain.on('resize-window', (e, width, height) => {
    // Add extra padding space to the requested window size for the CSS drop shadow
    if (win) win.setSize(width + 20, height + 20, true); 
  });
}

function createTray() {
  // macOS expects EXACTLY a 22x22 image for standard tray icons. 
  // If we provide a larger image without marking it as @2x, it renders huge and stretches the menu bar item.
  // This is a 22x22 transparent PNG with a crisp 15x15 ring inside to match native proportions perfectly.
  const pngIcon = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAAABmJLR0QA/wD/AP+gvaeTAAABV0lEQVQ4jdWUO07DQBCGv1DgXADSECqkKKHhCgTSwUEQBSY0IHE0EBAukJCGkBIbCVFAH8mmmFm8Wr/WooGRRrb/mfk9O4+F/yYtT78OsKXvEfD+m5+2gTEwB1JHn4AQCJqS7gJLJblXkiPVULEUeAEGTUi/kCPvV/gNgVh9a8nbmmkEdD2S6Cr5gpqynCNHdDPtA6eqfcd2qDFnVcRz4M7BroEVWeNWitkyAWZlpB0NDC1sD0jIT0WiNiNjxTcNsGYZTU2XFnZA8ay3kOYZMTE/fbGJUyvIxerExCRFxJE+dyzstoQ8BW6sbxMTFfgCslEPDnZFvnmXjs8jMC0jhWzchg7eA05Ue45thMe4BciaxvgtyDbwBjzjcW8MkDWNkeEvk5GSfpJfmkryBXLECTKnx6oXSE1TzdSb1EiALMuM/IJMkZqulwX7XvQbZDV/BT6aZvn35Rs8e11Kk732rgAAAABJRU5ErkJggg==`;
  
  // We use createFromDataURL but then we can resize it explicitly to tell Electron the exact logical size
  let icon = nativeImage.createFromDataURL(pngIcon);
  icon = icon.resize({ width: 22, height: 22 });
  
  // Set as template image so macOS automatically adjusts color for dark/light mode
  if (process.platform === 'darwin') {
    icon.setTemplateImage(true);
  }
  
  tray = new Tray(icon);
  
  // We no longer set title 'OR' to avoid duplicate text next to icon
  // tray.setTitle('OR'); 
  
  tray.setToolTip('TokenLens Monitor');

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show Widget', click: () => win.show() },
    { type: 'separator' },
    { label: 'Quit TokenLens Monitor', click: () => {
      app.isQuiting = true;
      app.quit();
    }}
  ]);
  tray.setContextMenu(contextMenu);
  
  tray.on('click', (event, bounds) => {
    if (win.isVisible()) {
      win.hide();
    } else {
      if (process.platform !== 'darwin' && bounds && bounds.x !== 0 && bounds.y !== 0) {
        // Position window near the tray icon on Windows/Linux
        const windowBounds = win.getBounds();
        const x = Math.round(bounds.x + (bounds.width / 2) - (windowBounds.width / 2));
        let y = Math.round(bounds.y - windowBounds.height); // Show above tray on Windows
        // Basic check if y is offscreen (e.g., tray is at the top)
        if (y < 0) y = bounds.y + bounds.height;
        win.setPosition(x, y, false);
      }
      win.show();
    }
  });
}

app.whenReady().then(() => {
  // Hide the dock icon so it behaves like a pure menu bar app
  if (process.platform === 'darwin') {
    app.dock.hide();
  }
  
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
    else win.show()
  });
})

// Prevent the app from quitting when the window is hidden
app.on('window-all-closed', (e) => {
  e.preventDefault();
})
