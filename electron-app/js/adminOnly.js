document.addEventListener('DOMContentLoaded', () => {
  const pinInput = document.getElementById('pinInput');
  const unlockBtn = document.getElementById('unlockBtn');
  const pinStatus = document.getElementById('pinStatus');
  const adminPanel = document.getElementById('adminPanel');
  const pinGate = document.getElementById('pinGate');

  const toggleFullscreenBtn = document.getElementById('toggleFullscreenBtn');
  const reloadBtn = document.getElementById('reloadBtn');
  const listPrintersBtn = document.getElementById('listPrintersBtn');
  const printersList = document.getElementById('printersList');
  const goHomeBtn = document.getElementById('goHomeBtn');
  const goPrintBtn = document.getElementById('goPrintBtn');
  const adminDialPad = document.getElementById('adminDialPad');

  async function tryUnlock() {
    const pin = pinInput.value;
    pinStatus.textContent = '';
    const res = await window.electronAPI.validateAdminPin(pin);
    if (res && res.success) {
      window.location.href = 'adminCon/adminHome.html';
    } else {
      pinStatus.textContent = 'Feil PIN. Prøv igjen.';
    }
  }

  if (unlockBtn) {
    unlockBtn.addEventListener('click', tryUnlock);
  }
  pinInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') tryUnlock();
  });

  toggleFullscreenBtn.addEventListener('click', async () => {
    await window.electronAPI.toggleFullscreen();
  });

  reloadBtn.addEventListener('click', () => {
    window.location.reload();
  });

  listPrintersBtn.addEventListener('click', async () => {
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
  });

  goHomeBtn.addEventListener('click', () => {
    window.location.href = '../pages/homeKiosk.html';
  });

  goPrintBtn.addEventListener('click', () => {
    window.location.href = '../pages/printTicket.html';
  });

  if (adminDialPad) {
    adminDialPad.addEventListener('click', (e) => {
      const btn = e.target.closest('.key-btn');
      if (!btn) return;
      const type = btn.dataset.type;
      if (type === 'digit') {
        const digit = btn.dataset.value || '';
        pinInput.value = (pinInput.value || '') + digit;
      } else if (type === 'backspace') {
        pinInput.value = (pinInput.value || '').slice(0, -1);
      } else if (type === 'enter') {
        tryUnlock();
      }
      pinInput.focus();
    });
  }

  
});
