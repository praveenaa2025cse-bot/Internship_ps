// ============================================================
// matching.js — Task Matching Engine
// Weights: Skills 50%, Interests 25%, Availability 15%, Location 10%
// Returns tasks sorted by match score (highest first)
// ============================================================

const Matcher = {
  WEIGHTS: { skills: 0.50, interests: 0.25, availability: 0.15, location: 0.10 },

  // Map task categories to interest keywords
  CATEGORY_INTEREST_MAP: {
    Education: ['education', 'teaching', 'learning'],
    Environment: ['environment', 'nature', 'gardening', 'outdoors'],
    Health: ['health', 'fitness', 'wellness', 'medical'],
    Community: ['community', 'social', 'helping'],
    Tech: ['tech', 'coding', 'technology', 'design'],
  },

  // Map time slots to hours
  TIME_SLOT_HOURS: {
    morning:   [6, 12],
    afternoon: [12, 18],
    evening:   [18, 22],
  },

  // Calculate match score 0–100 for a volunteer + task pair
  score(volunteer, task) {
    let skillScore = 0;
    let interestScore = 0;
    let availScore = 0;
    let locScore = 0;

    // ── Skills (50%) ─────────────────────────────────────────
    if (task.requiredSkills.length === 0) {
      skillScore = 100; // No skills required → everyone qualifies
    } else {
      const matched = task.requiredSkills.filter(s => (volunteer.skills || []).includes(s));
      skillScore = (matched.length / task.requiredSkills.length) * 100;
    }

    // ── Interests (25%) ──────────────────────────────────────
    const relatedInterests = this.CATEGORY_INTEREST_MAP[task.category] || [];
    const volInterests = (volunteer.interests || []).map(i => i.toLowerCase());
    const interestMatches = relatedInterests.filter(r =>
      volInterests.some(vi => vi.includes(r) || r.includes(vi))
    );
    interestScore = relatedInterests.length > 0
      ? (interestMatches.length / relatedInterests.length) * 100
      : 50;

    // ── Availability (15%) ───────────────────────────────────
    const avail = volunteer.availability || {};
    const volDays = avail.days || [];
    const taskDate = new Date(task.date + 'T00:00:00');
    const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const taskDay = dayNames[taskDate.getDay()];

    const dayMatch = volDays.includes(taskDay) ? 100 : 0;

    let timeMatch = 0;
    if (avail.timeSlot && task.time) {
      const range = this.TIME_SLOT_HOURS[avail.timeSlot];
      const taskHour = parseInt(task.time.split(':')[0]);
      timeMatch = (range && taskHour >= range[0] && taskHour < range[1]) ? 100 : 0;
    } else {
      timeMatch = 50; // No preference → neutral
    }
    availScore = (dayMatch + timeMatch) / 2;

    // ── Location (10%) ───────────────────────────────────────
    locScore = (volunteer.location && task.location &&
      volunteer.location.toLowerCase() === task.location.toLowerCase()) ? 100 : 0;

    // ── Weighted total ───────────────────────────────────────
    const total = skillScore * this.WEIGHTS.skills
                + interestScore * this.WEIGHTS.interests
                + availScore * this.WEIGHTS.availability
                + locScore * this.WEIGHTS.location;

    return Math.round(total);
  },

  // Return published tasks sorted by match score for the given volunteer
  recommend(volunteer) {
    const publishedTasks = TaskManager.getPublished();
    // Filter out tasks the volunteer already applied to
    const myApps = Applications.query(a => a.volunteerId === volunteer.id).map(a => a.taskId);
    const eligible = publishedTasks.filter(t => !myApps.includes(t.id) && t.slots > t.slotsFilled);

    return eligible
      .map(task => ({ task, score: this.score(volunteer, task) }))
      .sort((a, b) => b.score - a.score);
  },
};

