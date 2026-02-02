console.log('Available Tickets page loaded');

document.addEventListener('DOMContentLoaded', async function() {
  const backBtn = document.getElementById('backBtn');
  const exitBtn = document.getElementById('exitBtn');
  const selectAllBtn = document.getElementById('selectAllBtn');
  const deselectAllBtn = document.getElementById('deselectAllBtn');
  const printSelectedBtn = document.getElementById('printSelectedBtn');
  const ticketsList = document.getElementById('ticketsList');
  const printStatus = document.getElementById('printStatus');
  const summaryTopText = document.getElementById('summaryTopText');
  const summaryCountText = document.getElementById('summaryCountText');

  let availableTickets = [];

  // Load search criteria from sessionStorage and re-fetch tickets via IPC
  let searchData = null;
  try {
    const raw = sessionStorage.getItem('ticketSearchResult');
    if (raw) searchData = JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse stored search data', e);
  }

  async function fetchTicketsForSearch(method, criteria) {
    try {
      if (method === 'phone') {
        const res = await window.electronAPI.getTicketsByPhone(criteria);
        if (res && res.success) return res;
      } else if (method === 'code') {
        const res = await window.electronAPI.getTicketByCode(criteria);
        if (res && res.success) return res;
      }
      return { success: false, tickets: [], customerName: null };
    } catch (err) {
      console.error('Fetch error:', err);
      return { success: false, tickets: [], customerName: null };
    }
  }

  if (!searchData || !searchData.method || !searchData.criteria) {
    window.location.href = '../pages/printTicket.html';
    return;
  }

  // Re-fetch tickets from Firestore via main process
  let fetched = await fetchTicketsForSearch(searchData.method, searchData.criteria);
  availableTickets = Array.isArray(fetched.tickets) ? fetched.tickets : [];

  // Summary text
  const rawCrit = searchData.criteria || '';

  function formatPhone(no) {
    const n = String(no).replace(/\D/g, '').slice(0,8);
    return n.length === 8 ? `${n.slice(0,3)} ${n.slice(3,5)} ${n.slice(5)}` : no;
  }

  function formatCode(code) {
    const c = String(code).replace(/\s/g,'');
    return c.length === 6 ? `${c.slice(0,3)} ${c.slice(3)}` : code;
  }

  function titleCase(str) {
    return String(str).toLowerCase().split(/\s+/).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
  }

  function formatPurchaseDate(value) {
    if (!value) return '';
    try {
      let d = null;
      if (value instanceof Date) {
        d = value;
      } else if (typeof value === 'string') {
        const parsed = new Date(value);
        if (!isNaN(parsed)) d = parsed;
      } else if (typeof value === 'number') {
        // milliseconds epoch or seconds; assume ms if large
        d = new Date(value > 1e12 ? value : value * 1000);
      } else if (typeof value === 'object') {
        // Firestore Timestamp support
        if ('seconds' in value) d = new Date(value.seconds * 1000);
        else if ('_seconds' in value) d = new Date(value._seconds * 1000);
      }
      if (!d) return '';
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}.${month}.${year}`;
    } catch {
      return '';
    }
  }

  function formatPurchaseDateTime(value) {
    if (!value) return '';
    try {
      let d = null;
      if (value instanceof Date) {
        d = value;
      } else if (typeof value === 'string') {
        const parsed = new Date(value);
        if (!isNaN(parsed)) d = parsed;
      } else if (typeof value === 'number') {
        d = new Date(value > 1e12 ? value : value * 1000);
      } else if (typeof value === 'object') {
        if ('seconds' in value) d = new Date(value.seconds * 1000);
        else if ('_seconds' in value) d = new Date(value._seconds * 1000);
      }
      if (!d) return '';
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      const hour = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${day}.${month}.${year} kl. ${hour}:${min}`;
    } catch {
      return '';
    }
  }

  const availableCount = availableTickets.filter(t => !t.isPrinted && !t.isExpired).length;
  const nameVal = fetched.customerName || (availableTickets[0]?.customerName || '');
  const phoneVal = searchData.method === 'phone' ? String(rawCrit) : (availableTickets[0]?.customerPhone || '');
  const phoneDigits = String(phoneVal).replace(/^\+?47\s*/, '').replace(/\D/g, '');

  const countLine = `Fant ${availableCount} tilgjengelige billetter`;
  const nameLine = nameVal ? `<strong>${titleCase(nameVal)}</strong>` : '';
  const phoneLine = phoneDigits ? `<strong>${phoneDigits}</strong>` : '';
  if (summaryTopText) summaryTopText.innerHTML = [nameLine, phoneLine].filter(Boolean).join('<br>');
  if (summaryCountText) summaryCountText.textContent = countLine;

  // Render tickets
  displayTickets(availableTickets);

  // Events
  backBtn.addEventListener('click', function() {
    window.location.href = '../pages/printTicket.html';
  });

  if (exitBtn) {
    exitBtn.addEventListener('click', function() {
      window.location.href = '../pages/homeKiosk.html';
    });
  }

  selectAllBtn.addEventListener('click', function() {
    document.querySelectorAll('.ticket-checkbox').forEach(cb => cb.checked = true);
    updatePrintButtonText();
  });

  deselectAllBtn.addEventListener('click', function() {
    document.querySelectorAll('.ticket-checkbox').forEach(cb => cb.checked = false);
    updatePrintButtonText();
  });

  document.addEventListener('change', function(e) {
    if (e.target.classList.contains('ticket-checkbox')) {
      updatePrintButtonText();
    }
  });

  printSelectedBtn.addEventListener('click', async function() {
    const selectedCheckboxes = document.querySelectorAll('.ticket-checkbox:checked');
    const selectedTickets = Array.from(selectedCheckboxes).map(cb => {
      const index = parseInt(cb.dataset.index);
      return availableTickets[index];
    });

    if (selectedTickets.length === 0) {
      printStatus.textContent = '⚠️ Velg minst én billett for å printe';
      printStatus.style.color = '#e74c3c';
      return;
    }

    printStatus.textContent = `Printer ${selectedTickets.length} billett${selectedTickets.length > 1 ? 'er' : ''}...`;
    printStatus.style.color = '#8e44ad';
    printSelectedBtn.disabled = true;

    const success = await printMultipleTickets(selectedTickets);

    if (success) {
      printStatus.textContent = `✅ ${selectedTickets.length} billett${selectedTickets.length > 1 ? 'er' : ''} printet!`;
      printStatus.style.color = '#27ae60';
      setTimeout(() => {
        // Clear session and go back
        sessionStorage.removeItem('ticketSearchResult');
        window.location.href = '../pages/printTicket.html';
      }, 1500);
    } else {
      printStatus.textContent = `⚠️ Printing feilet, prøv igjen`;
      printStatus.style.color = '#f39c12';
    }

    printSelectedBtn.disabled = false;
  });

  function displayTickets(tickets) {
    ticketsList.innerHTML = '';

    const unprintedTickets = tickets.filter(t => !t.isPrinted && !t.isExpired);

    unprintedTickets.forEach((ticket) => {
      const ticketDiv = document.createElement('div');
      ticketDiv.style.cssText = 'border:2px solid #27ae60;padding:12px;margin:8px 0;';

      const isDayPass = ticket.name && ticket.name.toLowerCase().includes('lek hele dagen');
      const base = Number(ticket.duration) || 0;
      let bonus = 0;
      if (!isDayPass) {
        if (ticket.bonusMinutes !== undefined) {
          bonus = Number(ticket.bonusMinutes);
        } else if (ticket.bonusTime !== undefined) {
          bonus = Number(ticket.bonusTime);
        }
        if (!Number.isFinite(bonus)) {
          const raw = ticket.bonusMinutes ?? ticket.bonusTime;
          const parsed = parseInt(raw, 10);
          bonus = Number.isFinite(parsed) ? parsed : 0;
        }
      }
      // Derive base minutes for display (duration may already include bonus on klippekort)
      let baseForDisplay = base;
      if (!isDayPass) {
        if (Number.isFinite(base) && Number.isFinite(bonus) && bonus > 0) {
          baseForDisplay = Math.max(base - bonus, 0);
        }
        const stamps = Number(ticket.stamps ?? ticket.stampCount);
        if (Number.isFinite(stamps) && stamps > 0) {
          baseForDisplay = stamps * 60;
        }
      }
      const durationText = isDayPass
        ? 'Åpningstid: 10:00-21:00'
        : renderDurationWithBonus(baseForDisplay, bonus);
      // End time preview (prefer activation end time; else now + effective)
      const effective = getEffectiveDuration(ticket);
      const endTimeFromAct = ticket.activatedAt && ticket.totalDuration ? endTimeFromActivation(ticket.activatedAt, ticket.totalDuration) : null;
      const endPreview = !isDayPass ? (endTimeFromAct || calculateEndTime(effective)) : null;
      // Manual code (defensive: some tickets like klippekort may not have backupCode)
      const manualCode = ticket.backupCode ? formatCode(ticket.backupCode) : '';
      const purchaseDate = formatPurchaseDateTime(ticket.datePurchased || ticket.purchaseDate || ticket.orderDate || ticket.createdAt || ticket.created || ticket.timestamp);

      ticketDiv.innerHTML = `
        <label style="display:flex;align-items:center;cursor:pointer;">
          <input type="checkbox" class="ticket-checkbox" data-index="${tickets.indexOf(ticket)}" checked style="width:20px;height:20px;margin-right:12px;cursor:pointer;">
          <div style="flex:1;">
            <strong style="font-size:1.1rem;color:#27ae60;">✓ ${formatTicketName(ticket.name)}</strong><br>
            <span style="color:#666;">${durationText}</span><br>
            ${endPreview ? `<span style="color:#666;">Slutter kl: ${endPreview}</span><br>` : ''}
            ${manualCode ? `<span style="color:#666;">Manuell kode: ${manualCode}</span><br>` : ''}
            <span style="color:#999;font-size:0.9rem;">Kjøpsdato: ${purchaseDate || '—'}</span>
          </div>
        </label>
      `;

      ticketsList.appendChild(ticketDiv);
    });

    // Do not render printed/expired tickets here

    printSelectedBtn.style.display = unprintedTickets.length > 0 ? 'block' : 'none';

    if (unprintedTickets.length === 0) {
      printStatus.textContent = '⚠️ Alle billetter er allerede printet eller utløpt';
      printStatus.style.color = '#e74c3c';
    }

    updatePrintButtonText();
  }

  function updatePrintButtonText() {
    const selectedCount = document.querySelectorAll('.ticket-checkbox:checked').length;
    printSelectedBtn.textContent = `Print ${selectedCount} Billett${selectedCount !== 1 ? 'er' : ''} (${selectedCount})`;
    printSelectedBtn.disabled = selectedCount === 0;
  }

  function formatTicketName(name) {
    if (name && name.toLowerCase().includes('lek hele dagen')) {
      return 'Dag Pass';
    }
    return name;
  }

  function calculateEndTime(durationMinutes) {
    const now = new Date();
    const endTime = new Date(now.getTime() + durationMinutes * 60000);
    const hour = String(endTime.getHours()).padStart(2, '0');
    const min = String(endTime.getMinutes()).padStart(2, '0');
    return `${hour}:${min}`;
  }

  function endTimeFromActivation(activatedAt, totalDurationSeconds) {
    try {
      let startMs = null;
      if (typeof activatedAt === 'number') {
        // Assume milliseconds epoch
        startMs = activatedAt;
      } else if (activatedAt && typeof activatedAt === 'object') {
        if ('seconds' in activatedAt) startMs = activatedAt.seconds * 1000;
        else if ('_seconds' in activatedAt) startMs = activatedAt._seconds * 1000;
      }
      if (!startMs || !Number.isFinite(totalDurationSeconds)) return null;
      const end = new Date(startMs + (totalDurationSeconds * 1000));
      const hour = String(end.getHours()).padStart(2, '0');
      const min = String(end.getMinutes()).padStart(2, '0');
      return `${hour}:${min}`;
    } catch {
      return null;
    }
  }

  // Compute effective duration = base + bonus (support bonusMinutes or bonusTime)
  function getEffectiveDuration(ticket) {
    const base = Number(ticket && ticket.duration) || 0;
    let bonus = 0;
    if (ticket) {
      if (ticket.bonusMinutes !== undefined) {
        bonus = Number(ticket.bonusMinutes);
      } else if (ticket.bonusTime !== undefined) {
        bonus = Number(ticket.bonusTime);
      }
      if (!Number.isFinite(bonus)) {
        const raw = ticket.bonusMinutes ?? ticket.bonusTime;
        const parsed = parseInt(raw, 10);
        bonus = Number.isFinite(parsed) ? parsed : 0;
      }
    }
    return base + (Number.isFinite(bonus) ? bonus : 0);
  }

  // Helpers to display base minutes as hours/minutes + bonus minutes
  function formatBaseMinutes(mins) {
    const m = Number(mins) || 0;
    const hours = Math.floor(m / 60);
    const remainder = m % 60;
    if (hours > 0) {
      const hourLabel = hours === 1 ? 'time' : 'timer';
      if (remainder > 0) {
        const minLabel = remainder === 1 ? 'minutt' : 'minutter';
        return `${hours} ${hourLabel} ${remainder} ${minLabel}`;
      }
      return `${hours} ${hourLabel}`;
    }
    const minLabel = m === 1 ? 'minutt' : 'minutter';
    return `${m} ${minLabel}`;
  }

  function renderDurationWithBonus(baseMinutes, bonusMinutes) {
    const baseText = formatBaseMinutes(baseMinutes);
    const b = Number(bonusMinutes) || 0;
    if (b > 0) {
      const bonusLabel = b === 1 ? 'minutt' : 'minutter';
      return `Varighet: ${baseText} + ${b} ${bonusLabel}`;
    }
    return `Varighet: ${baseText}`;
  }

  async function printMultipleTickets(tickets) {
    try {
      const ticketPages = tickets.map(ticket => {
        const isDayPass = ticket.name && ticket.name.toLowerCase().includes('lek hele dagen');
        const effective = getEffectiveDuration(ticket);
        const endTimeFromAct = ticket.activatedAt && ticket.totalDuration ? endTimeFromActivation(ticket.activatedAt, ticket.totalDuration) : null;
        const endTime = isDayPass ? 'DAG PASS' : (endTimeFromAct || calculateEndTime(effective));

        const now = new Date();
        const activationTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const activationDate = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}`;
        const activationFull = `Aktivert: ${activationDate} - kl. ${activationTime}`;

        let phoneNumber = ticket.customerPhone;
        if (phoneNumber) {
          phoneNumber = phoneNumber.replace(/^\+?47\s*/, '').trim();
        }

        const ticketTitle = formatTicketName(ticket.name || '');

        // Duration line under end time
        const base = Number(ticket.duration) || 0;
        let bonus = 0;
        if (!isDayPass) {
          if (ticket.bonusMinutes !== undefined) {
            bonus = Number(ticket.bonusMinutes);
          } else if (ticket.bonusTime !== undefined) {
            bonus = Number(ticket.bonusTime);
          }
          if (!Number.isFinite(bonus)) {
            const raw = ticket.bonusMinutes ?? ticket.bonusTime;
            const parsed = parseInt(raw, 10);
            bonus = Number.isFinite(parsed) ? parsed : 0;
          }
        }
        let baseForDisplay = base;
        if (!isDayPass) {
          if (Number.isFinite(base) && Number.isFinite(bonus) && bonus > 0) {
            baseForDisplay = Math.max(base - bonus, 0);
          }
          const stamps = Number(ticket.stamps ?? ticket.stampCount);
          if (Number.isFinite(stamps) && stamps > 0) {
            baseForDisplay = stamps * 60;
          }
        }
        const durationText = isDayPass ? '' : renderDurationWithBonus(baseForDisplay, bonus);

        return `
    <div class="label">
      <div class="header">
        <div class="customer-name">${ticket.customerName || ''}</div>
        <div class="ticket-name">${ticketTitle}</div>
      </div>
      <div class="center"><div class="end-time">${endTime}</div>${durationText ? `<div class="duration">${durationText}</div>` : ''}</div>
      <div class="footer">
        <div class="customer-phone">${phoneNumber || ''}</div>
        <div class="activation-time">${activationFull}</div>
      </div>
    </div>`;
      }).join('');

      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Print Labels</title>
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
      padding: 3mm;
      page-break-after: always;
    }
    .label:last-child { page-break-after: auto; }
    .header { width: 100%; display: flex; justify-content: space-between; align-items: flex-start; }
    .customer-name { font-size: 6.5pt; white-space: nowrap; max-width: 26mm; overflow: hidden; text-overflow: ellipsis; }
    .center { display:flex; align-items:center; justify-content:center; width: 100%; flex-direction: column; }
    .ticket-name { font-size: 18px; font-weight: 700; white-space: nowrap; max-width: 26mm; overflow: hidden; text-overflow: ellipsis; }
    .end-time { font-size: 53px; font-weight: 900; letter-spacing: 0px; line-height: 1; font-variant-numeric: tabular-nums; margin-top: -6px; }
    .duration { font-size: 9px; font-weight: 600; margin-top: 2px; }
    .footer { width: 100%; display: flex; justify-content: space-between; }
    .customer-phone { font-size: 6.5pt; white-space: nowrap; max-width: 30mm; overflow: hidden; text-overflow: ellipsis; }
    .activation-time { font-size: 6pt; white-space: nowrap; max-width: 30mm; overflow: hidden; text-overflow: ellipsis; }
    @media print { html, body { width: 62mm; height: 29mm; } }
  </style>
</head>
<body>
  ${ticketPages}
</body>
</html>
      `;

      const result = await window.electronAPI.printLabelHtml(htmlContent);
      if (result.success) {
        for (const ticket of tickets) {
          const effective = getEffectiveDuration(ticket);
          await window.electronAPI.markTicketPrinted({
            ticketDocRef: ticket.ticketDocRef,
            orderDocRef: ticket.orderDocRef,
            itemIndex: ticket.itemIndex,
            duration: effective
          });
        }
        return true;
      }
      return false;
    } catch (err) {
      console.error('Print error:', err);
      return false;
    }
  }
});