// ============================================================
// app.js — Main router, navbar, view rendering, init
// All views are rendered as innerHTML into #app-content.
// Hash-based routing: #home, #login, #register, #vol-dashboard, etc.
// ============================================================

// ── Toast notifications ─────────────────────────────────────
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️', reward: '🎉', warning: '⚠️' };
  toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('show'); }, 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

// ── Navbar builder ───────────────────────────────────────────
function buildNavbar() {
  const session = Auth.getSession();
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  const unread = session
    ? Notifications.query(n => n.userId === session.id && !n.read).length
    : 0;

  const bell = unread > 0
    ? `<a href="#notifications" class="nav-link nav-bell">🔔 <span class="badge-count">${unread}</span></a>`
    : '';

  if (!session) {
    nav.innerHTML = `
      <a href="#home" class="nav-brand"><span class="brand-mark">MV</span><span>Micro-Volunteer</span></a>
      <button class="hamburger" id="hamburger-btn" aria-label="Toggle menu" aria-expanded="false">☰</button>
      <div class="nav-links" id="nav-links-menu">
        <a href="#home" class="nav-link">Home</a>
        <a href="#login" class="nav-link btn-nav-primary">Login</a>
        <a href="#register" class="nav-link btn-nav-secondary">Register</a>
      </div>`;
    document.getElementById('hamburger-btn')?.addEventListener('click', () => {
      const menu = document.getElementById('nav-links-menu');
      menu?.classList.toggle('open');
      document.getElementById('hamburger-btn')?.setAttribute(
        'aria-expanded',
        menu?.classList.contains('open') ? 'true' : 'false'
      );
    });
    return;
  }

  let links = '';
  if (session.role === 'volunteer') {
    links = `
      <a href="#vol-dashboard" class="nav-link">Dashboard</a>
      <a href="#profile" class="nav-link">Profile</a>
      <a href="#recommended" class="nav-link">Recommended</a>
      <a href="#browse" class="nav-link">Browse Tasks</a>
      <a href="#my-applications" class="nav-link">My Applications</a>
      <a href="#my-impact" class="nav-link">My Impact</a>`;
  } else if (session.role === 'organizer') {
    links = `
      <a href="#org-dashboard" class="nav-link">Dashboard</a>
      <a href="#create-task" class="nav-link">Create Task</a>
      <a href="#my-tasks" class="nav-link">My Tasks</a>
      <a href="#applicants" class="nav-link">Applicants</a>
      <a href="#verify" class="nav-link">Verify</a>`;
  } else if (session.role === 'admin') {
    links = `
      <a href="#admin-dashboard" class="nav-link">Dashboard</a>
      <a href="#manage-users" class="nav-link">Manage Users</a>
      <a href="#manage-tasks" class="nav-link">Manage Tasks</a>`;
  }

  nav.innerHTML = `
    <a href="#home" class="nav-brand"><span class="brand-mark">MV</span><span>Micro-Volunteer</span></a>
    <button class="hamburger" id="hamburger-btn" aria-label="Toggle menu">☰</button>
    <div class="nav-links" id="nav-links-menu">
      ${links}
      ${bell}
      <span class="nav-user">👤 ${session.name}</span>
      <a href="#" id="logout-btn" class="nav-link nav-logout">Logout</a>
    </div>`;

  document.getElementById('logout-btn')?.addEventListener('click', e => {
    e.preventDefault();
    Auth.logout();
    showToast('Logged out successfully.', 'info');
    navigate('home');
  });

  document.getElementById('hamburger-btn')?.addEventListener('click', () => {
    document.getElementById('nav-links-menu')?.classList.toggle('open');
  });
}

// ── Router ───────────────────────────────────────────────────
const ROUTES = {
  // Public
  'home':            renderHome,
  'login':           renderLogin,
  'register':        renderRegister,
  // Volunteer
  'vol-dashboard':   renderVolDashboard,
  'profile':         renderProfile,
  'recommended':     renderRecommended,
  'browse':          renderBrowse,
  'my-applications': renderMyApplications,
  'my-impact':       renderMyImpact,
  // Organizer
  'org-dashboard':   renderOrgDashboard,
  'create-task':     renderCreateTask,
  'my-tasks':        renderMyTasks,
  'applicants':      renderApplicants,
  'verify':          renderVerify,
  // Admin
  'admin-dashboard': renderAdminDashboard,
  'manage-users':    renderManageUsers,
  'manage-tasks':    renderManageTasks,
  // Shared
  'notifications':   renderNotifications,
};

function navigate(route) {
  window.location.hash = '#' + route;
}

function handleRoute() {
  const hash = window.location.hash.slice(1) || 'home';
  const session = Auth.getSession();

  // Auth guards
  const volunteerRoutes = ['vol-dashboard','profile','recommended','browse','my-applications','my-impact'];
  const organizerRoutes = ['org-dashboard','create-task','my-tasks','applicants','verify'];
  const adminRoutes     = ['admin-dashboard','manage-users','manage-tasks'];

  if (volunteerRoutes.includes(hash) && (!session || session.role !== 'volunteer')) {
    navigate('login'); return;
  }
  if (organizerRoutes.includes(hash) && (!session || session.role !== 'organizer')) {
    navigate('login'); return;
  }
  if (adminRoutes.includes(hash) && (!session || session.role !== 'admin')) {
    navigate('login'); return;
  }
  if ((hash === 'login' || hash === 'register') && session) {
    navigate(defaultRoute(session.role)); return;
  }

  buildNavbar();
  const renderer = ROUTES[hash];
  if (renderer) renderer();
  else renderHome();

  // Scroll to top
  window.scrollTo(0, 0);
}

function defaultRoute(role) {
  if (role === 'volunteer') return 'vol-dashboard';
  if (role === 'organizer') return 'org-dashboard';
  if (role === 'admin')     return 'admin-dashboard';
  return 'home';
}

function setContent(html) {
  document.getElementById('app-content').innerHTML = html;
}

