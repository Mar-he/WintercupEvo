const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Expose platform info
  platform: process.platform,
  isElectron: true,

  // App version
  getVersion: () => process.env.npm_package_version || '1.0.0',
});
