import { app, BrowserWindow, globalShortcut, ipcMain, safeStorage, Menu } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------
process.env.DIST = path.join(__dirname, '../dist');
process.env.VITE_PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(process.env.DIST, '../public');

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];

/** Encrypted session token file path — stored in OS user data directory */
const TOKEN_FILE_PATH = path.join(app.getPath('userData'), 'session.enc');

// ---------------------------------------------------------------------------
// IPC: Token Storage Handlers
// These handlers ONLY handle encrypted token operations — nothing else.
// ---------------------------------------------------------------------------

/**
 * 'store-token' — Encrypts a string via safeStorage and writes to disk.
 */
ipcMain.handle('store-token', (_event, token: string): void => {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('safeStorage is not available on this system.');
  }
  const encrypted = safeStorage.encryptString(token);
  fs.writeFileSync(TOKEN_FILE_PATH, encrypted);
});

/**
 * 'get-token' — Reads the encrypted file and decrypts via safeStorage.
 * Returns null if no token file exists.
 */
ipcMain.handle('get-token', (): string | null => {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('safeStorage is not available on this system.');
  }
  if (!fs.existsSync(TOKEN_FILE_PATH)) return null;
  const encrypted = fs.readFileSync(TOKEN_FILE_PATH);
  return safeStorage.decryptString(encrypted);
});

/**
 * 'clear-token' — Deletes the encrypted token file.
 * Silently ignores ENOENT (file not found).
 */
ipcMain.handle('clear-token', (): void => {
  try {
    fs.rmSync(TOKEN_FILE_PATH, { force: true });
  } catch (err: unknown) {
    // Ignore missing file — token is already gone
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
  }
});

/**
 * 'open-admin-window' — Creates or focuses the admin window on demand.
 */
ipcMain.handle('open-admin-window', (): void => {
  createAdminWindow();
});

// ---------------------------------------------------------------------------
// Window References
// ---------------------------------------------------------------------------
let adminWindow: BrowserWindow | null = null;
let voterWindow: BrowserWindow | null = null;

// ---------------------------------------------------------------------------
// Helper: Build URL for a given hash route
// ---------------------------------------------------------------------------
function getURL(hashRoute: string): string {
  if (VITE_DEV_SERVER_URL) {
    return `${VITE_DEV_SERVER_URL}#${hashRoute}`;
  }
  // In production, load the bundled index.html with the hash fragment
  return `file://${path.join(process.env.DIST!, 'index.html')}#${hashRoute}`;
}

// ---------------------------------------------------------------------------
// Admin Window — normal resizable window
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
    resizable: true,
    frame: true,
    icon: path.join(process.env.VITE_PUBLIC!, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  adminWindow.loadURL(getURL('/admin/login'));

  adminWindow.on('closed', () => {
    adminWindow = null;
  });
}

// ---------------------------------------------------------------------------
// Voter Window — fullscreen kiosk (kiosk only in production)
// ---------------------------------------------------------------------------
function createVoterWindow(): void {
  if (voterWindow && !voterWindow.isDestroyed()) {
    voterWindow.focus();
    return;
  }

  const isProduction = app.isPackaged;

  voterWindow = new BrowserWindow({
    fullscreen: true,
    kiosk: isProduction,          // Only lock kiosk in production builds
    frame: false,
    alwaysOnTop: isProduction,    // Only pin on top in production builds
    icon: path.join(process.env.VITE_PUBLIC!, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  voterWindow.loadURL(getURL('/voter'));

  // Prevent the voter window from being closed by the user
  voterWindow.on('close', (e) => {
    // Only block close if it's not being destroyed programmatically
    if (voterWindow && !voterWindow.isDestroyed()) {
      e.preventDefault();
    }
  });
}

// ---------------------------------------------------------------------------
// Global Keyboard Shortcuts
// ---------------------------------------------------------------------------
function registerShortcuts(): void {
  // Ctrl+Shift+Q — Exit kiosk mode (destroy voter window only, admin stays)
  globalShortcut.register('CommandOrControl+Shift+Q', () => {
    if (voterWindow && !voterWindow.isDestroyed()) {
      // Remove the close-prevention listener before destroying
      voterWindow.removeAllListeners('close');
      voterWindow.destroy();
      voterWindow = null;
    }
  });

  // Ctrl+Shift+A — Open or focus the admin window
  globalShortcut.register('CommandOrControl+Shift+A', () => {
    createAdminWindow();
  });
}

// ---------------------------------------------------------------------------
// App Lifecycle
// ---------------------------------------------------------------------------
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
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

  createVoterWindow();
  registerShortcuts();
});
