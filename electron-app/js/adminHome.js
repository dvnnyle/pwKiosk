document.addEventListener('DOMContentLoaded', () => {
  const toggleFullscreenBtn = document.getElementById('toggleFullscreenBtn');
  const reloadBtn = document.getElementById('reloadBtn');
  const listPrintersBtn = document.getElementById('listPrintersBtn');
  const printersList = document.getElementById('printersList');
  let printersOpen = false;
  const goHomeBtn = document.getElementById('goHomeBtn');
  const goPrintBtn = document.getElementById('goPrintBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const goCustomPrintBtn = document.getElementById('goCustomPrintBtn');

  if (toggleFullscreenBtn) {
    toggleFullscreenBtn.addEventListener('click', async () => {
      await window.electronAPI.toggleFullscreen();
    });
  }

  if (reloadBtn) {
    reloadBtn.addEventListener('click', () => {
      window.location.reload();
    });
  }

  if (listPrintersBtn) {
    listPrintersBtn.addEventListener('click', async () => {
      if (printersOpen) {
        printersList.innerHTML = '';
        printersList.style.display = 'none';
        printersOpen = false;
        return;
      }

      printersList.innerHTML = '';
      const printers = await window.electronAPI.listPrinters();
      if (Array.isArray(printers) && printers.length) {
        printers.forEach(p => {
          const li = document.createElement('li');
          li.textContent = `${p.name}${p.isDefault ? ' (default)' : ''}`;
          printersList.appendChild(li);
        });
      } else {
        const li = document.createElement('li');
        li.textContent = 'Ingen skrivere funnet';
        printersList.appendChild(li);
      }
      printersList.style.display = '';
      printersOpen = true;
    });
  }

  if (goHomeBtn) {
    goHomeBtn.addEventListener('click', () => {
      window.location.href = '../homeKiosk.html';
    });
  }

  if (goPrintBtn) {
    goPrintBtn.addEventListener('click', () => {
      window.location.href = '../printTicket.html';
    });
  }

  if (goCustomPrintBtn) {
    goCustomPrintBtn.addEventListener('click', () => {
      window.location.href = './customPrint.html';
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      // Clear any temporary state (if added later), then go to PIN gate
      window.location.href = '../adminOnly.html';
    });
  }
});
