// ============================================================
// rewards.js — Points, Hours, Badges auto-assignment
// Points: 10 per 15 minutes. Badges awarded on thresholds.
// ============================================================

const Rewards = {
  BADGE_RULES: [
    { id: 'badge_first',   test: (u) => u.tasksCompleted >= 1 },
    { id: 'badge_five',    test: (u) => u.tasksCompleted >= 5 },
    { id: 'badge_hours10', test: (u) => u.hours >= 10 },
    { id: 'badge_pts50',   test: (u) => u.points >= 50 },
    { id: 'badge_hero',    test: (u) => u.points >= 100 },
  ],

  // Calculate points earned for a given task duration
  calcPoints(durationMinutes) {
    return Math.floor(durationMinutes / 15) * 10;
  },

  // Calculate hours earned (rounded to 2 decimal places)
  calcHours(durationMinutes) {
    return Math.round((durationMinutes / 60) * 100) / 100;
  },

  // Award points, hours, and badges after task verification
  awardForTask(volunteerId, task) {
    const volunteer = Users.getById(volunteerId);
    if (!volunteer) return;

    const earnedPoints = this.calcPoints(task.duration);
    const earnedHours  = this.calcHours(task.duration);

    const newPoints = (volunteer.points || 0) + earnedPoints;
    const newHours  = Math.round(((volunteer.hours || 0) + earnedHours) * 100) / 100;
    const newTasks  = (volunteer.tasksCompleted || 0) + 1;

    Users.update(volunteerId, { points: newPoints, hours: newHours, tasksCompleted: newTasks });

    // Check and assign new badges
    const updatedVol = Users.getById(volunteerId);
    const newBadges = [];
    this.BADGE_RULES.forEach(rule => {
      if (rule.test(updatedVol) && !(updatedVol.badgeIds || []).includes(rule.id)) {
        const badgeIds = [...(updatedVol.badgeIds || []), rule.id];
        Users.update(volunteerId, { badgeIds });
        newBadges.push(rule.id);
      }
    });

    // Build notification message
    const badgeDB  = BadgesDB.getAll();
    let msg = `🎉 You earned ${earnedPoints} pts & ${earnedHours}h for "${task.title}"!`;
    if (newBadges.length > 0) {
      const names = newBadges.map(id => {
        const b = badgeDB.find(x => x.id === id);
        return b ? `${b.emoji} ${b.name}` : id;
      }).join(', ');
      msg += ` New badge(s): ${names}`;
    }

    Notifications.add({
      userId: volunteerId,
      message: msg,
      type: 'reward',
      read: false,
      createdAt: new Date().toISOString(),
    });

    // Refresh session if this is the current user
    const session = Auth.getSession();
    if (session && session.id === volunteerId) Auth.refreshSession();
  },

  // Get badges for a user
  getBadgesForUser(user) {
    const all = BadgesDB.getAll();
    return (user.badgeIds || []).map(id => all.find(b => b.id === id)).filter(Boolean);
  },
};

