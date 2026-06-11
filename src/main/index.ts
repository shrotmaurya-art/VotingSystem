import { app, BrowserWindow, globalShortcut, ipcMain, safeStorage, Menu } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------------------------------------------------------------------------
// Paths & Globals
// ---------------------------------------------------------------------------
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.env.DIST = path.join(__dirname, '../dist');
process.env.VITE_PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(process.env.DIST, '../public');

/** Encrypted session token file path — stored in OS user data directory */
const TOKEN_FILE_PATH = path.join(app.getPath('userData'), 'session.enc');

let isKioskExitAllowed = false;
let isAdminModeActive = false;

// ---------------------------------------------------------------------------
// WINDOW LAYERING:
// Voter window is always on top during election.
// Admin is intentionally behind voter window.
// Use Ctrl+Shift+Q to close voter and see admin.
// Use Ctrl+Shift+A to bring admin to front temporarily.
// Use Ctrl+Shift+V to reopen voter window.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// IPC: Token Storage Handlers
// ---------------------------------------------------------------------------

ipcMain.handle('store-token', (_event, token: string): void => {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('safeStorage is not available on this system.');
  }
  const encrypted = safeStorage.encryptString(token);
  fs.writeFileSync(TOKEN_FILE_PATH, encrypted);
});

ipcMain.handle('get-token', (): string | null => {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('safeStorage is not available on this system.');
  }
  if (!fs.existsSync(TOKEN_FILE_PATH)) return null;
  const encrypted = fs.readFileSync(TOKEN_FILE_PATH);
  return safeStorage.decryptString(encrypted);
});

ipcMain.handle('clear-token', (): void => {
  try {
    fs.rmSync(TOKEN_FILE_PATH, { force: true });
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
  }
});

ipcMain.on('open-admin-window', () => {
  isAdminModeActive = true;

  // Step 1: disable voter alwaysOnTop first
  if (voterWindow && !voterWindow.isDestroyed()) {
    voterWindow.setAlwaysOnTop(false);
    voterWindow.setKiosk(false);
  }

  // Step 2: handle admin window
  if (!adminWindow || adminWindow.isDestroyed()) {
    createAdminWindow();
    adminWindow?.webContents.once('did-finish-load', () => {
      adminWindow?.show();
      adminWindow?.focus();
      adminWindow?.moveTop();
    });
  } else {
    adminWindow?.restore();
    adminWindow?.show();
    adminWindow?.focus();
    adminWindow?.moveTop();
  }

  // Step 3: when admin loses focus — restore voter kiosk
  adminWindow?.once('blur', () => {
    if (isAdminModeActive) {
      // admin lost focus — check if we should
      // restore voter kiosk
    }
  });
});

ipcMain.on('restore-voter-kiosk', () => {
  isAdminModeActive = false;
  if (voterWindow && !voterWindow.isDestroyed()) {
    voterWindow.setAlwaysOnTop(true);
    voterWindow.setKiosk(true);
    voterWindow.focus();
  }
});

ipcMain.on('election-ended', (): void => {
  if (voterWindow && !voterWindow.isDestroyed()) {
    voterWindow.webContents.send('election-ended');
  }
});

// ---------------------------------------------------------------------------
// Window References
// ---------------------------------------------------------------------------
let adminWindow: BrowserWindow | null = null;
let voterWindow: BrowserWindow | null = null;