// ── Helpers ──────────────────────────────────────────────────
function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function categoryIcon(cat) {
  const m = { Education: '📚', Environment: '🌿', Health: '❤️‍🩹', Community: '🏘️', Tech: '💻' };
  return m[cat] || '📌';
}

function statusClass(status) {
  const m = { Published: 'status-published', Closed: 'status-closed', Completed: 'status-completed',
              Pending: 'status-pending', Accepted: 'status-accepted', Rejected: 'status-rejected',
              Verified: 'status-verified' };
  return m[status] || '';
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

function matchBadgeColor(score) {
  if (score >= 75) return 'match-high';
  if (score >= 50) return 'match-mid';
  return 'match-low';
}

// ── Task card HTML ────────────────────────────────────────────
function taskCardHTML(task, { score, applied, applyBtn } = {}) {
  const filled = task.slotsFilled || 0;
  const total  = task.slots || 0;
  const full   = filled >= total;
  const pct    = Math.round((filled / (total || 1)) * 100);

  const matchBadge = score !== undefined
    ? `<span class="match-badge ${matchBadgeColor(score)}">${score}% match</span>`
    : '';

  const applyButton = applyBtn
    ? (applied
        ? `<button class="btn btn-secondary" disabled>✔ Applied</button>`
        : (full
            ? `<button class="btn btn-secondary" disabled>Slots Full</button>`
            : `<button class="btn btn-primary apply-btn" data-id="${task.id}">Apply Now</button>`))
    : '';

  return `
  <div class="task-card cat-${task.category.toLowerCase()}">
    <div class="task-card-header">
      <span class="task-category">${categoryIcon(task.category)} ${escHtml(task.category)}</span>
      ${matchBadge}
      <span class="task-status ${statusClass(task.status)}">${task.status}</span>
    </div>
    <h3 class="task-title">${escHtml(task.title)}</h3>
    <p class="task-desc">${escHtml(task.description)}</p>
    <div class="task-meta">
      <span>⏱ ${task.duration} min</span>
      <span>📍 ${escHtml(task.location)}</span>
      <span>📅 ${task.date} ${task.time}</span>
      <span>👥 ${filled}/${total} slots</span>
    </div>
    ${task.requiredSkills && task.requiredSkills.length > 0
      ? `<div class="task-skills">${task.requiredSkills.map(s => `<span class="skill-tag">${s}</span>`).join('')}</div>`
      : ''}
    <div class="slot-bar"><div class="slot-fill" style="width:${pct}%"></div></div>
    <div class="task-card-actions">${applyButton}</div>
  </div>`;
}

// ═══════════════════════════════════════════════════════════════
// VIEWS
// ═══════════════════════════════════════════════════════════════

// ── Home ──────────────────────────────────────────────────────
function renderHome() {
  setContent(`
  <section class="hero">
    <div class="hero-content">
      <div class="hero-kicker"><span></span> Small acts. Real impact.</div>
      <h1 class="hero-title">Make a difference<br><span>in a few spare hours.</span></h1>
      <p class="hero-sub">Discover short, meaningful volunteering tasks matched to your skills, interests, and schedule.</p>
      <div class="hero-actions">
        <a href="#register" class="btn btn-primary btn-lg">Start volunteering <span aria-hidden="true">→</span></a>
        <a href="#browse" class="btn btn-outline btn-lg">Explore opportunities</a>
      </div>
      <div class="hero-proof">
        <div class="proof-avatars"><span>AK</span><span>RM</span><span>JS</span></div>
        <p><strong>2,400+</strong> volunteers already helping</p>
      </div>
    </div>
    <div class="hero-visual" aria-label="Community impact preview">
      <div class="impact-card impact-card-main">
        <div class="impact-card-top">
          <span class="impact-category">🌿 Environment</span>
          <span class="impact-time">45 min</span>
        </div>
        <h3>Community garden cleanup</h3>
        <p>Chennai · Sunday, 9:00 AM</p>
        <div class="impact-card-footer">
          <div class="mini-faces"><span>R</span><span>A</span><span>+8</span></div>
          <strong>12 spots open</strong>
        </div>
      </div>
      <div class="impact-card impact-card-float">
        <span class="float-icon">🏆</span>
        <div><strong>150 pts</strong><small>earned this month</small></div>
      </div>
    </div>
  </section>

  <section class="how-it-works">
    <h2>How It Works</h2>
    <div class="steps-grid">
      <div class="step-card"><div class="step-num">1</div><div class="step-icon">📝</div><h3>Register</h3><p>Create an account as a volunteer or organizer in seconds.</p></div>
      <div class="step-card"><div class="step-num">2</div><div class="step-icon">🎯</div><h3>Get Matched</h3><p>Our engine matches you with tasks based on your skills & schedule.</p></div>
      <div class="step-card"><div class="step-num">3</div><div class="step-icon">🙋</div><h3>Apply & Do</h3><p>Apply, get approved, complete the task in 15–60 minutes.</p></div>
      <div class="step-card"><div class="step-num">4</div><div class="step-icon">🏆</div><h3>Earn Rewards</h3><p>Earn points, hours & badges. Track your community impact.</p></div>
    </div>
  </section>

  <section class="categories-section">
    <h2>Task Categories</h2>
    <div class="categories-grid">
      <div class="cat-pill cat-education">📚 Education</div>
      <div class="cat-pill cat-environment">🌿 Environment</div>
      <div class="cat-pill cat-health">❤️‍🩹 Health</div>
      <div class="cat-pill cat-community">🏘️ Community</div>
      <div class="cat-pill cat-tech">💻 Tech</div>
    </div>
  </section>

  <section class="cta-section">
    <h2>Ready to make a difference?</h2>
    <p>Join thousands of micro-volunteers changing communities one task at a time.</p>
    <a href="#register" class="btn btn-primary btn-lg">Join Now →</a>
  </section>`);
}

// ── Login ─────────────────────────────────────────────────────
function renderLogin() {
  setContent(`
  <div class="auth-wrapper">
    <div class="auth-card">
      <div class="auth-header">
        <h2>🔐 Welcome Back</h2>
        <p>Sign in to your account</p>
      </div>
      <div class="demo-credentials">
        <strong>🎭 Demo Credentials:</strong>
        <table>
          <tr><td>Admin</td><td><code>admin@mvc.com</code></td><td><code>admin123</code></td></tr>
          <tr><td>Organizer</td><td><code>organizer@mvc.com</code></td><td><code>org123</code></td></tr>
          <tr><td>Volunteer</td><td><code>volunteer@mvc.com</code></td><td><code>vol123</code></td></tr>
        </table>
      </div>
      <form id="login-form" novalidate>
        <div class="form-group">
          <label>📧 Email</label>
          <input type="email" id="login-email" placeholder="you@example.com" required>
        </div>
        <div class="form-group">
          <label>🔑 Password</label>
          <input type="password" id="login-password" placeholder="Your password" required>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Sign In</button>
      </form>
      <p class="auth-switch">Don't have an account? <a href="#register">Register here</a></p>
    </div>
  </div>`);

  document.getElementById('login-form').addEventListener('submit', e => {
    e.preventDefault();
    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const result   = Auth.login(email, password);
    if (!result.ok) { showToast(result.msg, 'error'); return; }
    showToast(`Welcome back, ${result.user.name}! 👋`, 'success');
    navigate(defaultRoute(result.user.role));
  });
}

// ── Register ──────────────────────────────────────────────────
function renderRegister() {
  setContent(`
  <div class="auth-wrapper">
    <div class="auth-card">
      <div class="auth-header">
        <h2>🌟 Create Account</h2>
        <p>Join the Micro-Volunteer community</p>
      </div>
      <form id="register-form" novalidate>
        <div class="form-group">
          <label>👤 Full Name</label>
          <input type="text" id="reg-name" placeholder="Your name" required>
        </div>
        <div class="form-group">
          <label>📧 Email</label>
          <input type="email" id="reg-email" placeholder="you@example.com" required>
        </div>
        <div class="form-group">
          <label>🔑 Password <small>(min. 4 characters)</small></label>
          <input type="password" id="reg-password" placeholder="Choose a password" required>
        </div>
        <div class="form-group">
          <label>🎭 Role</label>
          <select id="reg-role" required>
            <option value="">Select your role…</option>
            <option value="volunteer">🙋 Volunteer</option>
            <option value="organizer">📋 Organizer</option>
          </select>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Create Account</button>
      </form>
      <p class="auth-switch">Already have an account? <a href="#login">Sign in</a></p>
    </div>
  </div>`);

  document.getElementById('register-form').addEventListener('submit', e => {
    e.preventDefault();
    const result = Auth.register({
      name:     document.getElementById('reg-name').value.trim(),
      email:    document.getElementById('reg-email').value.trim(),
      password: document.getElementById('reg-password').value,
      role:     document.getElementById('reg-role').value,
    });
    if (!result.ok) { showToast(result.msg, 'error'); return; }
    showToast(`Account created! Welcome, ${result.user.name}! 🎉`, 'success');
    navigate(defaultRoute(result.user.role));
  });
}

// ── Volunteer Dashboard ───────────────────────────────────────
function renderVolDashboard() {
  const session = Auth.refreshSession();
  const apps    = ApplyManager.getForVolunteer(session.id);
  const accepted = apps.filter(a => a.status === 'Accepted').length;
  const pending  = apps.filter(a => a.status === 'Pending').length;
  const verified = apps.filter(a => a.status === 'Verified').length;
  const badges   = Rewards.getBadgesForUser(session);
  const unread   = Notifications.query(n => n.userId === session.id && !n.read);

  setContent(`
  <div class="dashboard-wrapper">
    <div class="dashboard-hero">
      <h1>👋 Welcome, ${escHtml(session.name)}!</h1>
      <p>Your volunteering journey — every minute matters.</p>
    </div>
    <div class="stats-grid">
      <div class="stat-card stat-blue">
        <div class="stat-icon">⭐</div>
        <div class="stat-value">${session.points || 0}</div>
        <div class="stat-label">Total Points</div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-icon">⏰</div>
        <div class="stat-value">${session.hours || 0}h</div>
        <div class="stat-label">Hours Volunteered</div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-icon">✅</div>
        <div class="stat-value">${session.tasksCompleted || 0}</div>
        <div class="stat-label">Tasks Completed</div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-icon">🏅</div>
        <div class="stat-value">${badges.length}</div>
        <div class="stat-label">Badges Earned</div>
      </div>
    </div>
    <div class="dashboard-cols">
      <div class="dash-col">
        <div class="dash-section">
          <h3>📊 Application Status</h3>
          <div class="mini-stats">
            <div class="mini-stat"><span>${apps.length}</span><label>Total</label></div>
            <div class="mini-stat"><span>${pending}</span><label>Pending</label></div>
            <div class="mini-stat"><span>${accepted}</span><label>Accepted</label></div>
            <div class="mini-stat"><span>${verified}</span><label>Verified</label></div>
          </div>
        </div>
        ${badges.length > 0 ? `
        <div class="dash-section">
          <h3>🏆 My Badges</h3>
          <div class="badges-row">
            ${badges.map(b => `<div class="badge-chip" title="${escHtml(b.description)}">${b.emoji} ${escHtml(b.name)}</div>`).join('')}
          </div>
        </div>` : ''}
      </div>
      <div class="dash-col">
        ${unread.length > 0 ? `
        <div class="dash-section notif-preview">
          <h3>🔔 New Notifications (${unread.length})</h3>
          ${unread.slice(0, 3).map(n => `<div class="notif-item notif-${n.type}">${n.message}</div>`).join('')}
          <a href="#notifications" class="btn btn-sm btn-outline" style="margin-top:8px">View All</a>
        </div>` : ''}
        <div class="dash-section">
          <h3>🚀 Quick Actions</h3>
          <div class="quick-actions">
            <a href="#recommended" class="btn btn-primary">🎯 View Matches</a>
            <a href="#browse" class="btn btn-outline">🔍 Browse Tasks</a>
            <a href="#my-applications" class="btn btn-outline">📋 My Applications</a>
            <a href="#my-impact" class="btn btn-outline">📊 My Impact</a>
          </div>
        </div>
      </div>
    </div>
  </div>`);
}

// ── Profile ───────────────────────────────────────────────────
function renderProfile() {
  const session = Auth.refreshSession();
  const days    = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const skills  = TaskManager.SKILLS_LIST;
  const interests = ['education','teaching','learning','environment','nature','gardening',
                     'outdoors','health','fitness','wellness','community','social','helping',
                     'tech','coding','technology','design'];

  const userSkills    = session.skills || [];
  const userInterests = session.interests || [];
  const userDays      = (session.availability || {}).days || [];
  const timeSlot      = (session.availability || {}).timeSlot || '';

  setContent(`
  <div class="page-wrapper">
    <h2>👤 My Profile</h2>
    <div class="profile-card">
      <div class="profile-header">
        <div class="profile-avatar">${session.name.charAt(0).toUpperCase()}</div>
        <div>
          <h3>${escHtml(session.name)}</h3>
          <p>${escHtml(session.email)} · <span class="role-badge">${session.role}</span></p>
        </div>
      </div>
      <form id="profile-form">
        <div class="form-section">
          <h4>🛠 Skills</h4>
          <div class="checkbox-grid">
            ${skills.map(s => `
              <label class="check-label">
                <input type="checkbox" name="skill" value="${s}" ${userSkills.includes(s) ? 'checked' : ''}>
                ${s}
              </label>`).join('')}
          </div>
        </div>
        <div class="form-section">
          <h4>❤️ Interests</h4>
          <div class="checkbox-grid">
            ${interests.map(i => `
              <label class="check-label">
                <input type="checkbox" name="interest" value="${i}" ${userInterests.includes(i) ? 'checked' : ''}>
                ${i}
              </label>`).join('')}
          </div>
        </div>
        <div class="form-section">
          <h4>📅 Availability</h4>
          <div class="form-row">
            <div class="form-group">
              <label>Available Days</label>
              <div class="checkbox-grid">
                ${days.map(d => `
                  <label class="check-label">
                    <input type="checkbox" name="day" value="${d}" ${userDays.includes(d) ? 'checked' : ''}>
                    ${d}
                  </label>`).join('')}
              </div>
            </div>
            <div class="form-group">
              <label>Preferred Time</label>
              <select id="profile-timeslot">
                <option value="">Any time</option>
                <option value="morning"   ${timeSlot==='morning'   ? 'selected':''}>🌅 Morning (6am–12pm)</option>
                <option value="afternoon" ${timeSlot==='afternoon' ? 'selected':''}>☀️ Afternoon (12pm–6pm)</option>
                <option value="evening"   ${timeSlot==='evening'   ? 'selected':''}>🌙 Evening (6pm–10pm)</option>
              </select>
            </div>
          </div>
        </div>
        <div class="form-section">
          <h4>📍 Location</h4>
          <div class="form-group">
            <input type="text" id="profile-location" value="${escHtml(session.location || '')}" placeholder="Your city / area">
          </div>
        </div>
        <button type="submit" class="btn btn-primary">💾 Save Profile</button>
      </form>
    </div>
  </div>`);

  document.getElementById('profile-form').addEventListener('submit', e => {
    e.preventDefault();
    const skills    = [...document.querySelectorAll('input[name="skill"]:checked')].map(x => x.value);
    const interests = [...document.querySelectorAll('input[name="interest"]:checked')].map(x => x.value);
    const days      = [...document.querySelectorAll('input[name="day"]:checked')].map(x => x.value);
    const timeSlot  = document.getElementById('profile-timeslot').value;
    const location  = document.getElementById('profile-location').value.trim();

    Users.update(session.id, { skills, interests, availability: { days, timeSlot }, location });
    Auth.refreshSession();
    showToast('Profile updated successfully! 🎉', 'success');
  });
}

// ── Recommended Tasks ─────────────────────────────────────────
function renderRecommended() {
  const session = Auth.refreshSession();
  const matches = Matcher.recommend(session);

  const myApps = Applications.query(a => a.volunteerId === session.id).map(a => a.taskId);

  setContent(`
  <div class="page-wrapper">
    <h2>🎯 Recommended Tasks for You</h2>
    <p class="page-sub">Sorted by compatibility with your skills, interests & schedule.</p>
    ${matches.length === 0
      ? `<div class="empty-state">😕 No recommendations yet. <a href="#profile">Complete your profile</a> to get matched!</div>`
      : `<div class="tasks-grid">
           ${matches.map(({ task, score }) =>
             taskCardHTML(task, { score, applied: myApps.includes(task.id), applyBtn: true })
           ).join('')}
         </div>`}
  </div>`);

  document.querySelectorAll('.apply-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const result = ApplyManager.apply(btn.dataset.id);
      if (!result.ok) { showToast(result.msg, 'error'); return; }
      showToast('Application submitted! 🎉', 'success');
      renderRecommended();
    });
  });
}

