/// <reference types="vite/client" />

// ---------------------------------------------------------------------------
// Global type declaration for the IPC bridge exposed by preload.ts
// This gives TypeScript full type-safety for window.electronAPI calls
// in all renderer components and hooks.
// ---------------------------------------------------------------------------
interface ElectronAPI {
  /**
   * Encrypt and persist the admin session token via OS safeStorage.
   * @param token - The session string to encrypt and store.
   */
  storeToken: (token: string) => Promise<void>;

  /**
   * Retrieve and decrypt the admin session token from OS safeStorage.
   * Returns null if no token file exists.
   */
  getToken: () => Promise<string | null>;

  /**
   * Delete the encrypted token file, effectively logging out the admin.
   */
  clearToken: () => Promise<void>;

  /**
   * Opens or focuses the Admin Window on demand.
   */
  openAdminWindow: () => void;

  /**
   * Restores the voter kiosk window's alwaysOnTop mode.
   */
  restoreVoterKiosk: () => void;

  /**
   * Listens for the command to open the house visibility settings panel.
   */
  onOpenHouseSettings: (callback: () => void) => void;
}

interface Window {
  electronAPI: ElectronAPI;
  electron: {
    ipcRenderer: {
      send(channel: string, ...args: any[]): void;
      on(channel: string, func: (...args: any[]) => void): void;
    };
  };
}
