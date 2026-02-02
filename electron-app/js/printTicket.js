console.log('Print Ticket page loaded');

document.addEventListener('DOMContentLoaded', function() {
  const backBtn = document.getElementById('backBtn');
  const exitBtn = document.getElementById('exitBtn');
  const printSelectedBtn = document.getElementById('printSelectedBtn');
  const selectAllBtn = document.getElementById('selectAllBtn');
  const deselectAllBtn = document.getElementById('deselectAllBtn');
  const backupCodeInput = document.getElementById('backupCode');
  const phoneNumberInput = document.getElementById('phoneNumber');
  const printStatus = document.getElementById('printStatus');
  const ticketsContainer = document.getElementById('ticketsContainer');
  const ticketsList = document.getElementById('ticketsList');
  const loaderOverlay = document.getElementById('loaderOverlay');
  const loaderText = document.getElementById('loaderText');
  const phoneDialPad = document.getElementById('phoneDialPad');
  const manualDialPad = document.getElementById('manualDialPad');
  const togglePhone = document.getElementById('togglePhone');
  const toggleManual = document.getElementById('toggleManual');
  const phoneSection = document.getElementById('phoneSection');
  const manualSection = document.getElementById('manualSection');
  
  let availableTickets = [];

  // Format helpers: base minutes as hours/minutes and bonus as minutes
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

  function showLoader(text) {
    if (loaderText) loaderText.textContent = text || 'Laster billetter...';
    if (loaderOverlay) loaderOverlay.style.display = 'flex';
  }

  function hideLoader() {
    if (loaderOverlay) loaderOverlay.style.display = 'none';
  }

  // Mode toggle between phone and manual
  function setMode(mode) {
    const isPhone = mode === 'phone';
    if (phoneSection) phoneSection.style.display = isPhone ? 'block' : 'none';
    if (manualSection) manualSection.style.display = isPhone ? 'none' : 'block';
    if (phoneDialPad) phoneDialPad.style.display = isPhone ? 'block' : 'none';
    if (manualDialPad) manualDialPad.style.display = isPhone ? 'none' : 'block';

    if (togglePhone) {
      togglePhone.style.background = isPhone ? '#6a5f9e' : '#ffffff';
      togglePhone.style.color = isPhone ? '#fff' : '#6a5f9e';
      togglePhone.style.borderColor = '#6a5f9e';
    }
    if (toggleManual) {
      toggleManual.style.background = !isPhone ? '#6a5f9e' : '#ffffff';
      toggleManual.style.color = !isPhone ? '#fff' : '#6a5f9e';
      toggleManual.style.borderColor = '#6a5f9e';
    }
  }

  // Initialize mode and wire toggles
  setMode('phone');
  if (togglePhone) togglePhone.addEventListener('click', () => setMode('phone'));
  if (toggleManual) toggleManual.addEventListener('click', () => setMode('manual'));

  // Navigation buttons
  if (backBtn) {
    backBtn.addEventListener('click', function() {
      if (document.referrer) {
        window.location.href = document.referrer;
      } else {
        window.location.href = '../pages/homeKiosk.html';
      }
    });
  }
  if (exitBtn) {
    exitBtn.addEventListener('click', function() {
      window.location.href = '../pages/homeKiosk.html';
    });
  }

  // Format backup code as user types (add space after 3 digits)
  backupCodeInput.addEventListener('input', function(e) {
    let value = e.target.value.replace(/\s/g, '');
    if (value.length > 3) {
      value = value.slice(0, 3) + ' ' + value.slice(3, 6);
    }
    e.target.value = value;
  });

  // Format phone number as user types (numbers only)
  phoneNumberInput.addEventListener('input', function(e) {
    let value = e.target.value.replace(/\D/g, '');
    e.target.value = value.slice(0, 8);
  });

  // Dial pad input handling
  if (phoneDialPad) {
    phoneDialPad.addEventListener('click', function(e) {
      const btn = e.target.closest('.key-btn');
      if (!btn) return;
      const type = btn.dataset.type;
      if (type === 'digit') {
        const digit = btn.dataset.value || '';
        const current = (phoneNumberInput.value || '').replace(/\D/g, '');
        if (current.length < 8) {
          phoneNumberInput.value = (current + digit).slice(0, 8);
        }
      } else if (type === 'backspace') {
        const current = (phoneNumberInput.value || '').replace(/\D/g, '');
        phoneNumberInput.value = current.slice(0, -1);
      } else if (type === 'enter') {
        searchByPhone();
      }
    });
  }

  // Manual code dial pad handling
  if (manualDialPad) {
    manualDialPad.addEventListener('click', function(e) {
      const btn = e.target.closest('.key-btn');
      if (!btn) return;
      const type = btn.dataset.type;
      if (type === 'digit') {
        const digit = btn.dataset.value || '';
        const currentDigits = (backupCodeInput.value || '').replace(/\s/g, '');
        if (currentDigits.length < 6) {
          const next = (currentDigits + digit).slice(0, 6);
          backupCodeInput.value = next.length > 3 ? `${next.slice(0,3)} ${next.slice(3)}` : next;
        }
      } else if (type === 'backspace') {
        const currentDigits = (backupCodeInput.value || '').replace(/\s/g, '');
        const next = currentDigits.slice(0, -1);
        backupCodeInput.value = next.length > 3 ? `${next.slice(0,3)} ${next.slice(3)}` : next;
      } else if (type === 'enter') {
        searchByCode();
      }
    });
  }

  // Fetch tickets from Firebase by backup code
  async function getTicketsByCode(code) {
    try {
      const result = await window.electronAPI.getTicketByCode(code);
      return result;
    } catch (error) {
      console.error('Error fetching tickets:', error);
      return { success: false, error: error.message };
    }
  }

  function formatDate(dateString) {
    const d = new Date(dateString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    const hour = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} kl.${hour}:${min}`;
  }

  function formatTicketName(name) {
    // Check if it's a day pass ticket
    if (name && name.toLowerCase().includes('lek hele dagen')) {
      return 'Day Pass';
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

  // Effective duration = base + bonus (supports bonusMinutes or bonusTime)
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

  // Search by phone number
  async function searchByPhone() {
    const phone = phoneNumberInput.value.trim();
    
    if (phone.length !== 8) {
      printStatus.textContent = '⚠️ Vennligst skriv inn 8 siffer';
      printStatus.style.color = '#e74c3c';
      return;
    }

    printStatus.textContent = '';
    ticketsContainer.style.display = 'none';
    showLoader('Søker etter billetter...');
    
    const result = await window.electronAPI.getTicketsByPhone(phone);
    
    if (!result.success) {
      hideLoader();
      if (result.notFound) {
        printStatus.textContent = '⚠️ Ingen billetter funnet for dette telefonnummeret';
      } else {
        printStatus.textContent = '⚠️ Feil ved søk: ' + result.error;
      }
      printStatus.style.color = '#e74c3c';
      return;
    }

    // Store result and redirect to tickets page
    try {
      // Store only criteria; availableTickets page will re-fetch from Firestore
      sessionStorage.setItem('ticketSearchResult', JSON.stringify({
        method: 'phone',
        criteria: phone
      }));
    } catch (e) {
      console.error('Failed to store search criteria', e);
    }
    hideLoader();
    window.location.href = '../pages/availableTickets.html';
  }

  // Search by manual backup code
  async function searchByCode() {
    const code = backupCodeInput.value.replace(/\s/g, '');
    
    if (code.length !== 6) {
      printStatus.textContent = '⚠️ Vennligst oppgi en gyldig 6-sifret kode';
      printStatus.style.color = '#e74c3c';
      return;
    }

    printStatus.textContent = '';
    ticketsContainer.style.display = 'none';
    showLoader('Søker etter billetter...');
    
    const result = await getTicketsByCode(code);
    
    if (!result.success) {
      hideLoader();
      if (result.allPrinted) {
        printStatus.textContent = '⚠️ Alle billetter fra denne ordren er allerede printet eller utløpt';
      } else {
        printStatus.textContent = '⚠️ Ingen billetter funnet med denne koden. Klippekort: søk med telefonnummer.';
      }
      printStatus.style.color = '#e74c3c';
      return;
    }

    // Store result and redirect to tickets page
    try {
      // Store only criteria; availableTickets page will re-fetch from Firestore
      sessionStorage.setItem('ticketSearchResult', JSON.stringify({
        method: 'code',
        criteria: code
      }));
    } catch (e) {
      console.error('Failed to store search criteria', e);
    }
    hideLoader();
    window.location.href = '../pages/availableTickets.html';
  }

  // Manual search via keypad OK only (button removed)

  function displayTickets(tickets) {
    ticketsList.innerHTML = '';
    
    // Separate printed and unprinted tickets
    const unprintedTickets = tickets.filter(t => !t.isPrinted && !t.isExpired);
    const printedTickets = tickets.filter(t => t.isPrinted || t.isExpired);
    
    // Show unprinted tickets first
    unprintedTickets.forEach((ticket, index) => {
      const ticketDiv = document.createElement('div');
      ticketDiv.style.cssText = 'border:2px solid #27ae60;padding:12px;margin:8px 0;border-radius:8px;background:#f0fff4;';
      
      // Check if this is a day pass
      const isDayPass = ticket.name && ticket.name.toLowerCase().includes('lek hele dagen');
      const effective = getEffectiveDuration(ticket);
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
      const durationText = isDayPass ? 'Åpningstid: 10:00-21:00' : renderDurationWithBonus(base, bonus);
      const endTimeFromAct = (function(){
        try {
          let startMs = null;
          const act = ticket.activatedAt;
          if (typeof act === 'number') {
            startMs = act;
          } else if (act && typeof act === 'object') {
            if ('seconds' in act) startMs = act.seconds * 1000;
            else if ('_seconds' in act) startMs = act._seconds * 1000;
          }
          if (!startMs || !Number.isFinite(ticket.totalDuration)) return null;
          const end = new Date(startMs + (ticket.totalDuration * 1000));
          const hour = String(end.getHours()).padStart(2, '0');
          const min = String(end.getMinutes()).padStart(2, '0');
          return `${hour}:${min}`;
        } catch { return null; }
      })();
      const endTimeText = isDayPass ? 'Dag pass' : `Slutter kl: ${endTimeFromAct || calculateEndTime(effective)}`;
      const backup = (ticket.backupCode || '').toString();
      
      ticketDiv.innerHTML = `
        <label style="display:flex;align-items:center;cursor:pointer;">
          <input type="checkbox" class="ticket-checkbox" data-index="${tickets.indexOf(ticket)}" checked style="width:20px;height:20px;margin-right:12px;cursor:pointer;">
          <div style="flex:1;">
            <strong style="font-size:1.1rem;color:#27ae60;">✓ ${formatTicketName(ticket.name)}</strong><br>
            <span style="color:#666;">${durationText}</span><br>
            <span style="color:#666;">Backup kode: ${backup ? `${backup.slice(0,3)} ${backup.slice(3)}` : '—'}</span><br>
            <span style="color:#999;font-size:0.9rem;">${endTimeText}</span>
          </div>
        </label>
      `;
      
      ticketsList.appendChild(ticketDiv);
    });
    
    // Show printed/expired tickets in red
    printedTickets.forEach((ticket) => {
      const ticketDiv = document.createElement('div');
      ticketDiv.style.cssText = 'border:2px solid #e74c3c;padding:12px;margin:8px 0;border-radius:8px;background:#ffebee;opacity:0.7;';
      
      const statusText = ticket.isExpired ? 'UTLØPT' : 'ALLEREDE PRINTET';
      const statusDate = ticket.printedAt ? new Date(ticket.printedAt).toLocaleString('no-NO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
      const effective = getEffectiveDuration(ticket);
      const base = Number(ticket.duration) || 0;
      let bonus = 0;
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
      const backup = (ticket.backupCode || '').toString();
      
      ticketDiv.innerHTML = `
        <div style="display:flex;align-items:center;">
          <input type="checkbox" disabled style="width:20px;height:20px;margin-right:12px;opacity:0.3;">
          <div style="flex:1;">
            <strong style="font-size:1.1rem;color:#e74c3c;text-decoration:line-through;">✗ ${formatTicketName(ticket.name)}</strong>
            <span style="background:#e74c3c;color:white;padding:2px 8px;border-radius:4px;font-size:0.8rem;margin-left:8px;font-weight:bold;">${statusText}</span><br>
            <span style="color:#999;font-size:0.9rem;">${renderDurationWithBonus(base, bonus)}</span><br>
            ${ticket.printedAt ? `<span style="color:#999;font-size:0.9rem;">Printet: ${statusDate}</span><br>` : ''}
            <span style="color:#999;font-size:0.85rem;">Backup kode: ${backup ? `${backup.slice(0,3)} ${backup.slice(3)}` : '—'}</span>
          </div>
        </div>
      `;
      
      ticketsList.appendChild(ticketDiv);
    });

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

  // Update button text when checkboxes change
  document.addEventListener('change', function(e) {
    if (e.target.classList.contains('ticket-checkbox')) {
      updatePrintButtonText();
    }
  });

  selectAllBtn.addEventListener('click', function() {
    document.querySelectorAll('.ticket-checkbox').forEach(cb => cb.checked = true);
    updatePrintButtonText();
  });

  deselectAllBtn.addEventListener('click', function() {
    document.querySelectorAll('.ticket-checkbox').forEach(cb => cb.checked = false);
    updatePrintButtonText();
  });

  // Print selected tickets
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

    // Print all tickets in one batch
    const success = await printMultipleTickets(selectedTickets);

    if (success) {
      printStatus.textContent = `✅ ${selectedTickets.length} billett${selectedTickets.length > 1 ? 'er' : ''} printet!`;
      printStatus.style.color = '#27ae60';
      // Hide the tickets container after successful print
      setTimeout(() => {
        ticketsContainer.style.display = 'none';
        backupCodeInput.value = '';
        phoneNumberInput.value = '';
      }, 2000);
    } else {
      printStatus.textContent = `⚠️ Printing feilet, prøv igjen`;
      printStatus.style.color = '#f39c12';
    }

    printSelectedBtn.disabled = false;
  });

  async function printMultipleTickets(tickets) {
    try {
      // Build HTML with all tickets, each on separate page
      const ticketPages = tickets.map(ticket => {
        // Check if this is a day pass ticket
        const isDayPass = ticket.name && ticket.name.toLowerCase().includes('lek hele dagen');
        const effective = getEffectiveDuration(ticket);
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
        const endTimeFromAct = (function(){
          try {
            let startMs = null;
            const act = ticket.activatedAt;
            if (typeof act === 'number') {
              startMs = act;
            } else if (act && typeof act === 'object') {
              if ('seconds' in act) startMs = act.seconds * 1000;
              else if ('_seconds' in act) startMs = act._seconds * 1000;
            }
            if (!startMs || !Number.isFinite(ticket.totalDuration)) return null;
            const end = new Date(startMs + (ticket.totalDuration * 1000));
            const hour = String(end.getHours()).padStart(2, '0');
            const min = String(end.getMinutes()).padStart(2, '0');
            return `${hour}:${min}`;
          } catch { return null; }
        })();
        const endTime = isDayPass ? 'DAG PASS' : (endTimeFromAct || calculateEndTime(effective));
        
        const now = new Date();
        const activationTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const activationDate = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}`;
        const activationFull = `Aktivert: ${activationDate} - kl. ${activationTime}`;
        
        // Remove country code from phone number (e.g., +47 or 47)
        let phoneNumber = ticket.customerPhone;
        if (phoneNumber) {
          phoneNumber = phoneNumber.replace(/^\+?47\s*/, '').trim();
        }

        const ticketTitle = formatTicketName(ticket.name || '');
        const durationText = isDayPass ? '' : renderDurationWithBonus(base, bonus);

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
    .center { display:flex; align-items:center; justify-content:center; width: 100%; }
    .ticket-name { font-size: 18px; font-weight: 700; white-space: nowrap; max-width: 26mm; overflow: hidden; text-overflow: ellipsis; }
    .end-time { font-size: 53px; font-weight: 900; letter-spacing: 0px; line-height: 1; font-variant-numeric: tabular-nums; }
    .duration { font-size: 9px; font-weight: 600; margin-top: 2px; }
    .footer { width: 100%; display: flex; justify-content: space-between; }
    .customer-phone { font-size: 6.5pt; white-space: nowrap; max-width: 30mm; overflow: hidden; text-overflow: ellipsis; }
    .activation-time { font-size: 6pt; white-space: nowrap; max-width: 30mm; overflow: hidden; text-overflow: ellipsis; }
    /* Center adjustment: move time up a bit */
    .end-time { margin-top: -6px; }
    .center { flex-direction: column; }
    @media print {
      html, body { width: 62mm; height: 29mm; }
    }
  </style>
</head>
<body>
  ${ticketPages}
</body>
</html>
      `;

      const result = await window.electronAPI.printLabelHtml(htmlContent);
      if (result.success) {
        // Mark all tickets as printed in Firebase
        for (const ticket of tickets) {
          await window.electronAPI.markTicketPrinted({
            ticketDocRef: ticket.ticketDocRef,
            orderDocRef: ticket.orderDocRef,
            itemIndex: ticket.itemIndex,
            duration: getEffectiveDuration(ticket)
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

  async function printSingleTicket(ticket) {
    try {
      const effective = getEffectiveDuration(ticket);
      let endTime = null;
      try {
        let startMs = null;
        const act = ticket.activatedAt;
        if (typeof act === 'number') {
          startMs = act;
        } else if (act && typeof act === 'object') {
          if ('seconds' in act) startMs = act.seconds * 1000;
          else if ('_seconds' in act) startMs = act._seconds * 1000;
        }
        if (startMs && Number.isFinite(ticket.totalDuration)) {
          const end = new Date(startMs + (ticket.totalDuration * 1000));
          const hour = String(end.getHours()).padStart(2, '0');
          const min = String(end.getMinutes()).padStart(2, '0');
          endTime = `${hour}:${min}`;
        }
      } catch {}
      if (!endTime) endTime = calculateEndTime(effective);
      const now = new Date();
      const activationTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const activationDate = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}`;
      const activationFull = `Aktivert: ${activationDate} - kl. ${activationTime}`;
      
      // Remove country code from phone number (e.g., +47 or 47)
      let phoneNumber = ticket.customerPhone;
      if (phoneNumber) {
        phoneNumber = phoneNumber.replace(/^\+?47\s*/, '').trim();
      }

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
      const durationText = isDayPass ? '' : renderDurationWithBonus(base, bonus);

      const htmlContent = `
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
      padding: 3mm;
    }
    .header { width: 100%; display: flex; justify-content: space-between; align-items: flex-start; }
    .customer-name { font-size: 6.5pt; white-space: nowrap; max-width: 26mm; overflow: hidden; text-overflow: ellipsis; }
    .center { display:flex; align-items:center; justify-content:center; width: 100%; }
    .ticket-name { font-size: 18px; font-weight: 700; white-space: nowrap; max-width: 26mm; overflow: hidden; text-overflow: ellipsis; }
    .end-time { font-size: 53px; font-weight: 900; letter-spacing: 0px; line-height: 1; font-variant-numeric: tabular-nums; }
    .duration { font-size: 9px; font-weight: 600; margin-top: 2px; }
    .footer { width: 100%; display: flex; justify-content: space-between; }
    .customer-phone { font-size: 6.5pt; white-space: nowrap; max-width: 30mm; overflow: hidden; text-overflow: ellipsis; }
    .activation-time { font-size: 6pt; white-space: nowrap; max-width: 30mm; overflow: hidden; text-overflow: ellipsis; }
    /* Center adjustment: move time up a bit */
    .end-time { margin-top: -6px; }
    .center { flex-direction: column; }
    @media print { html, body { width: 62mm; height: 29mm; } }
  </style>
</head>
<body>
  <div class="label">
    <div class="header">
      <div class="customer-name">${ticket.customerName}</div>
      <div class="ticket-name">${formatTicketName(ticket.name || '')}</div>
    </div>
    <div class="center"><div class="end-time">${endTime}</div>${durationText ? `<div class="duration">${durationText}</div>` : ''}</div>
    <div class="footer">
      <div class="customer-phone">${phoneNumber || ''}</div>
      <div class="activation-time">${activationFull}</div>
    </div>
  </div>
</body>
</html>
      `;

      const result = await window.electronAPI.printLabelHtml(htmlContent);
      if (result.success) {
        // Mark ticket as printed in Firebase
        const markResult = await window.electronAPI.markTicketPrinted({
          ticketDocRef: ticket.ticketDocRef,
          orderDocRef: ticket.orderDocRef,
          itemIndex: ticket.itemIndex,
          duration: getEffectiveDuration(ticket)
        });
        
        return markResult.success;
      }
      return false;
    } catch (err) {
      console.error('Print error:', err);
      return false;
    }
  }
});
