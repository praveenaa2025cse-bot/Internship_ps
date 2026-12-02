// ============================================================
// auth.js — Authentication: register, login, logout, session
// ============================================================

const SESSION_KEY = 'mvc_session';

const Auth = {
  // Returns the currently logged-in user object or null
  getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch { return null; }
  },

  // Save a user to session (strip password before storing)
  setSession(user) {
    const { password, ...safeUser } = user;
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
  },

  clearSession() {
    localStorage.removeItem(SESSION_KEY);
  },

  // Register a new user
  register({ name, email, password, role }) {
    if (!name || !email || !password || !role)
      return { ok: false, msg: 'All fields are required.' };
    if (password.length < 4)
      return { ok: false, msg: 'Password must be at least 4 characters.' };

    const existing = Users.query(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing.length > 0)
      return { ok: false, msg: 'An account with this email already exists.' };

    const user = Users.add({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      skills: [],
      interests: [],
      availability: { days: [], timeSlot: '' },
      location: '',
      points: 0,
      hours: 0,
      badgeIds: [],
      tasksCompleted: 0,
      createdAt: new Date().toISOString(),
    });

    this.setSession(user);
    return { ok: true, user };
  },

  // Login with email + password
  login(email, password) {
    if (!email || !password)
      return { ok: false, msg: 'Email and password are required.' };

    const user = Users.query(
      u => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password
    )[0];

    if (!user)
      return { ok: false, msg: 'Invalid email or password.' };

    this.setSession(user);
    return { ok: true, user };
  },

  logout() {
    this.clearSession();
  },

  // Reload fresh user data from DB (session may be stale after updates)
  refreshSession() {
    const s = this.getSession();
    if (!s) return null;
    const fresh = Users.getById(s.id);
    if (fresh) this.setSession(fresh);
    return fresh;
  },

  // Helper: check if the logged-in user has a certain role
  hasRole(role) {
    const s = this.getSession();
    return s && s.role === role;
  },
};