// ── Browse Tasks ──────────────────────────────────────────────
function renderBrowse() {
  const session = Auth.getSession();
  const myApps  = session ? Applications.query(a => a.volunteerId === session.id).map(a => a.taskId) : [];

  function doRender(filters = {}) {
    const tasks   = TaskManager.filter(filters).filter(t => t.status === 'Published' || t.status === 'Closed');
    const content = document.getElementById('browse-results');
    if (!content) return;
    if (tasks.length === 0) {
      content.innerHTML = '<div class="empty-state">🔍 No tasks match your filters.</div>';
      return;
    }
    content.innerHTML = `<div class="tasks-grid">${tasks.map(t =>
      taskCardHTML(t, { applied: myApps.includes(t.id), applyBtn: !!session && session.role === 'volunteer' })
    ).join('')}</div>`;

    content.querySelectorAll('.apply-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const result = ApplyManager.apply(btn.dataset.id);
        if (!result.ok) { showToast(result.msg, 'error'); return; }
        showToast('Application submitted! 🎉', 'success');
        doRender(getCurrentFilters());
      });
    });
  }

  function getCurrentFilters() {
    return {
      search:   document.getElementById('search-box')?.value || '',
      category: document.getElementById('filter-category')?.value || '',
      duration: document.getElementById('filter-duration')?.value || '',
      skill:    document.getElementById('filter-skill')?.value || '',
    };
  }

  setContent(`
  <div class="page-wrapper">
    <h2>🔍 Browse All Tasks</h2>
    <div class="filter-bar">
      <input type="text" id="search-box" placeholder="🔍 Search tasks…" class="filter-input">
      <select id="filter-category" class="filter-select">
        <option value="">All Categories</option>
        ${TaskManager.CATEGORIES.map(c => `<option value="${c}">${categoryIcon(c)} ${c}</option>`).join('')}
      </select>
      <select id="filter-duration" class="filter-select">
        <option value="">Any Duration</option>
        <option value="15-15">15 min</option>
        <option value="30-30">30 min</option>
        <option value="45-45">45 min</option>
        <option value="60-60">60 min</option>
        <option value="15-30">15–30 min</option>
        <option value="30-60">30–60 min</option>
      </select>
      <select id="filter-skill" class="filter-select">
        <option value="">Any Skill</option>
        ${TaskManager.SKILLS_LIST.map(s => `<option value="${s}">${s}</option>`).join('')}
      </select>
      <button id="filter-btn" class="btn btn-primary">Filter</button>
      <button id="clear-btn" class="btn btn-outline">Clear</button>
    </div>
    <div id="browse-results"></div>
  </div>`);

  doRender();

  document.getElementById('filter-btn').addEventListener('click', () => doRender(getCurrentFilters()));
  document.getElementById('clear-btn').addEventListener('click', () => {
    ['search-box','filter-category','filter-duration','filter-skill'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    doRender();
  });
  document.getElementById('search-box').addEventListener('input', () => doRender(getCurrentFilters()));
}

