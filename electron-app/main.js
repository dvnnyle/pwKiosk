require('dotenv').config();
const { app, BrowserWindow, ipcMain, globalShortcut } = require('electron');
const path = require('path');
const ThermalPrinter = require('node-thermal-printer').printer;
const PrinterTypes = require('node-thermal-printer').types;
const axios = require('axios');

// Backend API URL (with fallback to production)
const API_URL = process.env.BACKEND_API_URL || 'https://masterpws.onrender.com';
console.log('✅ Backend URL configured:', API_URL);

let win;

// Generate ticket code from ticket ID (same as React app)
function generateTicketCode(ticketId) {
  if (!ticketId) return '000000';
  const str = String(ticketId);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  const code = Math.abs(hash) % 1000000;
  return String(code).padStart(6, '0');
}

function createWindow() {
  win = new BrowserWindow({
    width: 800,
    height: 600,
    frame: true,                // show native title bar/frame
    autoHideMenuBar: false,     // keep menu bar visible
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,   // secure: do not allow require() in renderer
      contextIsolation: true    // must be true for contextBridge
    }
  });
  // Ensure menu bar is visible on Windows
  win.setMenuBarVisibility(true);
  win.loadFile('src/pages/homeKiosk.html');
}

app.whenReady().then(() => {
  createWindow();
  // Register F11 to toggle fullscreen for testing
  globalShortcut.register('F11', () => {
    if (!win) return;
    const isFs = win.isFullScreen();
    win.setFullScreen(!isFs);
    // Show menu bar when not fullscreen, hide when fullscreen
    win.setMenuBarVisibility(!(!isFs));
  });
  // Show available printers in the main process console
  win.webContents.on('did-finish-load', async () => {
    try {
      const printers = await win.webContents.getPrintersAsync();
      console.log('Available printers:', printers);
    } catch (err) {
      console.error('Error listing printers:', err);
    }
  });
});

// IPC handler for silent print of HTML
ipcMain.handle('print-label-html', async (event, htmlContent) => {
  let printWin = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  printWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(htmlContent));
  return new Promise((resolve) => {
    printWin.webContents.on('did-finish-load', () => {
      // Add longer delay to ensure content is fully rendered
      setTimeout(() => {
        printWin.webContents.print({ 
          silent: false, // Show print dialog to verify content
          printBackground: true,
          margins: {
            marginType: 'none'
          }
        }, (success, errorType) => {
          printWin.close();
          resolve({ success, errorType });
        });
      }, 1500);
    });
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
// Validate admin PIN via IPC
ipcMain.handle('validate-admin-pin', async (event, pin) => {
  try {
    const correctPin = process.env.ADMIN_PIN || '1234';
    const ok = String(pin).trim() === String(correctPin).trim();
    return { success: ok };
  } catch (err) {
    return { success: false };
  }
});
// Toggle fullscreen via IPC (for renderer-triggered testing)
ipcMain.handle('toggle-fullscreen', async () => {
  if (!win) return { success: false };
  const isFs = win.isFullScreen();
  win.setFullScreen(!isFs);
  win.setMenuBarVisibility(!(!isFs));
  return { success: true, fullScreen: !isFs };
});

// IPC handler to fetch ticket by backup code (calls backend API)
ipcMain.handle('get-ticket-by-code', async (event, backupCode) => {
  try {
    console.log('🔍 Searching for ticket with backup code:', backupCode);
    console.log('🌐 Connecting to backend:', API_URL);

    // Call backend API
    const response = await axios.post(`${API_URL}/api/tickets/search`, {
      backupCode
    });
    
    console.log('✅ Connected to backend successfully');

    if (response.data.success) {
      console.log('✅ Found', response.data.tickets.length, 'ticket(s)');
      return {
        success: true,
        tickets: response.data.tickets,
        orderReference: response.data.tickets[0]?.orderReference
      };
    } else {
      console.log('⚠️ No tickets found:', response.data.error);
      return { success: false, error: response.data.error };
    }
  } catch (error) {
    console.error('Error fetching ticket:', error);
    return { success: false, error: error.message };
  }
});

// IPC handler to fetch tickets by phone number
ipcMain.handle('get-tickets-by-phone', async (event, phoneNumber) => {
  try {
    console.log('🔍 Searching for tickets with phone number:', phoneNumber);
    console.log('🌐 Connecting to backend:', API_URL);

    // Call backend API
    const response = await axios.post(`${API_URL}/api/tickets/search-by-phone`, {
      phoneNumber
    });
    
    console.log('✅ Connected to backend successfully');

    if (response.data.success) {
      return {
        success: true,
        tickets: response.data.tickets,
        customerName: response.data.customerName
      };
    } else {
      return { 
        success: false, 
        error: response.data.error,
        notFound: response.data.notFound 
      };
    }
  } catch (error) {
    console.error('Error fetching tickets by phone:', error);
    return { success: false, error: error.message };
  }
});

// IPC handler to mark ticket as printed (calls backend API)
ipcMain.handle('mark-ticket-printed', async (event, ticketData) => {
  try {
    console.log('📝 Marking ticket as printed...');
    console.log('🌐 Connecting to backend:', API_URL);
    
    // Call backend API
    const response = await axios.post(`${API_URL}/api/tickets/mark-printed`, {
      ticketDocRef: ticketData.ticketDocRef
    });

    if (response.data.success) {
      console.log('✅ Ticket marked as printed successfully');
      return { success: true };
    } else {
      console.log('⚠️ Failed to mark ticket:', response.data.error);
      return { success: false, error: response.data.error };
    }
  } catch (error) {
    console.error('❌ Error marking ticket as printed:', error);
    return { success: false, error: error.message };
  }
});

// IPC handler for printLabel
ipcMain.handle('print-label', async (event, labelText) => {
  try {
    console.log('🖨️ Initializing thermal printer...');
    const printer = new ThermalPrinter({
      type: PrinterTypes.BROTHER,
      interface: 'printer:',
      options: {}
    });
    printer.alignCenter();
    printer.println(labelText);
    console.log('🔌 Checking printer connection...');
    const isConnected = await printer.isPrinterConnected();
    if (!isConnected) {
      console.log('❌ Printer not connected');
      throw new Error('Printer not connected');
    }
    console.log('✅ Printer connected, executing print job...');
    const success = await printer.execute();
    console.log('✅ Print job completed successfully');
    return { success };
  } catch (err) {
    console.error('❌ Print error:', err);
    return { success: false, error: err.message };
  }
});

// IPC handler to list printers using Electron API
ipcMain.handle('list-printers', async () => {
  try {
    console.log('🖨️ Fetching available printers...');
    if (win && win.webContents) {
      const printers = await win.webContents.getPrintersAsync();
      console.log(`✅ Found ${printers.length} printer(s):`, printers.map(p => p.name).join(', '));
      return printers;
    }
    console.log('⚠️ Window not available for printer list');
    return [];
  } catch (err) {
    console.error('❌ Error listing printers:', err);
    return [];
  }
});

