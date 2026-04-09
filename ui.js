/* ============================================
   TRIBUNA - UI Module
   Handles rendering, toasts, modals, pages
   ============================================ */

const UI = (() => {

  /* ============================================
     TOAST NOTIFICATIONS
     ============================================ */
  function toast(message, type = 'info', title = '', duration = 4000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = {
      success: 'fa-check-circle',
      error: 'fa-times-circle',
      warning: 'fa-exclamation-triangle',
      info: 'fa-info-circle'
    };
    const titles = {
      success: title || '¡Éxito!',
      error: title || 'Error',
      warning: title || 'Aviso',
      info: title || 'Info'
    };

    const toastEl = document.createElement('div');
    toastEl.className = `toast ${type}`;
    toastEl.innerHTML = `
      <i class="fas ${icons[type]} toast-icon"></i>
      <div class="toast-content">
        <div class="toast-title">${titles[type]}</div>
        <div class="toast-msg">${message}</div>
      </div>
    `;
    container.appendChild(toastEl);

    setTimeout(() => {
      toastEl.classList.add('removing');
      setTimeout(() => toastEl.remove(), 300);
    }, duration);
  }

  /* ============================================
     MODAL MANAGEMENT
     ============================================ */
  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay.open').forEach(m => {
      m.classList.remove('open');
    });
    document.body.style.overflow = '';
  }

  /* ============================================
     PAGE NAVIGATION
     ============================================ */
  function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById(`page-${pageId}`);
    if (target) target.classList.add('active');

    // Update nav links
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.page === pageId);
    });

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Load page-specific content
    if (pageId === 'history') renderBetHistory();
    if (pageId === 'admin' && Balance.isAdmin()) renderAdminPanel();
    if (pageId === 'results') renderResults();
  }

  /* ============================================
     RENDER MATCHES
     ============================================ */
  function renderMatches(matches, containerId = 'matches-container') {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!matches || matches.length === 0) {
      container.innerHTML = `
        <div class="no-matches">
          <i class="fas fa-search"></i>
          <h3>No se encontraron partidos</h3>
          <p>Prueba con otros filtros o vuelve más tarde</p>
        </div>`;
      return;
    }

    // Sort: live first, then upcoming, then finished
    const sorted = [...matches].sort((a, b) => {
      const order = { live: 0, upcoming: 1, finished: 2 };
      return (order[a.status] || 1) - (order[b.status] || 1);
    });

    container.innerHTML = sorted.map((match, idx) => renderMatchCard(match, idx)).join('');

    // Update count badge
    const badge = document.getElementById('matches-count');
    if (badge) badge.textContent = matches.length;
  }

  function renderMatchCard(match, idx = 0) {
    API.ensureOdds(match);
    const odds = match.odds;
    const delay = Math.min(idx * 0.05, 0.5);

    const statusHtml = (() => {
      if (match.status === 'live') return `<span class="status-live">${match.minute || 'EN VIVO'}</span>`;
      if (match.status === 'finished') return `<span class="status-finished">FT</span>`;
      const time = match.time ? formatTime(match.time) : '';
      return `<span class="status-upcoming">${time}</span>`;
    })();

    const scoreHtml = (() => {
      if (match.status === 'live' || match.status === 'finished') {
        return `
          <div class="match-score">
            <div class="score-display">${match.scoreH ?? 0} - ${match.scoreA ?? 0}</div>
            ${match.status === 'live' ? '<div class="score-separator">EN VIVO</div>' : '<div class="score-separator">Final</div>'}
          </div>`;
      }
      return `<div class="match-score"><div class="score-placeholder">vs</div></div>`;
    })();

    const sportEmoji = getSportEmoji(match.sport);

    return `
      <div class="match-card" id="match-${match.id}" style="animation-delay:${delay}s">
        <div class="match-card-header">
          <div class="match-meta">
            <span class="flag">${match.flag || '🌍'}</span>
            <span class="match-league">${escapeHtml(match.league)}</span>
            <span>·</span>
            <span>${escapeHtml(match.country)}</span>
            <span class="match-sport-badge">${sportEmoji} ${escapeHtml(match.sport)}</span>
          </div>
          <div class="match-status">${statusHtml}</div>
        </div>

        <div class="match-card-body">
          <div class="match-teams">
            <div class="team">
              <div class="team-logo">${getTeamInitials(match.home)}</div>
              <div class="team-name">${escapeHtml(match.home)}</div>
            </div>
            ${scoreHtml}
            <div class="team">
              <div class="team-logo">${getTeamInitials(match.away)}</div>
              <div class="team-name">${escapeHtml(match.away)}</div>
            </div>
          </div>

          <div class="match-odds">
            <div class="odds-group">
              <div class="odds-label">1</div>
              <button class="odds-btn"
                data-sel-id="${match.id}_1x2_home"
                onclick="handleOddClick(this, '${match.id}', '${escapeAttr(match.home)} vs ${escapeAttr(match.away)}', 'Resultado Final', '${escapeAttr(match.home)} gana', ${odds.home})"
              >
                <span class="outcome">Local</span>
                <span class="value">${odds.home.toFixed(2)}</span>
              </button>
            </div>
            <div class="odds-group">
              <div class="odds-label">X</div>
              <button class="odds-btn"
                data-sel-id="${match.id}_1x2_draw"
                onclick="handleOddClick(this, '${match.id}', '${escapeAttr(match.home)} vs ${escapeAttr(match.away)}', 'Resultado Final', 'Empate', ${odds.draw})"
              >
                <span class="outcome">Empate</span>
                <span class="value">${odds.draw.toFixed(2)}</span>
              </button>
            </div>
            <div class="odds-group">
              <div class="odds-label">2</div>
              <button class="odds-btn"
                data-sel-id="${match.id}_1x2_away"
                onclick="handleOddClick(this, '${match.id}', '${escapeAttr(match.home)} vs ${escapeAttr(match.away)}', 'Resultado Final', '${escapeAttr(match.away)} gana', ${odds.away})"
              >
                <span class="outcome">Visitante</span>
                <span class="value">${odds.away.toFixed(2)}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="match-card-footer">
          <button class="btn-more-markets" onclick="toggleMarkets('${match.id}')">
            <i class="fas fa-plus-circle"></i> +${Object.keys(match.markets || {}).length} mercados
          </button>
          <button class="btn-stream" onclick="openStream('${match.id}')">
            <i class="fas fa-play-circle"></i> Ver partido
          </button>
        </div>

        <div class="markets-panel" id="markets-${match.id}">
          ${renderMarketsPanel(match)}
        </div>
      </div>`;
  }

  function renderMarketsPanel(match) {
    if (!match.markets) return '';
    const marketGroups = Object.entries(match.markets);
    return marketGroups.map(([groupName, options]) => `
      <div class="market-group">
        <div class="market-group-title">${escapeHtml(groupName)}</div>
        <div class="market-options">
          ${options.map(opt => `
            <button class="market-btn"
              data-sel-id="${match.id}_${slugify(groupName)}_${opt.id}"
              onclick="handleMarketClick(this, '${match.id}', '${escapeAttr(match.home)} vs ${escapeAttr(match.away)}', '${escapeAttr(groupName)}', '${escapeAttr(opt.label)}', ${opt.odds})"
            >
              <span class="m-label">${escapeHtml(opt.label)}</span>
              <span class="m-odds">${opt.odds.toFixed(2)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  /* ============================================
     TOGGLE MARKETS PANEL
     ============================================ */
  function toggleMarkets(matchId) {
    const panel = document.getElementById(`markets-${matchId}`);
    if (!panel) return;
    const isOpen = panel.classList.toggle('open');
    const btn = panel.previousElementSibling?.querySelector('.btn-more-markets');
    if (btn) {
      const match = API.getMatch(matchId);
      const count = match ? Object.keys(match.markets || {}).length : '?';
      btn.innerHTML = isOpen
        ? `<i class="fas fa-minus-circle"></i> Menos mercados`
        : `<i class="fas fa-plus-circle"></i> +${count} mercados`;
    }
  }

  /* ============================================
     STREAM MODAL
     ============================================ */
  function openStream(matchId) {
    const match = API.getMatch(matchId);
    if (!match) return;

    const modal = document.getElementById('modal-stream');
    const title = document.getElementById('stream-title');
    const container = document.getElementById('stream-container');

    if (title) title.textContent = `${match.home} vs ${match.away}`;

    // Try to get stream URL (demo: show placeholder)
    const streamUrl = match.streamUrl || null;

    if (container) {
      if (streamUrl) {
        container.innerHTML = `<iframe src="${streamUrl}" allowfullscreen frameborder="0" allow="autoplay; encrypted-media"></iframe>`;
      } else {
        container.innerHTML = `
          <div class="stream-placeholder">
            <i class="fas fa-broadcast-tower"></i>
            <p>Transmisión disponible próximamente</p>
            <p style="font-size:0.8rem;margin-top:8px;color:#4a7;font-weight:600;">${match.home} vs ${match.away}</p>
            <p style="font-size:0.75rem;margin-top:4px;">${match.league} · ${match.country}</p>
          </div>`;
      }
    }

    openModal('modal-stream');
  }

  /* ============================================
     BET HISTORY PAGE
     ============================================ */
  function renderBetHistory() {
    const container = document.getElementById('bet-history-container');
    if (!container) return;

    const history = Betting.getBetHistory();

    if (history.length === 0) {
      container.innerHTML = `
        <div class="no-matches">
          <i class="fas fa-ticket-alt"></i>
          <h3>Sin apuestas aún</h3>
          <p>Tus apuestas aparecerán aquí</p>
        </div>`;
      return;
    }

    container.innerHTML = history.map(bet => {
      const statusClass = bet.status === 'won' ? 'won' : bet.status === 'lost' ? 'lost' : 'pending';
      const statusLabel = bet.status === 'won' ? 'Ganada' : bet.status === 'lost' ? 'Perdida' : 'Pendiente';
      const date = new Date(bet.createdAt).toLocaleString('es-ES', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });

      return `
        <div class="history-item ${statusClass}">
          <div style="flex:1">
            <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:4px;">${date} · ID: ${bet.id.slice(-8)}</div>
            <div style="font-size:0.85rem;font-weight:600;margin-bottom:4px;">
              ${bet.selections.length} selección${bet.selections.length !== 1 ? 'es' : ''} · Cuota: ${bet.totalOdds.toFixed(2)}
            </div>
            <div style="font-size:0.78rem;color:var(--text-muted);">
              ${bet.selections.map(s => `${s.selection} (${s.market})`).join(' + ')}
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div style="font-size:0.8rem;color:var(--text-muted);">Apostado</div>
            <div style="font-weight:700;">Bs ${bet.stake.toFixed(2)}</div>
            <div style="font-size:0.8rem;color:var(--text-muted);margin-top:4px;">Potencial</div>
            <div style="font-weight:700;color:var(--neon);">Bs ${bet.potentialWin.toFixed(2)}</div>
          </div>
          <div>
            <span class="history-status status-${statusClass}">${statusLabel}</span>
          </div>
        </div>`;
    }).join('');
  }

  /* ============================================
     RESULTS PAGE
     ============================================ */
  function renderResults() {
    const container = document.getElementById('results-container');
    if (!container) return;

    const finished = API.getAllMatches().filter(m => m.status === 'finished');

    if (finished.length === 0) {
      container.innerHTML = `
        <div class="no-matches">
          <i class="fas fa-flag-checkered"></i>
          <h3>No hay resultados disponibles</h3>
          <p>Los resultados aparecerán aquí</p>
        </div>`;
      return;
    }

    container.innerHTML = finished.map(m => `
      <div class="result-card">
        <div class="result-teams">
          <span class="result-team">${escapeHtml(m.home)}</span>
        </div>
        <div class="result-score">${m.scoreH ?? 0} - ${m.scoreA ?? 0}</div>
        <div class="result-teams" style="justify-content:flex-end">
          <span class="result-team">${escapeHtml(m.away)}</span>
        </div>
        <div style="text-align:right;min-width:160px;">
          <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(m.league)}</div>
          <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(m.country)} ${m.flag || ''}</div>
        </div>
      </div>`).join('');
  }

  /* ============================================
     ADMIN PANEL
     ============================================ */
  function renderAdminPanel() {
    const container = document.getElementById('admin-users-table');
    if (!container) return;

    const users = Balance.getAllUsers();

    if (users.length === 0) {
      container.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">No hay usuarios registrados</td></tr>';
      return;
    }

    container.innerHTML = users.map(u => `
      <tr>
        <td>${escapeHtml(u.name || '-')}</td>
        <td>${escapeHtml(u.email)}</td>
        <td>
          <span style="color:var(--neon);font-weight:700;">Bs ${(u.balance || 0).toFixed(2)}</span>
        </td>
        <td>
          <span style="padding:3px 10px;border-radius:20px;font-size:0.72rem;font-weight:700;
            background:${u.role === 'admin' ? 'rgba(68,136,255,0.15)' : 'rgba(0,255,136,0.1)'};
            color:${u.role === 'admin' ? 'var(--blue)' : 'var(--neon)'}">
            ${u.role || 'user'}
          </span>
        </td>
        <td>${u.lastLogin ? new Date(u.lastLogin).toLocaleDateString('es-ES') : '-'}</td>
        <td>
          <div style="display:flex;gap:6px;align-items:center;">
            <input type="number" id="recharge-${u.email.replace('@','_').replace('.','_')}"
              placeholder="Monto" min="0"
              style="width:80px;background:rgba(0,0,0,0.3);border:1px solid var(--border);
                     border-radius:6px;color:white;padding:4px 8px;font-size:0.78rem;">
            <button class="btn-admin-recharge"
              onclick="adminRecharge('${u.email}', '${u.email.replace('@','_').replace('.','_')}')">
              <i class="fas fa-plus"></i> Recargar
            </button>
          </div>
        </td>
      </tr>`).join('');
  }

  /* ============================================
     FILTERS UI
     ============================================ */
  function populateFilters({ countries, leagues, sports }) {
    const countrySelect = document.getElementById('filter-country');
    const leagueSelect = document.getElementById('filter-league');
    const sportSelect = document.getElementById('filter-sport');

    if (countrySelect) {
      countrySelect.innerHTML = '<option value="all">Todos los países</option>' +
        countries.map(c => `<option value="${escapeHtml(c)}">${c}</option>`).join('');
    }
    if (leagueSelect) {
      leagueSelect.innerHTML = '<option value="all">Todas las ligas</option>' +
        leagues.map(l => `<option value="${escapeHtml(l)}">${l}</option>`).join('');
    }
    if (sportSelect) {
      sportSelect.innerHTML = '<option value="all">Todos los deportes</option>' +
        sports.map(s => `<option value="${escapeHtml(s)}">${s}</option>`).join('');
    }
  }

  /* ============================================
     LOADER
     ============================================ */
  function showMatchLoader(containerId = 'matches-container') {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = Array(4).fill(0).map(() => `
      <div class="match-card" style="pointer-events:none;">
        <div class="match-card-header" style="gap:10px;">
          <div class="skeleton" style="height:14px;width:200px;border-radius:4px;"></div>
          <div class="skeleton" style="height:14px;width:80px;border-radius:4px;"></div>
        </div>
        <div class="match-card-body">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <div class="skeleton" style="height:48px;width:48px;border-radius:50%;"></div>
            <div class="skeleton" style="height:32px;width:80px;border-radius:6px;"></div>
            <div class="skeleton" style="height:48px;width:48px;border-radius:50%;"></div>
          </div>
          <div style="display:flex;gap:8px;">
            <div class="skeleton" style="height:52px;flex:1;border-radius:8px;"></div>
            <div class="skeleton" style="height:52px;flex:1;border-radius:8px;"></div>
            <div class="skeleton" style="height:52px;flex:1;border-radius:8px;"></div>
          </div>
        </div>
      </div>`).join('');
  }

  function showRefreshIndicator() {
    const el = document.getElementById('refresh-indicator');
    if (el) {
      el.style.opacity = '1';
      setTimeout(() => { el.style.opacity = '0'; }, 2000);
    }
  }

  /* ============================================
     HERO SLIDER
     ============================================ */
  function initSlider() {
    const slides = document.querySelectorAll('.slide');
    const dots = document.querySelectorAll('.slider-dot');
    let current = 0;
    let autoplay;

    function goTo(idx) {
      slides[current].classList.remove('active');
      dots[current]?.classList.remove('active');
      current = (idx + slides.length) % slides.length;
      slides[current].classList.add('active');
      dots[current]?.classList.add('active');
    }

    function startAutoplay() {
      autoplay = setInterval(() => goTo(current + 1), 4000);
    }

    function resetAutoplay() {
      clearInterval(autoplay);
      startAutoplay();
    }

    // Arrows
    document.querySelector('.slider-arrow.next')?.addEventListener('click', () => {
      goTo(current + 1); resetAutoplay();
    });
    document.querySelector('.slider-arrow.prev')?.addEventListener('click', () => {
      goTo(current - 1); resetAutoplay();
    });

    // Dots
    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => { goTo(i); resetAutoplay(); });
    });

    // Touch
    let touchStart = 0;
    const sliderEl = document.getElementById('hero-slider');
    if (sliderEl) {
      sliderEl.addEventListener('touchstart', e => { touchStart = e.touches[0].clientX; });
      sliderEl.addEventListener('touchend', e => {
        const diff = touchStart - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 50) { goTo(diff > 0 ? current + 1 : current - 1); resetAutoplay(); }
      });
    }

    slides[0]?.classList.add('active');
    dots[0]?.classList.add('active');
    startAutoplay();
  }

  /* ============================================
     TICKER TAPE
     ============================================ */
  function updateTicker(matches) {
    const ticker = document.getElementById('ticker-content');
    if (!ticker || !matches.length) return;

    const live = matches.filter(m => m.status === 'live').slice(0, 8);
    if (live.length === 0) return;

    ticker.innerHTML = live.map(m => {
      const score = m.scoreH !== null ? `${m.scoreH}-${m.scoreA}` : 'vs';
      return `<span>
        <span class="ticker-match">${m.home} vs ${m.away}</span>
        <span class="ticker-odds">${score}</span>
        <span style="color:var(--text-muted);">·</span>
        <span style="color:var(--yellow);">${m.minute || m.league}</span>
      </span>`;
    }).join('');
  }

  /* ============================================
     HELPERS
     ============================================ */
  function escapeHtml(str = '') {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(String(str)));
    return div.innerHTML;
  }

  function escapeAttr(str = '') {
    return String(str).replace(/'/g, '&#39;').replace(/"/g, '"');
  }

  function slugify(str) {
    return str.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  }

  function formatTime(date) {
    if (!date) return '';
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d)) return '';
    return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  }

  function getSportEmoji(sport = '') {
    const map = {
      'fútbol': '⚽', 'futbol': '⚽', 'football': '⚽', 'soccer': '⚽',
      'basketball': '🏀', 'baloncesto': '🏀',
      'tenis': '🎾', 'tennis': '🎾',
      'béisbol': '⚾', 'baseball': '⚾',
      'rugby': '🏉', 'hockey': '🏒',
      'golf': '⛳', 'cricket': '🏏',
      'volleyball': '🏐', 'voleibol': '🏐',
      'mma': '🥊', 'boxing': '🥊', 'boxeo': '🥊',
      'cycling': '🚴', 'ciclismo': '🚴',
      'formula 1': '🏎️', 'motorsport': '🏎️',
    };
    return map[sport.toLowerCase()] || '🏆';
  }

  function getTeamInitials(name = '') {
    const words = name.split(' ').filter(w => w.length > 1);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }

  /* ============================================
     PUBLIC
     ============================================ */
  return {
    toast,
    openModal,
    closeModal,
    closeAllModals,
    showPage,
    renderMatches,
    renderMatchCard,
    showMatchLoader,
    showRefreshIndicator,
    initSlider,
    updateTicker,
    populateFilters,
    toggleMarkets,
    openStream,
    renderBetHistory,
    renderResults,
    renderAdminPanel,
    escapeHtml,
    escapeAttr
  };
})();