// ── My Applications ───────────────────────────────────────────
function renderMyApplications() {
  const session = Auth.refreshSession();
  const apps    = ApplyManager.getForVolunteer(session.id);

  const rows = apps.map(app => {
    const task = Tasks.getById(app.taskId) || {};
    const canComplete = app.status === 'Accepted';
    const canNothing  = ['Pending','Rejected','Completed','Verified'].includes(app.status);
    return `
    <div class="app-card">
      <div class="app-card-header">
        <h4>${escHtml(task.title || 'Task removed')}</h4>
        <span class="status-badge ${statusClass(app.status)}">${app.status}</span>
      </div>
      <div class="app-meta">
        <span>${categoryIcon(task.category)} ${escHtml(task.category || '')}</span>
        <span>⏱ ${task.duration || '?'} min</span>
        <span>📅 ${task.date || ''}</span>
        <span>Applied: ${formatDate(app.appliedAt)}</span>
      </div>
      ${canComplete
        ? `<button class="btn btn-primary complete-btn" data-id="${app.id}">✅ Mark as Completed</button>`
        : ''}
      ${app.status === 'Verified' ? `<div class="verified-note">🌟 Verified! Rewards earned.</div>` : ''}
    </div>`;
  }).join('');

  setContent(`
  <div class="page-wrapper">
    <h2>📋 My Applications</h2>
    ${apps.length === 0
      ? `<div class="empty-state">No applications yet. <a href="#browse">Browse tasks</a> to get started!</div>`
      : rows}
  </div>`);

  document.querySelectorAll('.complete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const result = ApplyManager.markComplete(btn.dataset.id);
      if (!result.ok) { showToast(result.msg, 'error'); return; }
      showToast('Task marked as completed! Waiting for organizer verification. 🎯', 'success');
      renderMyApplications();
    });
  });
}

