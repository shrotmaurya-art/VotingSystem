import { contextBridge, ipcRenderer } from 'electron';

// ---------------------------------------------------------------------------
// IPC Bridge — only whitelisted channels are exposed to the renderer.
// The renderer process cannot access Node.js or Electron APIs directly.
// ---------------------------------------------------------------------------
contextBridge.exposeInMainWorld('electronAPI', {
  /**
   * Encrypt and persist the admin session token via OS safeStorage.
   * @param token - The session string to encrypt and store.
   */
  storeToken: (token: string): Promise<void> =>
    ipcRenderer.invoke('store-token', token),

  /**
   * Retrieve and decrypt the admin session token from OS safeStorage.
   * Returns null if no token file exists.
   */
  getToken: (): Promise<string | null> =>
    ipcRenderer.invoke('get-token'),

  /**
   * Delete the encrypted token file, effectively logging out the admin.
   */
  clearToken: (): Promise<void> =>
    ipcRenderer.invoke('clear-token'),

  /**
   * Opens or focuses the Admin Window on demand.
   */
  openAdminWindow: () =>
    ipcRenderer.send('open-admin-window'),

  /**
   * Restores the voter kiosk window's alwaysOnTop mode.
   */
  restoreVoterKiosk: () =>
    ipcRenderer.send('restore-voter-kiosk'),

  /**
   * Listens for the command to open the house visibility settings panel.
   */
  onOpenHouseSettings: (callback: () => void) =>
    ipcRenderer.on('open-house-settings', () => callback()),
});

// Also expose standard electron.ipcRenderer for specific channels
contextBridge.exposeInMainWorld('electron', {
  ipcRenderer: {
    send: (channel: string, ...args: any[]) => {
      if (['election-ended'].includes(channel)) {
        ipcRenderer.send(channel, ...args);
      }
    },
    on: (channel: string, func: (...args: any[]) => void) => {
      if (['election-ended'].includes(channel)) {
        ipcRenderer.on(channel, (_event, ...args) => func(...args));
      }
    }
  }
});
