// ============================================================
// dashboard.js — Impact Dashboard logic
// Volunteer: personal stats, badges, bar chart
// Admin: platform-wide stats
// ============================================================

const Dashboard = {
  // Get personal stats for a volunteer
  getVolunteerStats(volunteerId) {
    const user = Users.getById(volunteerId);
    if (!user) return null;

    const apps = Applications.query(a => a.volunteerId === volunteerId);
    const verified = apps.filter(a => a.status === 'Verified');
    const accepted = apps.filter(a => a.status === 'Accepted');
    const pending  = apps.filter(a => a.status === 'Pending');

    const badges = Rewards.getBadgesForUser(user);

    // Category breakdown for chart
    const categoryData = {};
    verified.forEach(a => {
      const task = Tasks.getById(a.taskId);
      if (task) {
        categoryData[task.category] = (categoryData[task.category] || 0) + 1;
      }
    });

    return {
      name: user.name,
      points: user.points || 0,
      hours: user.hours || 0,
      tasksCompleted: user.tasksCompleted || 0,
      totalApplications: apps.length,
      accepted: accepted.length,
      pending: pending.length,
      badges,
      categoryData,
    };
  },

  // Get platform-wide stats for admin
  getAdminStats() {
    const allUsers = Users.getAll();
    const allTasks = Tasks.getAll();
    const allApps  = Applications.getAll();

    const volunteers  = allUsers.filter(u => u.role === 'volunteer');
    const organizers  = allUsers.filter(u => u.role === 'organizer');
    const totalHours  = volunteers.reduce((s, u) => s + (u.hours || 0), 0);
    const totalPoints = volunteers.reduce((s, u) => s + (u.points || 0), 0);

    const tasksByCategory = {};
    allTasks.forEach(t => {
      tasksByCategory[t.category] = (tasksByCategory[t.category] || 0) + 1;
    });

    const tasksByStatus = {};
    allTasks.forEach(t => {
      tasksByStatus[t.status] = (tasksByStatus[t.status] || 0) + 1;
    });

    const topVolunteers = [...volunteers]
      .sort((a, b) => (b.points || 0) - (a.points || 0))
      .slice(0, 5);

    return {
      totalUsers: allUsers.length,
      totalVolunteers: volunteers.length,
      totalOrganizers: organizers.length,
      totalTasks: allTasks.length,
      totalApplications: allApps.length,
      verifiedApplications: allApps.filter(a => a.status === 'Verified').length,
      totalHours: Math.round(totalHours * 100) / 100,
      totalPoints,
      tasksByCategory,
      tasksByStatus,
      topVolunteers,
    };
  },

  // Draw a simple bar chart on a canvas element
  drawBarChart(canvasId, data) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const entries = Object.entries(data);
    if (entries.length === 0) {
      ctx.fillStyle = '#888';
      ctx.font = '14px sans-serif';
      ctx.fillText('No data yet', 60, 80);
      return;
    }

    const maxVal = Math.max(...entries.map(e => e[1]), 1);
    const barW = Math.floor((canvas.width - 60) / entries.length) - 10;
    const barMaxH = canvas.height - 60;
    const colors = ['#4caf50','#2196f3','#ff9800','#9c27b0','#f44336','#00bcd4'];

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    entries.forEach(([label, val], i) => {
      const x = 30 + i * (barW + 10);
      const barH = Math.round((val / maxVal) * barMaxH);
      const y = canvas.height - 40 - barH;

      // Bar (compatible rect — roundRect polyfill for older browsers)
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      const r = 4;
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + barW - r, y);
      ctx.arcTo(x + barW, y, x + barW, y + r, r);
      ctx.lineTo(x + barW, y + barH);
      ctx.lineTo(x, y + barH);
      ctx.lineTo(x, y + r);
      ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath();
      ctx.fill();

      // Value label
      ctx.fillStyle = '#333';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(val, x + barW / 2, y - 4);

      // Category label (truncate)
      ctx.fillStyle = '#555';
      ctx.font = '11px sans-serif';
      const short = label.length > 8 ? label.slice(0, 7) + '…' : label;
      ctx.fillText(short, x + barW / 2, canvas.height - 20);
    });
  },
};