// ── My Impact ─────────────────────────────────────────────────
function renderMyImpact() {
  const session = Auth.refreshSession();
  const stats   = Dashboard.getVolunteerStats(session.id);

  setContent(`
  <div class="page-wrapper">
    <h2>📊 My Impact</h2>
    <div class="stats-grid">
      <div class="stat-card stat-blue">
        <div class="stat-icon">⭐</div>
        <div class="stat-value">${stats.points}</div>
        <div class="stat-label">Total Points</div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-icon">⏰</div>
        <div class="stat-value">${stats.hours}h</div>
        <div class="stat-label">Hours Volunteered</div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-icon">✅</div>
        <div class="stat-value">${stats.tasksCompleted}</div>
        <div class="stat-label">Tasks Completed</div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-icon">📋</div>
        <div class="stat-value">${stats.totalApplications}</div>
        <div class="stat-label">Total Applications</div>
      </div>
    </div>
    <div class="impact-cols">
      <div class="impact-section">
        <h3>🏆 My Badges</h3>
        ${stats.badges.length === 0
          ? `<div class="empty-state small">Complete tasks to earn badges!</div>`
          : `<div class="badges-grid">
              ${stats.badges.map(b => `
                <div class="badge-card">
                  <div class="badge-emoji">${b.emoji}</div>
                  <div class="badge-name">${escHtml(b.name)}</div>
                  <div class="badge-desc">${escHtml(b.description)}</div>
                </div>`).join('')}
             </div>`}
      </div>
      <div class="impact-section">
        <h3>📈 Tasks by Category</h3>
        ${Object.keys(stats.categoryData).length === 0
          ? `<div class="empty-state small">No verified tasks yet.</div>`
          : `<canvas id="impact-chart" width="340" height="200"></canvas>`}
      </div>
    </div>
    <div class="impact-section next-badges">
      <h3>🎯 Next Badges to Earn</h3>
      <div class="next-badges-grid">
        ${renderNextBadges(stats)}
      </div>
    </div>
  </div>`);

  if (Object.keys(stats.categoryData).length > 0) {
    Dashboard.drawBarChart('impact-chart', stats.categoryData);
  }
}

