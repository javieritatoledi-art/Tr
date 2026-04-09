/* ============================================
   TRIBUNA - Main App Entry Point
   ============================================ */

(function () {
  'use strict';

  /* ============================================
     APP STATE
     ============================================ */
  const state = {
    currentPage: 'home',
    filters: { country: 'all', league: 'all', sport: 'all', search: '', status: 'all' },
    isLoading: false,
    lastRefresh: null
  };

  /* ============================================
     INIT
     ============================================ */
  async function init() {
    console.log('[TRIBUNA] App initializing...');

    // Init modules
    Balance.init();
    Betting.init();

    // Init UI
    UI.initSlider();
    setupEventListeners();
    setupModalHandlers();

    // Load matches
    await loadInitialMatches();

    // Auto-refresh
    API.startAutoRefresh(45000);

    // Hide loader
    setTimeout(() => {
      const loader = document.getElementById('app-loader');
      if (loader) loader.classList.add('hidden');
    }, 2000);

    console.log('[TRIBUNA] App ready!');
  }

  /* ============================================
     LOAD MATCHES
     ============================================ */
  async function loadInitialMatches() {
    UI.showMatchLoader('matches-container');
    UI.showMatchLoader('live-matches-container');

    const matches = await API.loadMatches(false);

    if (matches) {
      UI.renderMatches(matches, 'matches-container');
      UI.updateTicker(matches);

      // Live matches page
      const liveMatches = matches.filter(m => m.status === 'live');
      UI.renderMatches(liveMatches, 'live-matches-container');

      // Update sidebar sport counts
      updateSportCounts(matches);
    }
  }

  function updateSportCounts(matches) {
    const counts = {};
    matches.forEach(m => {
      counts[m.sport] = (counts[m.sport] || 0) + 1;
    });

    document.querySelectorAll('.sport-link').forEach(link => {
      const sport = link.dataset.sport;
      const countEl = link.querySelector('.count');
      if (countEl && sport) {
        if (sport === 'all') {
          countEl.textContent = matches.length;
        } else {
          countEl.textContent = counts[sport] || 0;
        }
      }
    });
  }

  /* ============================================
     EVENT LISTENERS
     ============================================ */
  function setupEventListeners() {
    // ---- Navigation ----
    document.querySelectorAll('[data-page]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const page = link.dataset.page;
        navigateTo(page);

        // Close mobile nav
        const mobileNav = document.getElementById('mobile-nav');
        const hamburger = document.getElementById('hamburger');
        if (mobileNav) mobileNav.classList.remove('open');
        if (hamburger) hamburger.classList.remove('open');
      });
    });

    // ---- Hamburger ----
    const hamburger = document.getElementById('hamburger');
    const mobileNav = document.getElementById('mobile-nav');
    if (hamburger && mobileNav) {
      hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('open');
        mobileNav.classList.toggle('open');
      });
    }

    // ---- Header scroll ----
    const header = document.getElementById('main-header');
    window.addEventListener('scroll', () => {
      if (header) header.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });

    // ---- Filters ----
    const countryFilter = document.getElementById('filter-country');
    const leagueFilter = document.getElementById('filter-league');
    const sportFilter = document.getElementById('filter-sport');
    const statusFilter = document.getElementById('filter-status');
    const searchInput = document.getElementById('search-input');

    if (countryFilter) countryFilter.addEventListener('change', applyFilters);
    if (leagueFilter) leagueFilter.addEventListener('change', applyFilters);
    if (sportFilter) sportFilter.addEventListener('change', applyFilters);
    if (statusFilter) statusFilter.addEventListener('change', applyFilters);

    if (searchInput) {
      searchInput.addEventListener('input', debounce(applyFilters, 300));
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Escape') { searchInput.value = ''; applyFilters(); }
      });
    }

    // ---- Refresh button ----
    const refreshBtn = document.getElementById('btn-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        refreshBtn.classList.add('loading');
        UI.showMatchLoader('matches-container');
        await API.loadMatches(false);
        refreshBtn.classList.remove('loading');
        UI.toast('Partidos actualizados', 'success');
      });
    }

    // ---- Sidebar sports ----
    document.querySelectorAll('.sport-link').forEach(link => {
      link.addEventListener('click', () => {
        document.querySelectorAll('.sport-link').forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        const sport = link.dataset.sport;
        state.filters.sport = sport === 'all' ? 'all' : sport;
        const sportFilter = document.getElementById('filter-sport');
        if (sportFilter) sportFilter.value = state.filters.sport;
        applyFilters();
      });
    });

    // ---- Ticket panel ----
    const stakeInput = document.getElementById('stake-input');
    if (stakeInput) {
      stakeInput.addEventListener('input', () => Betting.updatePotentialWin());
    }

    document.querySelectorAll('.stake-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        const amount = btn.dataset.amount;
        if (stakeInput) {
          stakeInput.value = amount;
          Betting.updatePotentialWin();
        }
      });
    });

    const placeBetBtn = document.getElementById('btn-place-bet');
    if (placeBetBtn) {
      placeBetBtn.addEventListener('click', () => {
        const stake = stakeInput?.value;
        Betting.placeBet(stake);
      });
    }

    const clearTicketBtn = document.getElementById('btn-clear-ticket');
    if (clearTicketBtn) {
      clearTicketBtn.addEventListener('click', () => {
        Betting.clearTicket();
        UI.toast('Ticket limpiado', 'info');
      });
    }

    // ---- Mobile ticket toggle ----
    const ticketToggle = document.getElementById('btn-ticket-toggle');
    const sidebarRight = document.querySelector('.sidebar-right');
    if (ticketToggle && sidebarRight) {
      ticketToggle.addEventListener('click', () => {
        sidebarRight.classList.toggle('expanded');
      });
    }

    // ---- Auth buttons ----
    document.getElementById('btn-header-login')?.addEventListener('click', () => {
      UI.openModal('modal-login');
    });
    document.getElementById('btn-header-register')?.addEventListener('click', () => {
      UI.openModal('modal-register');
    });
    document.getElementById('btn-header-logout')?.addEventListener('click', () => {
      Balance.logout();
      Betting.clearTicket();
      UI.toast('Sesión cerrada', 'info');
      navigateTo('home');
    });

    // ---- Login form ----
    const loginForm = document.getElementById('form-login');
    if (loginForm) {
      loginForm.addEventListener('submit', handleLogin);
    }

    // ---- Register form ----
    const registerForm = document.getElementById('form-register');
    if (registerForm) {
      registerForm.addEventListener('submit', handleRegister);
    }

    // ---- Admin form: quick login ----
    document.getElementById('btn-admin-quick-login')?.addEventListener('click', () => {
      document.getElementById('login-email').value = 'admin2026@tribuna.com';
      document.getElementById('login-password').value = '1267admin';
    });

    // ---- API Events ----
    document.addEventListener('tribuna:matches_loaded', (e) => {
      const matches = e.detail;
      if (state.currentPage === 'home') {
        applyFilters(null, matches);
      }
      UI.updateTicker(matches);
      updateSportCounts(matches);
      state.lastRefresh = new Date();
      updateRefreshTime();
    });

    document.addEventListener('tribuna:filtered', (e) => {
      const matches = e.detail;
      if (state.currentPage === 'home') {
        UI.renderMatches(matches, 'matches-container');
      } else if (state.currentPage === 'live') {
        const live = matches.filter(m => m.status === 'live');
        UI.renderMatches(live, 'live-matches-container');
      }
    });

    document.addEventListener('tribuna:filters_ready', (e) => {
      UI.populateFilters(e.detail);
    });

    document.addEventListener('tribuna:auto_refresh', () => {
      UI.showRefreshIndicator();
    });

    document.addEventListener('tribuna:user_logged_in', (e) => {
      const user = e.detail;
      const bal = Balance.getBalance();
      UI.toast(`Bienvenido, ${user.name || user.email}! Saldo: Bs ${bal.toFixed(2)}`, 'success');

      // Show admin link if admin
      const adminLink = document.getElementById('nav-admin');
      if (adminLink) adminLink.style.display = Balance.isAdmin() ? 'block' : 'none';
    });

    document.addEventListener('tribuna:user_logged_out', () => {
      const adminLink = document.getElementById('nav-admin');
      if (adminLink) adminLink.style.display = 'none';
    });

    document.addEventListener('tribuna:bet_placed', () => {
      Balance.renderBalanceUI();
    });

    document.addEventListener('tribuna:bet_settled', (e) => {
      Balance.renderBalanceUI();
    });

    document.addEventListener('tribuna:show_login', () => {
      UI.openModal('modal-login');
    });

    // ---- Payment buttons ----
    document.querySelectorAll('.btn-whatsapp-payment').forEach(btn => {
      btn.addEventListener('click', () => {
        window.open('https://wa.me/59161858888?text=Hola%20TRIBUNA%2C%20quiero%20recargar%20mi%20saldo', '_blank');
      });
    });

    // ---- Casino game buttons ----
    document.querySelectorAll('.btn-play-casino').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!Balance.isLoggedIn()) {
          UI.openModal('modal-login');
          UI.toast('Inicia sesión para jugar', 'info');
          return;
        }
        UI.toast('Juego disponible próximamente', 'info');
      });
    });

    // ---- Promo claim ----
    document.querySelectorAll('.btn-claim-promo').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!Balance.isLoggedIn()) {
          UI.openModal('modal-register');
          return;
        }
        UI.toast('¡Promoción aplicada a tu cuenta!', 'success');
      });
    });
  }

  /* ============================================
     MODAL HANDLERS
     ============================================ */
  function setupModalHandlers() {
    // Close on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) UI.closeAllModals();
      });
    });

    // Close buttons
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => UI.closeAllModals());
    });

    // Switch between login/register
    document.getElementById('link-to-register')?.addEventListener('click', () => {
      UI.closeModal('modal-login');
      setTimeout(() => UI.openModal('modal-register'), 150);
    });
    document.getElementById('link-to-login')?.addEventListener('click', () => {
      UI.closeModal('modal-register');
      setTimeout(() => UI.openModal('modal-login'), 150);
    });

    // Escape key
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') UI.closeAllModals();
    });
  }

  /* ============================================
     AUTH HANDLERS
     ============================================ */
  function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email')?.value?.trim();
    const password = document.getElementById('login-password')?.value;
    const errorEl = document.getElementById('login-error');

    if (!email || !password) {
      if (errorEl) { errorEl.textContent = 'Completa todos los campos'; errorEl.classList.add('show'); }
      return;
    }

    const result = Balance.login(email, password);
    if (result.success) {
      UI.closeModal('modal-login');
      if (errorEl) errorEl.classList.remove('show');
      e.target.reset();
    } else {
      if (errorEl) { errorEl.textContent = result.error; errorEl.classList.add('show'); }
    }
  }

  function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name')?.value?.trim();
    const email = document.getElementById('reg-email')?.value?.trim();
    const password = document.getElementById('reg-password')?.value;
    const password2 = document.getElementById('reg-password2')?.value;
    const errorEl = document.getElementById('register-error');

    if (!name || !email || !password) {
      if (errorEl) { errorEl.textContent = 'Completa todos los campos'; errorEl.classList.add('show'); }
      return;
    }
    if (password !== password2) {
      if (errorEl) { errorEl.textContent = 'Las contraseñas no coinciden'; errorEl.classList.add('show'); }
      return;
    }

    const result = Balance.register(email, password, name);
    if (result.success) {
      UI.closeModal('modal-register');
      if (errorEl) errorEl.classList.remove('show');
      e.target.reset();
      UI.toast(`🎁 ¡Bienvenido ${name}! Tienes Bs 500 de bono de bienvenida`, 'success', '¡Cuenta creada!', 6000);
    } else {
      if (errorEl) { errorEl.textContent = result.error; errorEl.classList.add('show'); }
    }
  }

  /* ============================================
     NAVIGATION
     ============================================ */
  function navigateTo(page) {
    state.currentPage = page;
    UI.showPage(page);

    if (page === 'live') {
      const liveMatches = API.getAllMatches().filter(m => m.status === 'live');
      UI.renderMatches(liveMatches, 'live-matches-container');
    }
    if (page === 'results') UI.renderResults();
    if (page === 'history') UI.renderBetHistory();
    if (page === 'admin' && Balance.isAdmin()) UI.renderAdminPanel();
  }

  /* ============================================
     FILTERS
     ============================================ */
  function applyFilters(e, forcedMatches) {
    const country = document.getElementById('filter-country')?.value || 'all';
    const league = document.getElementById('filter-league')?.value || 'all';
    const sport = document.getElementById('filter-sport')?.value || 'all';
    const status = document.getElementById('filter-status')?.value || 'all';
    const search = document.getElementById('search-input')?.value || '';

    state.filters = { country, league, sport, search, status };

    const matches = forcedMatches || API.getAllMatches();
    const filtered = API.filterMatches(state.filters);

    if (state.currentPage === 'home') {
      UI.renderMatches(filtered, 'matches-container');
    }
  }

  /* ============================================
     HELPERS
     ============================================ */
  function debounce(fn, delay) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  function updateRefreshTime() {
    const el = document.getElementById('last-refresh');
    if (!el || !state.lastRefresh) return;
    el.textContent = state.lastRefresh.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  /* ============================================
     START
     ============================================ */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();