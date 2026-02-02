document.addEventListener('DOMContentLoaded', function() {
  const btn = document.getElementById('showPrintersBtn');
  const output = document.getElementById('printersOutput');
  if (!btn) return;
  btn.addEventListener('click', async function() {
    output.textContent = 'Loading...';
    if (window.electronAPI && window.electronAPI.listPrinters) {
      try {
        const printers = await window.electronAPI.listPrinters();
        output.textContent = printers.map(p => `${p.name} (Default: ${p.isDefault})`).join('\n');
      } catch (err) {
        output.textContent = 'Error: ' + err.message;
      }
    } else {
      output.textContent = 'Printer listing not supported.';
    }
  });
});