function renderNextBadges(stats) {
  const all   = BadgesDB.getAll();
  const session = Auth.getSession();
  const user  = Users.getById(session.id);
  return all.map(b => {
    const earned = (user.badgeIds || []).includes(b.id);
    return `
    <div class="next-badge ${earned ? 'earned' : 'unearned'}">
      <span class="nb-emoji">${b.emoji}</span>
      <span class="nb-name">${escHtml(b.name)}</span>
      ${earned ? '<span class="nb-status earned-label">✅ Earned</span>' : '<span class="nb-status">🔒 Locked</span>'}
      <span class="nb-desc">${escHtml(b.description)}</span>
    </div>`;
  }).join('');
}

// ── Organizer Dashboard ───────────────────────────────────────
function renderOrgDashboard() {
  const session = Auth.refreshSession();
  const myTasks = TaskManager.getByOrganizer(session.id);
  const myApps  = myTasks.flatMap(t => ApplyManager.getForTask(t.id));
  const pending  = myApps.filter(a => a.status === 'Pending').length;
  const toVerify = myApps.filter(a => a.status === 'Completed').length;
  const unread   = Notifications.query(n => n.userId === session.id && !n.read);

  setContent(`
  <div class="dashboard-wrapper">
    <div class="dashboard-hero">
      <h1>📋 Organizer Dashboard</h1>
      <p>Welcome, ${escHtml(session.name)}! Manage your tasks and volunteers.</p>
    </div>
    <div class="stats-grid">
      <div class="stat-card stat-blue">
        <div class="stat-icon">📌</div>
        <div class="stat-value">${myTasks.length}</div>
        <div class="stat-label">My Tasks</div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-icon">📋</div>
        <div class="stat-value">${myApps.length}</div>
        <div class="stat-label">Total Applications</div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-icon">⏳</div>
        <div class="stat-value">${pending}</div>
        <div class="stat-label">Pending Review</div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-icon">✔</div>
        <div class="stat-value">${toVerify}</div>
        <div class="stat-label">Awaiting Verification</div>
      </div>
    </div>
    <div class="dashboard-cols">
      <div class="dash-col">
        ${unread.length > 0 ? `
        <div class="dash-section">
          <h3>🔔 Notifications (${unread.length})</h3>
          ${unread.slice(0, 3).map(n => `<div class="notif-item notif-${n.type}">${n.message}</div>`).join('')}
          <a href="#notifications" class="btn btn-sm btn-outline" style="margin-top:8px">View All</a>
        </div>` : ''}
      </div>
      <div class="dash-col">
        <div class="dash-section">
          <h3>⚡ Quick Actions</h3>
          <div class="quick-actions">
            <a href="#create-task" class="btn btn-primary">➕ Create Task</a>
            <a href="#my-tasks" class="btn btn-outline">📝 My Tasks</a>
            <a href="#applicants" class="btn btn-outline">👥 Applicants</a>
            <a href="#verify" class="btn btn-outline">✅ Verify</a>
          </div>
        </div>
      </div>
    </div>
  </div>`);
}

