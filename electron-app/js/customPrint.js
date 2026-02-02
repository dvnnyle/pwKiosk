document.addEventListener('DOMContentLoaded', () => {
  const customerNameInput = document.getElementById('customerNameInput');
  const phoneInput = document.getElementById('phoneInput');
  const ticketNameInput = document.getElementById('ticketNameInput');
  const durationHoursSelect = document.getElementById('durationHours');
  const durationMinutesSelect = document.getElementById('durationMinutes');
  const printCustomBtn = document.getElementById('printCustomBtn');
  const backAdminBtn = document.getElementById('backAdminBtn');
  const statusEl = document.getElementById('customPrintStatus');
  const copiesCountSelect = document.getElementById('copiesCount');

  function pad2(n) { return String(n).padStart(2, '0'); }

  function calculateEndTime(durationMinutes) {
    const now = new Date();
    const endTime = new Date(now.getTime() + durationMinutes * 60000);
    return `${pad2(endTime.getHours())}:${pad2(endTime.getMinutes())}`;
  }

  // Simplified: no live preview box; printing uses current form values

  backAdminBtn.addEventListener('click', () => {
    window.location.href = '../adminCon/adminHome.html';
  });

  printCustomBtn.addEventListener('click', async () => {
    statusEl.textContent = '';
    const name = (customerNameInput.value || '').trim();
    const rawPhone = (phoneInput.value || '').replace(/\D/g, '').slice(0,8);
    const ticketName = (ticketNameInput.value || '').trim();
    const hoursVal = parseInt(durationHoursSelect.value, 10);
    const minsVal = parseInt(durationMinutesSelect.value, 10);
    const duration = Math.max(0, (isNaN(hoursVal) ? 0 : hoursVal) * 60 + (isNaN(minsVal) ? 0 : minsVal));
    const isDayPass = duration === 0 || /lek hele dagen/i.test(ticketName);

    if (!name) {
      statusEl.textContent = '⚠️ Vennligst skriv inn kundenavn';
      statusEl.style.color = '#e74c3c';
      return;
    }

    const now = new Date();
    const activationTime = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    const activationDate = `${pad2(now.getDate())}.${pad2(now.getMonth() + 1)}`;
    const activationFull = `Aktivert: ${activationDate} - kl. ${activationTime}`;
    const endTime = isDayPass ? 'Dag Pass' : `${pad2(hoursVal)}:${pad2(minsVal)}`;

    const phoneNumber = rawPhone || '';

    const labelHtml = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <title>Print Label</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      @page { size: 62mm 29mm; margin: 0; }
      html, body { 
        margin: 0; 
        padding: 0; 
        width: 62mm;
        height: 29mm;
        overflow: hidden;
      }
      .label {
        width: 62mm;
        height: 29mm;
        display: grid;
        grid-template-rows: auto 1fr auto;
        align-items: center;
        justify-items: center;
        font-family: 'Poppins', 'Segoe UI', Arial, sans-serif;
        text-align: center;
        box-sizing: border-box;
        line-height: 1.1;
        padding: 3mm; /* extra safe inset for printer margins */
      }
      .header { width: 100%; display: flex; justify-content: space-between; align-items: flex-start; }
      .customer-name { font-size: 6.5pt; white-space: nowrap; max-width: 26mm; overflow: hidden; text-overflow: ellipsis; }
      .center { display:flex; align-items:center; justify-content:center; width: 100%; }
      .ticket-name { font-size: 18px; font-weight: 700; white-space: nowrap; max-width: 26mm; overflow: hidden; text-overflow: ellipsis; }
      .end-time { font-size: 53px; font-weight: 900; letter-spacing: 0px; line-height: 1; font-variant-numeric: tabular-nums; }
      .footer { width: 100%; display: flex; justify-content: space-between; }
      .customer-phone { font-size: 6.5pt; white-space: nowrap; max-width: 30mm; overflow: hidden; text-overflow: ellipsis; }
      .activation-time { font-size: 6pt; white-space: nowrap; max-width: 30mm; overflow: hidden; text-overflow: ellipsis; }
      /* Center adjustment: move time up a bit */
      .end-time { margin-top: -6px; }
      @media print { html, body { width: 62mm; height: 29mm; } }
    </style>
    </head>
    <body>
      <div class="label">
        <div class="header">
          <div class="customer-name">${name}</div>
          ${ticketName ? `<div class="ticket-name">${ticketName}</div>` : '<div class="ticket-name"></div>'}
        </div>
        <div class="center">
          <div class="end-time">${endTime}</div>
        </div>
        <div class="footer">
          <div class="customer-phone">${phoneNumber || ''}</div>
          <div class="activation-time">${activationFull}</div>
        </div>
      </div>
    </body>
    </html>
      `;

    const copiesVal = parseInt(copiesCountSelect && copiesCountSelect.value, 10);
    const copies = isNaN(copiesVal) ? 1 : Math.min(Math.max(copiesVal, 1), 10);

    let successCount = 0;
    for (let i = 1; i <= copies; i++) {
      try {
        const result = await window.electronAPI.printLabelHtml(labelHtml);
        if (result && result.success) {
          successCount++;
        }
        statusEl.textContent = `Printer ${i}/${copies}...`; 
        statusEl.style.color = '#a1a9b8';
      } catch (err) {
        console.error('Custom print error:', err);
      }
    }

    if (successCount === copies) {
      statusEl.textContent = `✅ Custom billett(er) printet (${successCount}/${copies})`;
      statusEl.style.color = '#27ae60';
    } else if (successCount > 0) {
      statusEl.textContent = `⚠️ Noen utskrifter feilet (${successCount}/${copies})`;
      statusEl.style.color = '#e67e22';
    } else {
      statusEl.textContent = '⚠️ Print feilet';
      statusEl.style.color = '#e74c3c';
    }
  });
});
