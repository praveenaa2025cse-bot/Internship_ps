// ============================================================
// tasks.js — Task creation, management, browse, filters
// ============================================================

const TaskManager = {
  CATEGORIES: ['Education', 'Environment', 'Health', 'Community', 'Tech'],
  SKILLS_LIST: ['teaching', 'coding', 'communication', 'teamwork', 'math',
                'design', 'writing', 'leadership', 'gardening', 'fitness',
                'organization', 'patience', 'photography', 'music', 'cooking'],

  // Create a new task (Organizer only)
  create(data) {
    const user = Auth.getSession();
    if (!user || user.role !== 'organizer')
      return { ok: false, msg: 'Only organizers can create tasks.' };

    const { title, description, duration, category, requiredSkills, slots, location, date, time } = data;
    if (!title || !description || !duration || !category || !slots || !location || !date || !time)
      return { ok: false, msg: 'All fields are required.' };

    const dur = parseInt(duration);
    if (isNaN(dur) || dur < 15 || dur > 60)
      return { ok: false, msg: 'Duration must be between 15 and 60 minutes.' };

    const slotsNum = parseInt(slots);
    if (isNaN(slotsNum) || slotsNum < 1)
      return { ok: false, msg: 'At least 1 slot is required.' };

    const task = Tasks.add({
      title: title.trim(),
      description: description.trim(),
      duration: dur,
      category,
      requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
      location: location.trim(),
      date,
      time,
      slots: slotsNum,
      slotsFilled: 0,
      organizerId: user.id,
      status: 'Published',
      createdAt: new Date().toISOString(),
    });

    return { ok: true, task };
  },

  // Update a task (organizer owns it, or admin)
  update(taskId, data) {
    const user = Auth.getSession();
    const task = Tasks.getById(taskId);
    if (!task) return { ok: false, msg: 'Task not found.' };
    if (user.role !== 'admin' && task.organizerId !== user.id)
      return { ok: false, msg: 'You do not have permission to edit this task.' };

    if (data.duration) {
      const dur = parseInt(data.duration);
      if (isNaN(dur) || dur < 15 || dur > 60)
        return { ok: false, msg: 'Duration must be between 15 and 60 minutes.' };
      data.duration = dur;
    }

    const updated = Tasks.update(taskId, data);
    return { ok: true, task: updated };
  },

  // Delete a task (organizer owns it, or admin)
  delete(taskId) {
    const user = Auth.getSession();
    const task = Tasks.getById(taskId);
    if (!task) return { ok: false, msg: 'Task not found.' };
    if (user.role !== 'admin' && task.organizerId !== user.id)
      return { ok: false, msg: 'You do not have permission to delete this task.' };
    Tasks.remove(taskId);
    // Also remove related applications
    Applications.query(a => a.taskId === taskId).forEach(a => Applications.remove(a.id));
    return { ok: true };
  },

  // Close a task (no more applications)
  close(taskId) {
    const user = Auth.getSession();
    const task = Tasks.getById(taskId);
    if (!task) return { ok: false, msg: 'Task not found.' };
    if (user.role !== 'admin' && task.organizerId !== user.id)
      return { ok: false, msg: 'Permission denied.' };
    Tasks.update(taskId, { status: 'Closed' });
    return { ok: true };
  },

  // Filter tasks by search, category, duration range, skill
  filter({ search = '', category = '', duration = '', skill = '' } = {}) {
    return Tasks.query(task => {
      if (search && !task.title.toLowerCase().includes(search.toLowerCase()) &&
          !task.description.toLowerCase().includes(search.toLowerCase())) return false;
      if (category && task.category !== category) return false;
      if (skill && !task.requiredSkills.includes(skill)) return false;
      if (duration) {
        const [min, max] = duration.split('-').map(Number);
        if (task.duration < min || task.duration > max) return false;
      }
      return true;
    });
  },

  // Get tasks created by a specific organizer
  getByOrganizer(organizerId) {
    return Tasks.query(t => t.organizerId === organizerId);
  },

  // Get all published tasks
  getPublished() {
    return Tasks.query(t => t.status === 'Published');
  },
};