// ── Create Task ───────────────────────────────────────────────
function renderCreateTask(editTask = null) {
  const t = editTask || {};
  const editing = !!editTask;
  const userSkills = TaskManager.SKILLS_LIST;

  setContent(`
  <div class="page-wrapper">
    <h2>${editing ? '✏️ Edit Task' : '➕ Create New Task'}</h2>
    <div class="form-card">
      <form id="task-form">
        <div class="form-row">
          <div class="form-group flex-2">
            <label>📌 Task Title *</label>
            <input type="text" id="t-title" value="${escHtml(t.title || '')}" placeholder="e.g. Teach Coding Basics" required>
          </div>
          <div class="form-group">
            <label>📂 Category *</label>
            <select id="t-category" required>
              <option value="">Select…</option>
              ${TaskManager.CATEGORIES.map(c => `<option value="${c}" ${t.category===c?'selected':''}>${categoryIcon(c)} ${c}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>📝 Description *</label>
          <textarea id="t-desc" rows="3" placeholder="What will volunteers do?" required>${escHtml(t.description || '')}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>⏱ Duration (15–60 min) *</label>
            <input type="number" id="t-duration" min="15" max="60" step="15" value="${t.duration || 30}" required>
          </div>
          <div class="form-group">
            <label>👥 Available Slots *</label>
            <input type="number" id="t-slots" min="1" value="${t.slots || 1}" required>
          </div>
          <div class="form-group">
            <label>📍 Location *</label>
            <input type="text" id="t-location" value="${escHtml(t.location || '')}" placeholder="e.g. Downtown" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>📅 Date *</label>
            <input type="date" id="t-date" value="${t.date || ''}" required>
          </div>
          <div class="form-group">
            <label>🕐 Time *</label>
            <input type="time" id="t-time" value="${t.time || ''}" required>
          </div>
        </div>
        <div class="form-group">
          <label>🛠 Required Skills</label>
          <div class="checkbox-grid">
            ${userSkills.map(s => `
              <label class="check-label">
                <input type="checkbox" name="req-skill" value="${s}" ${(t.requiredSkills||[]).includes(s)?'checked':''}>
                ${s}
              </label>`).join('')}
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">${editing ? '💾 Update Task' : '🚀 Publish Task'}</button>
          <a href="#my-tasks" class="btn btn-outline">Cancel</a>
        </div>
      </form>
    </div>
  </div>`);

  document.getElementById('task-form').addEventListener('submit', e => {
    e.preventDefault();
    const data = {
      title:         document.getElementById('t-title').value.trim(),
      description:   document.getElementById('t-desc').value.trim(),
      duration:      document.getElementById('t-duration').value,
      category:      document.getElementById('t-category').value,
      requiredSkills:[...document.querySelectorAll('input[name="req-skill"]:checked')].map(x => x.value),
      slots:         document.getElementById('t-slots').value,
      location:      document.getElementById('t-location').value.trim(),
      date:          document.getElementById('t-date').value,
      time:          document.getElementById('t-time').value,
    };
    let result;
    if (editing) {
      result = TaskManager.update(editTask.id, data);
    } else {
      result = TaskManager.create(data);
    }
    if (!result.ok) { showToast(result.msg, 'error'); return; }
    showToast(editing ? 'Task updated! ✅' : 'Task published! 🎉', 'success');
    navigate('my-tasks');
  });
}

// ── My Tasks (organizer) ──────────────────────────────────────
function renderMyTasks() {
  const session = Auth.refreshSession();
  const myTasks = TaskManager.getByOrganizer(session.id);

  setContent(`
  <div class="page-wrapper">
    <h2>📝 My Tasks</h2>
    <a href="#create-task" class="btn btn-primary" style="margin-bottom:1rem">➕ Create New Task</a>
    ${myTasks.length === 0
      ? `<div class="empty-state">No tasks yet. <a href="#create-task">Create your first task!</a></div>`
      : `<div class="tasks-grid">
          ${myTasks.map(task => {
            const apps = ApplyManager.getForTask(task.id);
            return `
            <div class="task-card cat-${task.category.toLowerCase()}">
              <div class="task-card-header">
                <span class="task-category">${categoryIcon(task.category)} ${escHtml(task.category)}</span>
                <span class="task-status ${statusClass(task.status)}">${task.status}</span>
              </div>
              <h3 class="task-title">${escHtml(task.title)}</h3>
              <p class="task-desc">${escHtml(task.description)}</p>
              <div class="task-meta">
                <span>⏱ ${task.duration} min</span>
                <span>📍 ${escHtml(task.location)}</span>
                <span>📅 ${task.date}</span>
                <span>👥 ${task.slotsFilled}/${task.slots}</span>
                <span>📋 ${apps.length} applications</span>
              </div>
              <div class="task-card-actions">
                ${task.status === 'Published'
                  ? `<button class="btn btn-sm btn-outline edit-task-btn" data-id="${task.id}">✏️ Edit</button>
                     <button class="btn btn-sm btn-warning close-task-btn" data-id="${task.id}">🔒 Close</button>`
                  : ''}
                <button class="btn btn-sm btn-danger delete-task-btn" data-id="${task.id}">🗑️ Delete</button>
              </div>
            </div>`;
          }).join('')}
         </div>`}
  </div>`);

  document.querySelectorAll('.edit-task-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const task = Tasks.getById(btn.dataset.id);
      renderCreateTask(task);
    });
  });
  document.querySelectorAll('.close-task-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Close this task? No more applications will be accepted.')) return;
      const r = TaskManager.close(btn.dataset.id);
      if (!r.ok) showToast(r.msg, 'error');
      else { showToast('Task closed.', 'info'); renderMyTasks(); }
    });
  });
  document.querySelectorAll('.delete-task-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this task permanently?')) return;
      const r = TaskManager.delete(btn.dataset.id);
      if (!r.ok) showToast(r.msg, 'error');
      else { showToast('Task deleted.', 'info'); renderMyTasks(); }
    });
  });
}

// ── Applicants (organizer) ────────────────────────────────────
function renderApplicants() {
  const session = Auth.refreshSession();
  const myTasks = TaskManager.getByOrganizer(session.id);

  const rows = myTasks.map(task => {
    const apps = ApplyManager.getForTask(task.id).filter(a => ['Pending','Accepted','Rejected'].includes(a.status));
    if (apps.length === 0) return '';
    return `
    <div class="applicant-task-block">
      <h3>${escHtml(task.title)} <span class="task-status ${statusClass(task.status)}">${task.status}</span></h3>
      <p class="task-meta-sm">📅 ${task.date} · 👥 ${task.slotsFilled}/${task.slots} slots filled</p>
      <table class="applicant-table">
        <thead><tr><th>Volunteer</th><th>Applied</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${apps.map(app => `
          <tr>
            <td>${escHtml(app.volunteerName)}</td>
            <td>${formatDate(app.appliedAt)}</td>
            <td><span class="status-badge ${statusClass(app.status)}">${app.status}</span></td>
            <td>
              ${app.status === 'Pending'
                ? `<button class="btn btn-sm btn-primary approve-btn" data-id="${app.id}">✅ Approve</button>
                   <button class="btn btn-sm btn-danger reject-btn"  data-id="${app.id}">❌ Reject</button>`
                : '—'}
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  }).join('');

  setContent(`
  <div class="page-wrapper">
    <h2>👥 Applicants</h2>
    ${rows || '<div class="empty-state">No pending applications for your tasks.</div>'}
  </div>`);

  document.querySelectorAll('.approve-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = ApplyManager.approve(btn.dataset.id);
      if (!r.ok) showToast(r.msg, 'error');
      else { showToast('Volunteer approved! ✅', 'success'); renderApplicants(); }
    });
  });
  document.querySelectorAll('.reject-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = ApplyManager.reject(btn.dataset.id);
      if (!r.ok) showToast(r.msg, 'error');
      else { showToast('Application rejected.', 'info'); renderApplicants(); }
    });
  });
}

// ── Verify Completion ─────────────────────────────────────────
function renderVerify() {
  const session = Auth.refreshSession();
  const myTasks = TaskManager.getByOrganizer(session.id);

  const rows = myTasks.map(task => {
    const apps = ApplyManager.getForTask(task.id).filter(a => a.status === 'Completed');
    if (apps.length === 0) return '';
    return `
    <div class="applicant-task-block">
      <h3>${escHtml(task.title)}</h3>
      <table class="applicant-table">
        <thead><tr><th>Volunteer</th><th>Completed</th><th>Action</th></tr></thead>
        <tbody>
          ${apps.map(app => `
          <tr>
            <td>${escHtml(app.volunteerName)}</td>
            <td>${formatDate(app.completedAt)}</td>
            <td><button class="btn btn-sm btn-primary verify-btn" data-id="${app.id}">✅ Verify & Award</button></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  }).join('');

  setContent(`
  <div class="page-wrapper">
    <h2>✅ Verify Completions</h2>
    ${rows || '<div class="empty-state">No completions awaiting verification.</div>'}
  </div>`);

  document.querySelectorAll('.verify-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = ApplyManager.verify(btn.dataset.id);
      if (!r.ok) showToast(r.msg, 'error');
      else { showToast('Completion verified! Rewards sent to volunteer. 🏆', 'success'); renderVerify(); }
    });
  });
}

// ── Admin Dashboard ───────────────────────────────────────────
function renderAdminDashboard() {
  const stats = Dashboard.getAdminStats();

  setContent(`
  <div class="dashboard-wrapper">
    <div class="dashboard-hero">
      <h1>🛡️ Admin Dashboard</h1>
      <p>Platform-wide statistics and management.</p>
    </div>
    <div class="stats-grid">
      <div class="stat-card stat-blue">
        <div class="stat-icon">👥</div>
        <div class="stat-value">${stats.totalUsers}</div>
        <div class="stat-label">Total Users</div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-icon">📌</div>
        <div class="stat-value">${stats.totalTasks}</div>
        <div class="stat-label">Total Tasks</div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-icon">📋</div>
        <div class="stat-value">${stats.totalApplications}</div>
        <div class="stat-label">Applications</div>
      </div>
      <div class="stat-card stat-orange">
        <div class="stat-icon">⏰</div>
        <div class="stat-value">${stats.totalHours}h</div>
        <div class="stat-label">Hours Volunteered</div>
      </div>
    </div>
    <div class="admin-grid">
      <div class="admin-section">
        <h3>📊 Tasks by Category</h3>
        <canvas id="admin-cat-chart" width="340" height="200"></canvas>
      </div>
      <div class="admin-section">
        <h3>🏆 Top Volunteers</h3>
        <table class="admin-table">
          <thead><tr><th>Name</th><th>Points</th><th>Hours</th><th>Tasks</th></tr></thead>
          <tbody>
            ${stats.topVolunteers.length === 0
              ? '<tr><td colspan="4" class="empty-cell">No volunteers yet</td></tr>'
              : stats.topVolunteers.map(v => `
              <tr>
                <td>${escHtml(v.name)}</td>
                <td>⭐ ${v.points || 0}</td>
                <td>${v.hours || 0}h</td>
                <td>${v.tasksCompleted || 0}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="admin-section">
        <h3>📈 Platform Summary</h3>
        <div class="summary-list">
          <div class="summary-row"><span>Volunteers</span><strong>${stats.totalVolunteers}</strong></div>
          <div class="summary-row"><span>Organizers</span><strong>${stats.totalOrganizers}</strong></div>
          <div class="summary-row"><span>Verified Completions</span><strong>${stats.verifiedApplications}</strong></div>
          <div class="summary-row"><span>Total Points Awarded</span><strong>${stats.totalPoints}</strong></div>
        </div>
      </div>
    </div>
  </div>`);

  Dashboard.drawBarChart('admin-cat-chart', stats.tasksByCategory);
}

// ── Manage Users (admin) ──────────────────────────────────────
function renderManageUsers() {
  const users = Users.getAll();

  setContent(`
  <div class="page-wrapper">
    <h2>👥 Manage Users</h2>
    <table class="admin-table full-width">
      <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Points</th><th>Hours</th><th>Tasks</th><th>Joined</th><th>Action</th></tr></thead>
      <tbody>
        ${users.map(u => `
        <tr>
          <td>${escHtml(u.name)}</td>
          <td>${escHtml(u.email)}</td>
          <td><span class="role-badge role-${u.role}">${u.role}</span></td>
          <td>${u.points || 0}</td>
          <td>${u.hours || 0}h</td>
          <td>${u.tasksCompleted || 0}</td>
          <td>${formatDate(u.createdAt)}</td>
          <td>
            ${u.role !== 'admin'
              ? `<button class="btn btn-sm btn-danger del-user-btn" data-id="${u.id}">🗑️</button>`
              : '—'}
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`);

  document.querySelectorAll('.del-user-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this user? This cannot be undone.')) return;
      Users.remove(btn.dataset.id);
      showToast('User deleted.', 'info');
      renderManageUsers();
    });
  });
}

// ── Manage Tasks (admin) ──────────────────────────────────────
function renderManageTasks() {
  const tasks = Tasks.getAll();

  setContent(`
  <div class="page-wrapper">
    <h2>📌 Manage Tasks</h2>
    <table class="admin-table full-width">
      <thead><tr><th>Title</th><th>Category</th><th>Duration</th><th>Status</th><th>Slots</th><th>Date</th><th>Action</th></tr></thead>
      <tbody>
        ${tasks.map(t => `
        <tr>
          <td>${escHtml(t.title)}</td>
          <td>${escHtml(t.category)}</td>
          <td>${t.duration} min</td>
          <td><span class="status-badge ${statusClass(t.status)}">${t.status}</span></td>
          <td>${t.slotsFilled}/${t.slots}</td>
          <td>${t.date}</td>
          <td><button class="btn btn-sm btn-danger admin-del-task" data-id="${t.id}">🗑️ Delete</button></td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`);

  document.querySelectorAll('.admin-del-task').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this task?')) return;
      TaskManager.delete(btn.dataset.id);
      showToast('Task deleted.', 'info');
      renderManageTasks();
    });
  });
}

// ── Notifications ─────────────────────────────────────────────
function renderNotifications() {
  const session = Auth.getSession();
  if (!session) { navigate('login'); return; }

  const notifs = Notifications.query(n => n.userId === session.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Mark all as read
  notifs.forEach(n => { if (!n.read) Notifications.update(n.id, { read: true }); });

  setContent(`
  <div class="page-wrapper">
    <h2>🔔 Notifications</h2>
    ${notifs.length === 0
      ? `<div class="empty-state">No notifications yet.</div>`
      : notifs.map(n => `
        <div class="notif-card notif-${n.type} ${n.read ? '' : 'notif-unread'}">
          <span>${n.message}</span>
          <span class="notif-time">${formatDate(n.createdAt)}</span>
        </div>`).join('')}
  </div>`);

  buildNavbar(); // Refresh bell count
}

// ── Init ──────────────────────────────────────────────────────
function init() {
  seedDemoData();
  buildNavbar();
  handleRoute();
  window.addEventListener('hashchange', handleRoute);
}

document.addEventListener('DOMContentLoaded', init);

