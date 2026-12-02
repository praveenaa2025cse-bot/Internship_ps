// ============================================================
// db.js — localStorage Database Layer
// All collections: Users, Tasks, Applications, Badges, Notifications
// Helper CRUD functions + demo seed data
// ============================================================

const DB_KEYS = {
  users: 'mvc_users',
  tasks: 'mvc_tasks',
  applications: 'mvc_applications',
  badges: 'mvc_badges',
  notifications: 'mvc_notifications',
  seeded: 'mvc_seeded',
};

// ── Generic CRUD ────────────────────────────────────────────
const DB = {
  getAll(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
  },
  save(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  },
  getById(key, id) {
    return this.getAll(key).find(item => item.id === id) || null;
  },
  add(key, item) {
    const all = this.getAll(key);
    item.id = item.id || 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    all.push(item);
    this.save(key, all);
    return item;
  },
  update(key, id, updates) {
    const all = this.getAll(key);
    const idx = all.findIndex(i => i.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    this.save(key, all);
    return all[idx];
  },
  remove(key, id) {
    const all = this.getAll(key).filter(i => i.id !== id);
    this.save(key, all);
  },
  query(key, predicate) {
    return this.getAll(key).filter(predicate);
  },
};

// ── Shorthand collection accessors ──────────────────────────
const Users         = { ...DB, _k: DB_KEYS.users,         getAll: () => DB.getAll(DB_KEYS.users),         getById: id => DB.getById(DB_KEYS.users, id),         add: u => DB.add(DB_KEYS.users, u),         update: (id, u) => DB.update(DB_KEYS.users, id, u),         remove: id => DB.remove(DB_KEYS.users, id),         query: fn => DB.query(DB_KEYS.users, fn) };
const Tasks         = { ...DB, _k: DB_KEYS.tasks,         getAll: () => DB.getAll(DB_KEYS.tasks),         getById: id => DB.getById(DB_KEYS.tasks, id),         add: t => DB.add(DB_KEYS.tasks, t),         update: (id, t) => DB.update(DB_KEYS.tasks, id, t),         remove: id => DB.remove(DB_KEYS.tasks, id),         query: fn => DB.query(DB_KEYS.tasks, fn) };
const Applications  = { ...DB, _k: DB_KEYS.applications,  getAll: () => DB.getAll(DB_KEYS.applications),  getById: id => DB.getById(DB_KEYS.applications, id),  add: a => DB.add(DB_KEYS.applications, a),  update: (id, a) => DB.update(DB_KEYS.applications, id, a),  remove: id => DB.remove(DB_KEYS.applications, id),  query: fn => DB.query(DB_KEYS.applications, fn) };
const BadgesDB      = { ...DB, _k: DB_KEYS.badges,        getAll: () => DB.getAll(DB_KEYS.badges),        getById: id => DB.getById(DB_KEYS.badges, id),        add: b => DB.add(DB_KEYS.badges, b),        update: (id, b) => DB.update(DB_KEYS.badges, id, b),        remove: id => DB.remove(DB_KEYS.badges, id),        query: fn => DB.query(DB_KEYS.badges, fn) };
const Notifications = { ...DB, _k: DB_KEYS.notifications, getAll: () => DB.getAll(DB_KEYS.notifications), getById: id => DB.getById(DB_KEYS.notifications, id), add: n => DB.add(DB_KEYS.notifications, n), update: (id, n) => DB.update(DB_KEYS.notifications, id, n), remove: id => DB.remove(DB_KEYS.notifications, id), query: fn => DB.query(DB_KEYS.notifications, fn) };

// ── Seed Demo Data ───────────────────────────────────────────
function seedDemoData() {
  if (localStorage.getItem(DB_KEYS.seeded)) return;

  // --- Users ---
  const users = [
    {
      id: 'user_admin',
      name: 'Admin User',
      email: 'admin@mvc.com',
      password: 'admin123',
      role: 'admin',
      skills: [],
      interests: [],
      availability: { days: [], timeSlot: '' },
      location: 'Central',
      points: 0,
      hours: 0,
      badgeIds: [],
      tasksCompleted: 0,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user_organizer',
      name: 'Sarah Organizer',
      email: 'organizer@mvc.com',
      password: 'org123',
      role: 'organizer',
      skills: ['leadership', 'communication'],
      interests: ['community', 'education'],
      availability: { days: ['Monday', 'Wednesday', 'Friday'], timeSlot: 'morning' },
      location: 'Downtown',
      points: 0,
      hours: 0,
      badgeIds: [],
      tasksCompleted: 0,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user_volunteer',
      name: 'Alex Volunteer',
      email: 'volunteer@mvc.com',
      password: 'vol123',
      role: 'volunteer',
      skills: ['teaching', 'coding', 'communication'],
      interests: ['education', 'tech', 'environment'],
      availability: { days: ['Monday', 'Tuesday', 'Saturday'], timeSlot: 'afternoon' },
      location: 'Downtown',
      points: 0,
      hours: 0,
      badgeIds: [],
      tasksCompleted: 0,
      createdAt: new Date().toISOString(),
    },
  ];
  users.forEach(u => DB.add(DB_KEYS.users, u));

  // --- Tasks ---
  const tasks = [
    {
      id: 'task_1',
      title: 'Teach Coding Basics',
      description: 'Help kids aged 10-14 learn block-based coding using Scratch. Fun and interactive session.',
      duration: 60,
      category: 'Education',
      requiredSkills: ['teaching', 'coding'],
      location: 'Downtown',
      date: '2026-12-05',
      time: '10:00',
      slots: 3,
      slotsFilled: 0,
      organizerId: 'user_organizer',
      status: 'Published',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_2',
      title: 'Park Clean-Up Drive',
      description: 'Join us to clean and beautify Riverside Park. Bring gloves if possible, tools provided.',
      duration: 45,
      category: 'Environment',
      requiredSkills: ['teamwork'],
      location: 'Riverside',
      date: '2026-12-06',
      time: '08:00',
      slots: 10,
      slotsFilled: 0,
      organizerId: 'user_organizer',
      status: 'Published',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_3',
      title: 'Senior Center Tech Help',
      description: 'Assist elderly residents with smartphones and tablets — calls, apps, and video chats.',
      duration: 30,
      category: 'Tech',
      requiredSkills: ['coding', 'communication', 'patience'],
      location: 'Uptown',
      date: '2026-12-07',
      time: '14:00',
      slots: 4,
      slotsFilled: 0,
      organizerId: 'user_organizer',
      status: 'Published',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_4',
      title: 'Food Bank Sorting',
      description: 'Sort and pack donated food items at the community food bank. Great for all ages!',
      duration: 60,
      category: 'Community',
      requiredSkills: ['teamwork', 'organization'],
      location: 'Westside',
      date: '2026-12-08',
      time: '09:00',
      slots: 8,
      slotsFilled: 0,
      organizerId: 'user_organizer',
      status: 'Published',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_5',
      title: 'Health Awareness Walk',
      description: 'Lead a guided 30-minute health walk around the neighborhood park.',
      duration: 30,
      category: 'Health',
      requiredSkills: ['communication', 'fitness'],
      location: 'Downtown',
      date: '2026-12-10',
      time: '07:00',
      slots: 5,
      slotsFilled: 0,
      organizerId: 'user_organizer',
      status: 'Published',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_6',
      title: 'Tutoring Math for Teens',
      description: 'One-on-one or small group math tutoring for high school students struggling with algebra.',
      duration: 45,
      category: 'Education',
      requiredSkills: ['teaching', 'math'],
      location: 'Downtown',
      date: '2026-12-09',
      time: '16:00',
      slots: 3,
      slotsFilled: 0,
      organizerId: 'user_organizer',
      status: 'Published',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_7',
      title: 'Tree Planting Initiative',
      description: 'Plant native trees in the community garden to restore local biodiversity.',
      duration: 60,
      category: 'Environment',
      requiredSkills: ['teamwork', 'gardening'],
      location: 'Eastside',
      date: '2026-12-13',
      time: '09:00',
      slots: 6,
      slotsFilled: 0,
      organizerId: 'user_organizer',
      status: 'Published',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_8',
      title: 'Build a Community Website',
      description: 'Help the neighborhood association build a simple info website using HTML & CSS.',
      duration: 60,
      category: 'Tech',
      requiredSkills: ['coding', 'design'],
      location: 'Downtown',
      date: '2026-12-15',
      time: '11:00',
      slots: 2,
      slotsFilled: 0,
      organizerId: 'user_organizer',
      status: 'Published',
      createdAt: new Date().toISOString(),
    },
  ];
  tasks.forEach(t => DB.add(DB_KEYS.tasks, t));

  // --- Badges ---
  const badges = [
    { id: 'badge_first',   name: 'First Task',      emoji: '🌟', description: 'Completed your first task!',          condition: 'tasks >= 1' },
    { id: 'badge_five',    name: '5 Tasks Hero',    emoji: '🏅', description: 'Completed 5 tasks!',                  condition: 'tasks >= 5' },
    { id: 'badge_hours10', name: '10 Hours',         emoji: '⏰', description: 'Volunteered for 10+ hours!',          condition: 'hours >= 10' },
    { id: 'badge_pts50',   name: '50 Points',        emoji: '💎', description: 'Earned 50+ points!',                 condition: 'points >= 50' },
    { id: 'badge_hero',    name: 'Community Hero',  emoji: '🦸', description: 'Earned 100+ points — true hero!',     condition: 'points >= 100' },
  ];
  badges.forEach(b => DB.add(DB_KEYS.badges, b));

  localStorage.setItem(DB_KEYS.seeded, 'true');
}

