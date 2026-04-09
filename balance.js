/* ============================================
   TRIBUNA - Balance & User Management
   Uses localStorage for persistence
   Firebase Auth for login
   ============================================ */

const Balance = (() => {
  const STORAGE_KEY = 'tribuna_users';
  const SESSION_KEY = 'tribuna_session';
  const INITIAL_BALANCE = 500; // Welcome bonus Bs 500

  let currentUser = null;
  let users = {};

  /* ---- Init ---- */
  function init() {
    loadUsers();
    loadSession();
    renderBalanceUI();
  }

  /* ---- Load users from storage ---- */
  function loadUsers() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      users = saved ? JSON.parse(saved) : {};
    } catch (e) {
      users = {};
    }
  }

  /* ---- Save users ---- */
  function saveUsers() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    } catch (e) {
      console.warn('Could not save users:', e);
    }
  }

  /* ---- Load session ---- */
  function loadSession() {
    try {
      const session = localStorage.getItem(SESSION_KEY);
      if (session) {
        const parsed = JSON.parse(session);
        if (parsed && parsed.email && users[parsed.email]) {
          currentUser = parsed;
          console.log('[Balance] Session restored:', parsed.email);
        }
      }
    } catch (e) {
      currentUser = null;
    }
  }

  /* ---- Save session ---- */
  function saveSession(user) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } catch (e) {}
  }

  /* ---- Register user ---- */
  function register(email, password, name) {
    if (!email || !password || !name) return { success: false, error: 'Todos los campos son requeridos' };
    if (password.length < 6) return { success: false, error: 'La contraseña debe tener al menos 6 caracteres' };
    if (users[email]) return { success: false, error: 'Este email ya está registrado' };

    const user = {
      uid: `user_${Date.now()}`,
      email,
      name,
      passwordHash: btoa(password), // Simple encoding (not for production)
      balance: INITIAL_BALANCE,
      role: 'user',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    };

    users[email] = user;
    saveUsers();

    currentUser = { uid: user.uid, email, name, role: 'user' };
    saveSession(currentUser);

    renderBalanceUI();
    document.dispatchEvent(new CustomEvent('tribuna:user_logged_in', { detail: currentUser }));

    return { success: true, user: currentUser };
  }

  /* ---- Login ---- */
  function login(email, password) {
    // Admin check
    if (email === 'admin2026@tribuna.com' && password === '1267admin') {
      const adminUser = {
        uid: 'admin_001',
        email: 'admin2026@tribuna.com',
        name: 'Admin TRIBUNA',
        role: 'admin',
        balance: 999999
      };
      if (!users[email]) {
        users[email] = { ...adminUser, passwordHash: btoa(password), createdAt: new Date().toISOString() };
        saveUsers();
      }
      currentUser = adminUser;
      saveSession(currentUser);
      renderBalanceUI();
      document.dispatchEvent(new CustomEvent('tribuna:user_logged_in', { detail: currentUser }));
      return { success: true, user: currentUser };
    }

    const user = users[email];
    if (!user) return { success: false, error: 'Email no registrado' };
    if (user.passwordHash !== btoa(password)) return { success: false, error: 'Contraseña incorrecta' };

    users[email].lastLogin = new Date().toISOString();
    saveUsers();

    currentUser = { uid: user.uid, email, name: user.name, role: user.role || 'user' };
    saveSession(currentUser);

    renderBalanceUI();
    document.dispatchEvent(new CustomEvent('tribuna:user_logged_in', { detail: currentUser }));

    return { success: true, user: currentUser };
  }

  /* ---- Logout ---- */
  function logout() {
    currentUser = null;
    localStorage.removeItem(SESSION_KEY);
    renderBalanceUI();
    document.dispatchEvent(new CustomEvent('tribuna:user_logged_out'));
  }

  /* ---- Get balance ---- */
  function getBalance() {
    if (!currentUser) return 0;
    return users[currentUser.email]?.balance || 0;
  }

  /* ---- Deduct from balance ---- */
  function deduct(amount) {
    if (!currentUser) return false;
    const bal = getBalance();
    if (amount > bal) return false;
    users[currentUser.email].balance = Math.round((bal - amount) * 100) / 100;
    saveUsers();
    renderBalanceUI();
    return true;
  }

  /* ---- Add to balance ---- */
  function add(amount) {
    if (!currentUser) return false;
    const bal = getBalance();
    users[currentUser.email].balance = Math.round((bal + amount) * 100) / 100;
    saveUsers();
    renderBalanceUI();
    return true;
  }

  /* ---- Admin: set balance for user ---- */
  function adminSetBalance(email, amount) {
    if (!currentUser || currentUser.role !== 'admin') return false;
    if (!users[email]) return false;
    users[email].balance = parseFloat(amount);
    saveUsers();
    return true;
  }

  /* ---- Admin: add balance for user ---- */
  function adminAddBalance(email, amount) {
    if (!currentUser || currentUser.role !== 'admin') return false;
    if (!users[email]) return false;
    users[email].balance = Math.round((users[email].balance + parseFloat(amount)) * 100) / 100;
    saveUsers();
    return true;
  }

  /* ---- Get all users (admin) ---- */
  function getAllUsers() {
    if (!currentUser || currentUser.role !== 'admin') return [];
    return Object.values(users).map(u => ({
      uid: u.uid,
      email: u.email,
      name: u.name,
      balance: u.balance,
      role: u.role,
      createdAt: u.createdAt,
      lastLogin: u.lastLogin
    }));
  }

  /* ---- Render balance in header ---- */
  function renderBalanceUI() {
    const balanceDisplay = document.getElementById('header-balance');
    const balanceAmount = document.getElementById('balance-amount');
    const btnLogin = document.getElementById('btn-header-login');
    const btnRegister = document.getElementById('btn-header-register');
    const btnLogout = document.getElementById('btn-header-logout');
    const userNameEl = document.getElementById('header-username');

    if (currentUser) {
      const bal = getBalance();
      if (balanceDisplay) balanceDisplay.classList.add('show');
      if (balanceAmount) balanceAmount.textContent = `Bs ${bal.toFixed(2)}`;
      if (userNameEl) userNameEl.textContent = currentUser.name || currentUser.email;
      if (btnLogin) btnLogin.style.display = 'none';
      if (btnRegister) btnRegister.style.display = 'none';
      if (btnLogout) btnLogout.style.display = 'inline-flex';
    } else {
      if (balanceDisplay) balanceDisplay.classList.remove('show');
      if (btnLogin) btnLogin.style.display = 'inline-flex';
      if (btnRegister) btnRegister.style.display = 'inline-flex';
      if (btnLogout) btnLogout.style.display = 'none';
    }
  }

  /* ---- Public ---- */
  return {
    init,
    register,
    login,
    logout,
    getBalance,
    deduct,
    add,
    adminSetBalance,
    adminAddBalance,
    getAllUsers,
    getCurrentUser: () => currentUser,
    isAdmin: () => currentUser?.role === 'admin',
    isLoggedIn: () => !!currentUser,
    renderBalanceUI
  };
})();