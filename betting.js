/* ============================================
   TRIBUNA - Betting System
   ============================================ */

const Betting = (() => {
  let ticket = []; // { id, matchId, matchName, market, selection, odds }
  let betHistory = [];

  /* ---- Load history from localStorage ---- */
  function init() {
    const saved = localStorage.getItem('tribuna_bet_history');
    if (saved) {
      try { betHistory = JSON.parse(saved); } catch (e) { betHistory = []; }
    }
    renderTicket();
  }

  /* ---- Add selection to ticket ---- */
  function addSelection({ matchId, matchName, market, selection, odds, btnEl }) {
    // Check if same market for same match already in ticket
    const existingIdx = ticket.findIndex(
      t => t.matchId === matchId && t.market === market
    );

    if (existingIdx >= 0) {
      // Same odds = deselect
      if (ticket[existingIdx].selectionId === (btnEl?.dataset?.selId)) {
        ticket.splice(existingIdx, 1);
        if (btnEl) btnEl.classList.remove('selected');
        renderTicket();
        document.dispatchEvent(new CustomEvent('tribuna:ticket_updated', { detail: ticket }));
        return false;
      }
      // Different selection same market = replace
      const oldId = ticket[existingIdx].selectionId;
      const oldBtn = document.querySelector(`[data-sel-id="${oldId}"]`);
      if (oldBtn) oldBtn.classList.remove('selected');
      ticket.splice(existingIdx, 1);
    }

    const sel = {
      id: `${matchId}_${market}_${Date.now()}`,
      selectionId: btnEl?.dataset?.selId || `${matchId}_${market}_${selection}`,
      matchId,
      matchName,
      market,
      selection,
      odds: parseFloat(odds),
      addedAt: new Date().toISOString()
    };

    ticket.push(sel);
    if (btnEl) btnEl.classList.add('selected');

    renderTicket();
    document.dispatchEvent(new CustomEvent('tribuna:ticket_updated', { detail: ticket }));
    return true;
  }

  /* ---- Remove selection ---- */
  function removeSelection(selId) {
    const idx = ticket.findIndex(t => t.id === selId);
    if (idx < 0) return;

    const sel = ticket[idx];
    // Deselect button
    const btn = document.querySelector(`[data-sel-id="${sel.selectionId}"]`);
    if (btn) btn.classList.remove('selected');

    ticket.splice(idx, 1);
    renderTicket();
    document.dispatchEvent(new CustomEvent('tribuna:ticket_updated', { detail: ticket }));
  }

  /* ---- Clear ticket ---- */
  function clearTicket() {
    ticket.forEach(sel => {
      const btn = document.querySelector(`[data-sel-id="${sel.selectionId}"]`);
      if (btn) btn.classList.remove('selected');
    });
    ticket = [];
    renderTicket();
    document.dispatchEvent(new CustomEvent('tribuna:ticket_updated', { detail: ticket }));
  }

  /* ---- Calculate totals ---- */
  function calculateTotals() {
    if (ticket.length === 0) return { totalOdds: 0, count: 0 };
    const totalOdds = ticket.reduce((acc, sel) => acc * sel.odds, 1);
    return {
      totalOdds: Math.round(totalOdds * 100) / 100,
      count: ticket.length
    };
  }

  function calculateWin(stake) {
    const { totalOdds } = calculateTotals();
    if (!stake || totalOdds === 0) return 0;
    return Math.round(parseFloat(stake) * totalOdds * 100) / 100;
  }

  /* ---- Place bet ---- */
  function placeBet(stake) {
    const user = Balance.getCurrentUser();
    if (!user) {
      document.dispatchEvent(new CustomEvent('tribuna:show_login'));
      UI.toast('Debes iniciar sesión para apostar', 'warning');
      return false;
    }

    if (ticket.length === 0) {
      UI.toast('Tu ticket está vacío', 'warning');
      return false;
    }

    stake = parseFloat(stake);
    if (!stake || stake <= 0) {
      UI.toast('Ingresa un monto válido', 'warning');
      return false;
    }

    const balance = Balance.getBalance();
    if (stake > balance) {
      UI.toast(`Saldo insuficiente. Tu saldo: Bs ${balance.toFixed(2)}`, 'error');
      return false;
    }

    const { totalOdds } = calculateTotals();
    const potentialWin = calculateWin(stake);

    // Deduct from balance
    Balance.deduct(stake);

    // Create bet record
    const bet = {
      id: `BET_${Date.now()}`,
      userId: user.uid || user.email,
      selections: [...ticket],
      stake,
      totalOdds,
      potentialWin,
      status: 'pending',
      createdAt: new Date().toISOString(),
      currency: 'Bs'
    };

    betHistory.unshift(bet);
    saveBetHistory();

    // Simulate result after random time (10-30 sec demo)
    simulateBetResult(bet);

    clearTicket();

    UI.toast(`✅ Apuesta realizada! Potencial ganancia: Bs ${potentialWin.toFixed(2)}`, 'success');
    document.dispatchEvent(new CustomEvent('tribuna:bet_placed', { detail: bet }));

    return true;
  }

  /* ---- Simulate bet result (demo) ---- */
  function simulateBetResult(bet) {
    // 42% win chance for combos, 52% for singles
    const winChance = bet.selections.length === 1 ? 0.52 : 0.42;
    const delay = 15000 + Math.random() * 20000; // 15-35 sec

    setTimeout(() => {
      const won = Math.random() < winChance;
      bet.status = won ? 'won' : 'lost';

      if (won) {
        Balance.add(bet.potentialWin);
        UI.toast(`🎉 ¡Ganaste Bs ${bet.potentialWin.toFixed(2)}!`, 'success');
      } else {
        UI.toast(`Apuesta perdida (${bet.id.slice(-6)})`, 'error');
      }

      saveBetHistory();
      document.dispatchEvent(new CustomEvent('tribuna:bet_settled', { detail: bet }));
    }, delay);
  }

  /* ---- Save/Load history ---- */
  function saveBetHistory() {
    try {
      // Keep only last 50 bets
      const toSave = betHistory.slice(0, 50);
      localStorage.setItem('tribuna_bet_history', JSON.stringify(toSave));
    } catch (e) {
      console.warn('Could not save bet history:', e);
    }
  }

  function getBetHistory() {
    return betHistory;
  }

  /* ---- Render ticket UI ---- */
  function renderTicket() {
    const container = document.getElementById('ticket-selections');
    const empty = document.getElementById('ticket-empty');
    const footer = document.getElementById('ticket-footer');
    const countBadge = document.getElementById('ticket-count');
    const totalOddsEl = document.getElementById('total-odds');
    const countEl = document.getElementById('bet-count');

    if (!container) return;

    const { totalOdds, count } = calculateTotals();

    // Update count badge
    if (countBadge) {
      countBadge.textContent = count;
      countBadge.classList.toggle('show', count > 0);
    }

    if (count === 0) {
      container.innerHTML = '';
      if (empty) empty.style.display = 'block';
      if (footer) footer.style.display = 'none';
      return;
    }

    if (empty) empty.style.display = 'none';
    if (footer) footer.style.display = 'block';

    // Render selections
    container.innerHTML = ticket.map(sel => `
      <div class="ticket-item" id="ticket-item-${sel.id}">
        <div class="ticket-item-match">${escapeHtml(sel.matchName)}</div>
        <div class="ticket-item-market">${escapeHtml(sel.market)}</div>
        <div class="ticket-item-selection">${escapeHtml(sel.selection)}</div>
        <div class="ticket-item-odds">${sel.odds.toFixed(2)}</div>
        <button class="ticket-item-remove" onclick="Betting.removeSelection('${sel.id}')" title="Eliminar">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `).join('');

    // Update totals
    if (totalOddsEl) totalOddsEl.textContent = totalOdds.toFixed(2);
    if (countEl) countEl.textContent = count;

    // Update potential win
    updatePotentialWin();

    // Mobile: expand ticket
    const sidebarRight = document.querySelector('.sidebar-right');
    if (sidebarRight && window.innerWidth < 900) {
      sidebarRight.classList.add('expanded');
    }
  }

  function updatePotentialWin() {
    const stakeInput = document.getElementById('stake-input');
    const potWin = document.getElementById('potential-win-value');
    if (!potWin) return;

    const stake = stakeInput ? parseFloat(stakeInput.value) || 0 : 0;
    const win = calculateWin(stake);
    potWin.textContent = `Bs ${win.toFixed(2)}`;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  /* ---- Public ---- */
  return {
    init,
    addSelection,
    removeSelection,
    clearTicket,
    placeBet,
    calculateTotals,
    calculateWin,
    updatePotentialWin,
    getBetHistory,
    getTicket: () => ticket
  };
})();