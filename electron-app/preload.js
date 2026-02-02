const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  printLabel: async (labelText) => {
    return await ipcRenderer.invoke('print-label', labelText);
  },
  printLabelHtml: async (htmlContent) => {
    return await ipcRenderer.invoke('print-label-html', htmlContent);
  },
  listPrinters: async () => {
    return await ipcRenderer.invoke('list-printers');
  },
  getTicketByCode: async (backupCode) => {
    return await ipcRenderer.invoke('get-ticket-by-code', backupCode);
  },
  getTicketsByPhone: async (phoneNumber) => {
    return await ipcRenderer.invoke('get-tickets-by-phone', phoneNumber);
  },
  markTicketPrinted: async (ticketData) => {
    return await ipcRenderer.invoke('mark-ticket-printed', ticketData);
  },
  toggleFullscreen: async () => {
    return await ipcRenderer.invoke('toggle-fullscreen');
  },
  validateAdminPin: async (pin) => {
    return await ipcRenderer.invoke('validate-admin-pin', pin);
  }
});