/* ============================================
   GLOBAL HANDLERS (called from inline HTML)
   ============================================ */
function handleOddClick(btn, matchId, matchName, market, selection, odds) {
  if (!Balance.isLoggedIn()) {
    UI.openModal('modal-login');
    UI.toast('Inicia sesión para apostar', 'info');
    return;
  }
  Betting.addSelection({ matchId, matchName, market, selection, odds, btnEl: btn });
}

function handleMarketClick(btn, matchId, matchName, market, selection, odds) {
  if (!Balance.isLoggedIn()) {
    UI.openModal('modal-login');
    UI.toast('Inicia sesión para apostar', 'info');
    return;
  }
  Betting.addSelection({ matchId, matchName, market, selection, odds, btnEl: btn });
}

function toggleMarkets(matchId) {
  UI.toggleMarkets(matchId);
}

function openStream(matchId) {
  UI.openStream(matchId);
}

function adminRecharge(email, inputId) {
  const input = document.getElementById(`recharge-${inputId}`);
  const amount = parseFloat(input?.value);
  if (!amount || amount <= 0) { UI.toast('Ingresa un monto válido', 'warning'); return; }
  const ok = Balance.adminAddBalance(email, amount);
  if (ok) {
    UI.toast(`✅ Recargado Bs ${amount} a ${email}`, 'success');
    UI.renderAdminPanel();
    if (input) input.value = '';
  } else {
    UI.toast('Error al recargar saldo', 'error');
  }
}