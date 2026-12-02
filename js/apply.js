// ============================================================
// apply.js — Apply, Approval, Participation, Verification
// ============================================================

const ApplyManager = {
  // Volunteer submits application for a task
  apply(taskId) {
    const user = Auth.getSession();
    if (!user || user.role !== 'volunteer')
      return { ok: false, msg: 'Only volunteers can apply for tasks.' };

    const task = Tasks.getById(taskId);
    if (!task) return { ok: false, msg: 'Task not found.' };
    if (task.status !== 'Published') return { ok: false, msg: 'This task is not accepting applications.' };
    if (task.slots <= task.slotsFilled) return { ok: false, msg: 'All slots are filled for this task.' };

    // Check already applied
    const existing = Applications.query(a => a.taskId === taskId && a.volunteerId === user.id);
    if (existing.length > 0) return { ok: false, msg: 'You have already applied for this task.' };

    const app = Applications.add({
      taskId,
      volunteerId: user.id,
      volunteerName: user.name,
      status: 'Pending',  // Pending | Accepted | Rejected | Completed | Verified
      appliedAt: new Date().toISOString(),
      completedAt: null,
      verifiedAt: null,
    });

    // Notify organizer
    Notifications.add({
      userId: task.organizerId,
      message: `📋 New application from ${user.name} for "${task.title}"`,
      type: 'info',
      read: false,
      createdAt: new Date().toISOString(),
    });

    return { ok: true, application: app };
  },

  // Organizer approves an application
  approve(applicationId) {
    const user = Auth.getSession();
    if (!user || user.role !== 'organizer')
      return { ok: false, msg: 'Only organizers can approve applications.' };

    const app = Applications.getById(applicationId);
    if (!app) return { ok: false, msg: 'Application not found.' };

    const task = Tasks.getById(app.taskId);
    if (!task || task.organizerId !== user.id)
      return { ok: false, msg: 'You are not the organizer for this task.' };
    if (task.slots <= task.slotsFilled)
      return { ok: false, msg: 'All slots are already filled.' };

    Applications.update(applicationId, { status: 'Accepted' });
    Tasks.update(task.id, { slotsFilled: task.slotsFilled + 1 });

    Notifications.add({
      userId: app.volunteerId,
      message: `✅ Your application for "${task.title}" has been approved! Get ready to volunteer.`,
      type: 'success',
      read: false,
      createdAt: new Date().toISOString(),
    });

    return { ok: true };
  },

  // Organizer rejects an application
  reject(applicationId) {
    const user = Auth.getSession();
    if (!user || user.role !== 'organizer')
      return { ok: false, msg: 'Only organizers can reject applications.' };

    const app = Applications.getById(applicationId);
    if (!app) return { ok: false, msg: 'Application not found.' };

    const task = Tasks.getById(app.taskId);
    if (!task || task.organizerId !== user.id)
      return { ok: false, msg: 'You are not the organizer for this task.' };

    Applications.update(applicationId, { status: 'Rejected' });

    Notifications.add({
      userId: app.volunteerId,
      message: `❌ Unfortunately, your application for "${task.title}" was not accepted this time.`,
      type: 'error',
      read: false,
      createdAt: new Date().toISOString(),
    });

    return { ok: true };
  },

  // Volunteer marks task as completed
  markComplete(applicationId) {
    const user = Auth.getSession();
    if (!user || user.role !== 'volunteer')
      return { ok: false, msg: 'Only volunteers can mark tasks as completed.' };

    const app = Applications.getById(applicationId);
    if (!app || app.volunteerId !== user.id)
      return { ok: false, msg: 'Application not found.' };
    if (app.status !== 'Accepted')
      return { ok: false, msg: 'You can only mark an accepted task as completed.' };

    Applications.update(applicationId, { status: 'Completed', completedAt: new Date().toISOString() });

    const task = Tasks.getById(app.taskId);
    Notifications.add({
      userId: task.organizerId,
      message: `🎉 ${user.name} marked "${task.title}" as completed. Please verify!`,
      type: 'info',
      read: false,
      createdAt: new Date().toISOString(),
    });

    return { ok: true };
  },

  // Organizer verifies completion → triggers rewards
  verify(applicationId) {
    const user = Auth.getSession();
    if (!user || user.role !== 'organizer')
      return { ok: false, msg: 'Only organizers can verify completions.' };

    const app = Applications.getById(applicationId);
    if (!app) return { ok: false, msg: 'Application not found.' };
    if (app.status !== 'Completed') return { ok: false, msg: 'Task is not marked as completed by the volunteer.' };

    const task = Tasks.getById(app.taskId);
    if (!task || task.organizerId !== user.id)
      return { ok: false, msg: 'You are not the organizer for this task.' };

    Applications.update(applicationId, { status: 'Verified', verifiedAt: new Date().toISOString() });

    // Award rewards
    Rewards.awardForTask(app.volunteerId, task);

    // Check if all slots are verified → mark task completed
    const allApps = Applications.query(a => a.taskId === task.id && a.status === 'Verified');
    if (allApps.length >= task.slotsFilled) {
      Tasks.update(task.id, { status: 'Completed' });
    }

    return { ok: true };
  },

  // Get applications for a volunteer
  getForVolunteer(volunteerId) {
    return Applications.query(a => a.volunteerId === volunteerId);
  },

  // Get applications for a specific task
  getForTask(taskId) {
    return Applications.query(a => a.taskId === taskId);
  },
};