// ---------------------------------------------------------------------------
// Admin Window
// ---------------------------------------------------------------------------
function createAdminWindow(): void {
  if (adminWindow && !adminWindow.isDestroyed()) {
    adminWindow.focus();
    return;
  }

  adminWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    frame: true,
    resizable: true,
    movable: true,
    minimizable: true,
    maximizable: true,
    closable: true,
    skipTaskbar: false,
    alwaysOnTop: false,
    icon: path.join(process.env.VITE_PUBLIC!, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (app.isPackaged) {
    adminWindow.loadFile(path.join(__dirname, '../dist/index.html'), { hash: '/admin/login' });
  } else {
    adminWindow.loadURL('http://localhost:5173#/admin/login');
  }

  adminWindow.on('close', () => {
    isKioskExitAllowed = true;
    app.quit();
  });
}

// ---------------------------------------------------------------------------
// Voter Window
// ---------------------------------------------------------------------------
function createVoterWindow(): void {
  if (voterWindow && !voterWindow.isDestroyed()) {
    voterWindow.focus();
    return;
  }

  voterWindow = new BrowserWindow({
    fullscreen: true,
    kiosk: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    skipTaskbar: true,
    icon: path.join(process.env.VITE_PUBLIC!, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (app.isPackaged) {
    voterWindow.loadFile(path.join(__dirname, '../dist/index.html'), { hash: '/voter' });
  } else {
    voterWindow.loadURL('http://localhost:5173#/voter');
  }

  // Prevent window close via any method
  voterWindow.on('close', (event) => {
    if (!isKioskExitAllowed) {
      event.preventDefault();
    }
  });

  voterWindow.on('closed', () => {
    // Voter is fully closed — bring admin forward
    if (adminWindow && !adminWindow.isDestroyed()) {
      adminWindow.show();
      adminWindow.focus();
      adminWindow.moveTop();
      // Force it to front on Windows
      adminWindow.setAlwaysOnTop(true);
      setTimeout(() => {
        if (adminWindow && !adminWindow.isDestroyed()) {
          adminWindow.setAlwaysOnTop(false);
        }
      }, 100);
    }
  });

  // Block Alt+F4 and other OS-level shortcuts
  voterWindow.webContents.on('before-input-event', (event, input) => {
    if (input.control && input.shift && (input.key === 'q' || input.key === 'Q') && input.type === 'keyDown') {
      isKioskExitAllowed = true;
      voterWindow?.setKiosk(false);
      voterWindow?.setAlwaysOnTop(false);
      voterWindow?.close();
      isKioskExitAllowed = false;
      setTimeout(() => {
        if (adminWindow && !adminWindow.isDestroyed()) {
          adminWindow.show();
          adminWindow.focus();
          adminWindow.moveTop();
        }
      }, 300);
      return;
    }

    if (input.alt && input.key === 'F4') {
      event.preventDefault();
    }
    // Block Win key
    if (input.key === 'Meta') {
      event.preventDefault();
    }
    // Block Alt+Tab (prevent switching)
    if (input.alt && input.key === 'Tab') {
      event.preventDefault();
    }
    // Block Ctrl+W (close tab)
    if (input.control && (input.key === 'w' || input.key === 'W')) {
      event.preventDefault();
    }
  });
}

// ---------------------------------------------------------------------------
// Global Keyboard Shortcuts
// ---------------------------------------------------------------------------
function registerShortcuts(): void {
  // Ctrl+Shift+Q — close ONLY voter window, keep admin open
  globalShortcut.register('CommandOrControl+Shift+Q', () => {
    isAdminModeActive = false;
    if (voterWindow && !voterWindow.isDestroyed()) {
      isKioskExitAllowed = true;
      voterWindow.setKiosk(false);
      voterWindow.setAlwaysOnTop(false);
      voterWindow.close();
      isKioskExitAllowed = false;
    }
    setTimeout(() => {
      if (adminWindow && !adminWindow.isDestroyed()) {
        adminWindow.show();
        adminWindow.focus();
        adminWindow.moveTop();
      }
    }, 300);
  });

  // Ctrl+Shift+V — reopen voter window if it was closed
  globalShortcut.register('CommandOrControl+Shift+V', () => {
    isAdminModeActive = false;
    if (!voterWindow || voterWindow.isDestroyed()) {
      createVoterWindow();
    } else {
      voterWindow.setAlwaysOnTop(true);
      voterWindow.setKiosk(true);
      voterWindow.show();
      voterWindow.focus();
    }
  });

  // Ctrl+Shift+A — focus admin window (bring to front)
  globalShortcut.register('CommandOrControl+Shift+A', () => {
    isAdminModeActive = true;

    // Disable voter kiosk temporarily
    if (voterWindow && !voterWindow.isDestroyed()) {
      voterWindow.setAlwaysOnTop(false);
      voterWindow.setKiosk(false);
    }

    if (!adminWindow || adminWindow.isDestroyed()) {
      createAdminWindow();
    } else {
      adminWindow.restore();
      adminWindow.show();
      adminWindow.focus();
      adminWindow.moveTop();
    }
  });

  // Ctrl+Shift+H — open House Visibility Settings Panel
  globalShortcut.register('CommandOrControl+Shift+H', () => {
    if (voterWindow && !voterWindow.isDestroyed()) {
      // Temporarily exit kiosk to allow panel interaction
      voterWindow.setKiosk(false);
      voterWindow.setAlwaysOnTop(false);
      // Send IPC to renderer to open the panel
      voterWindow.webContents.send('open-house-settings');
    }
  });

  // Ctrl+Shift+D — open DevTools for voter window
  globalShortcut.register('CommandOrControl+Shift+D', () => {
    if (voterWindow && !voterWindow.isDestroyed()) {
      voterWindow.setKiosk(false);
      voterWindow.setAlwaysOnTop(false);
      voterWindow.webContents.openDevTools({ mode: 'detach' });
    }
  });

  // Ctrl+Shift+F — open DevTools for admin window
  globalShortcut.register('CommandOrControl+Shift+F', () => {
    if (adminWindow && !adminWindow.isDestroyed()) {
      adminWindow.webContents.openDevTools({ mode: 'detach' });
    }
  });
}

// ---------------------------------------------------------------------------
// App Lifecycle
// ---------------------------------------------------------------------------
app.on('before-quit', () => {
  isKioskExitAllowed = true;
  (app as any).isQuitting = true;
  BrowserWindow.getAllWindows().forEach((win) => {
    if (!win.isDestroyed()) {
      win.destroy();
    }
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createAdminWindow();
  }
});

// Clean up global shortcuts when app exits
app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.whenReady().then(() => {
  // Set custom menu: keep only "File"
  const template = [
    {
      label: 'File',
      submenu: [
        { role: 'quit', label: 'Exit' }
      ]
    }
  ];
  const menu = Menu.buildFromTemplate(template as any);
  Menu.setApplicationMenu(menu);

  createAdminWindow();
  
  if (adminWindow) {
    adminWindow.webContents.once('did-finish-load', () => {
      // Admin is loaded — now create voter window
      createVoterWindow();
      
      // Give voter window 500ms to load then 
      // bring admin to front once
      setTimeout(() => {
        if (adminWindow && !adminWindow.isDestroyed()) {
          adminWindow.show();
          adminWindow.focus();
        }
      }, 500);
    });
  }
  
  registerShortcuts();
});
