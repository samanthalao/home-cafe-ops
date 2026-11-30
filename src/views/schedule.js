import {
  DAYS,
  TIMELINE_TAGS,
  SKILL_ROLES,
  getTaskBlockInfo,
  uid
} from '../model.js';

export function renderScheduleView(ctx) {
  const { state, hostMode, ui, mutateDraft, commitImmediate, openFeedbackModal } = ctx;
  const tasks = state.tasks;

  const readyCount = tasks.filter((t) => t.status === 'ready' && !getTaskBlockInfo(t, state).blocked).length;
  const blockedCount = tasks.filter((t) => t.status !== 'done' && getTaskBlockInfo(t, state).blocked).length;
  const inProgCount = tasks.filter((t) => t.status === 'in_progress').length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;

  const dayFilter = ui.scheduleDayFilter || 'All';
  const filteredTasks = dayFilter === 'All' ? tasks : tasks.filter((t) => t.day === dayFilter);

  const staffOptions = state.staff
    .map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
    .join('');

  return `
    <div class="stack-md">
      <div class="grid-cards grid-4">
        <div class="summary-tile">
          <div class="summary-num" style="color: var(--oat-banner-text)">${inProgCount}</div>
          <div class="summary-label">In Progress</div>
        </div>
        <div class="summary-tile">
          <div class="summary-num" style="color: var(--sage-banner-text)">${readyCount}</div>
          <div class="summary-label">Ready</div>
        </div>
        <div class="summary-tile">
          <div class="summary-num" style="color: var(--sage-primary)">${doneCount}</div>
          <div class="summary-label">Done</div>
        </div>
        <div class="summary-tile">
          <div class="summary-num" style="color: var(--blush-banner-text)">${blockedCount}</div>
          <div class="summary-label">Blocked</div>
        </div>
      </div>

      <div class="card row-between">
        <div class="row-gap">
          <span class="field-label" style="margin:0">Filter Day:</span>
          ${['All', ...DAYS]
            .map(
              (d) => `
            <button class="btn-sm ${dayFilter === d ? 'btn-primary' : 'btn-secondary'}" data-schedule-day="${d}">
              ${d}
            </button>`
            )
            .join('')}
        </div>
        ${
          hostMode
            ? `<button class="btn-primary btn-sm" id="btn-add-task">+ Add Task</button>`
            : `<span class="muted">Enable Host / Edit Mode to add or reassign tasks</span>`
        }
      </div>

      ${DAYS.filter((d) => dayFilter === 'All' || dayFilter === d)
        .map((day) => {
          const dayTasks = filteredTasks.filter((t) => t.day === day);
          if (dayTasks.length === 0) {
            return `
              <div class="section-banner banner-sage">${day} (0)</div>
              <div class="card muted">No tasks scheduled for ${day}.</div>
            `;
          }
          return `
            <div class="section-banner banner-sage">${day} (${dayTasks.length})</div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Timeline & Skill</th>
                    <th>Duration</th>
                    <th>Assignee</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${dayTasks
                    .map((t) => {
                      const block = getTaskBlockInfo(t, state);
                      const assignee = state.staff.find((s) => s.id === t.assigneeId);
                      const prereq = state.tasks.find((p) => p.id === t.dependsOnTaskId);
                      const statusPill =
                        t.status === 'done'
                          ? `<span class="pill pill-sage">Done</span>`
                          : block.blocked
                          ? `<span class="pill pill-blush">Blocked</span>`
                          : t.status === 'in_progress'
                          ? `<span class="pill pill-oat">In Progress</span>`
                          : `<span class="pill pill-gray">Ready</span>`;

                      return `
                        <tr>
                          <td>
                            <strong>${escapeHtml(t.title)}</strong>
                            ${
                              prereq
                                ? `<div class="muted" style="font-size:0.8rem">Depends on: ${escapeHtml(prereq.title)}</div>`
                                : ''
                            }
                            ${
                              block.blocked
                                ? `<div style="color:var(--blush-banner-text);font-size:0.82rem;margin-top:2px">${escapeHtml(block.reason)}</div>`
                                : ''
                            }
                          </td>
                          <td>
                            <div class="stack-sm" style="gap:4px">
                              <span class="pill pill-oat">${escapeHtml(t.timelineTag)}</span>
                              ${t.skillRole ? `<span class="pill pill-gray">${escapeHtml(t.skillRole)}</span>` : ''}
                            </div>
                          </td>
                          <td>${t.durationMinutes} min</td>
                          <td>
                            ${
                              hostMode
                                ? `
                                <select class="task-assignee-select" data-task-id="${t.id}">
                                  <option value="">Unassigned</option>
                                  <option value="__keep__" ${t.keepUnassigned ? 'selected' : ''}>Keep Unassigned</option>
                                  ${state.staff
                                    .map(
                                      (s) =>
                                        `<option value="${s.id}" ${
                                          !t.keepUnassigned && t.assigneeId === s.id ? 'selected' : ''
                                        }>${escapeHtml(s.name)}${t.pinnedAssigneeId === s.id ? ' 📌' : ''}</option>`
                                    )
                                    .join('')}
                                </select>
                              `
                                : `<span>${
                                    t.keepUnassigned
                                      ? 'Keep Unassigned'
                                      : assignee
                                      ? `${escapeHtml(assignee.name)}${t.pinnedAssigneeId === assignee.id ? ' 📌' : ''}`
                                      : 'Unassigned'
                                  }</span>`
                            }
                          </td>
                          <td>${statusPill}</td>
                          <td>
                            <div class="row-gap">
                              <button class="btn-secondary btn-sm" data-feedback-task="${t.id}">
                                Notes (${t.feedback?.length || 0})
                              </button>
                              ${
                                hostMode
                                  ? `
                                  <button class="btn-secondary btn-sm" data-edit-task="${t.id}">Edit</button>
                                  ${
                                    !t.recipeId
                                      ? `<button class="btn-danger btn-sm" data-delete-task="${t.id}">Del</button>`
                                      : ''
                                  }
                                `
                                  : ''
                              }
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function bindScheduleEvents(root, ctx) {
  root.querySelectorAll('[data-schedule-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.ui.scheduleDayFilter = btn.dataset.scheduleDay;
      ctx.render();
    });
  });

  root.querySelectorAll('[data-feedback-task]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.openFeedbackModal(btn.dataset.feedbackTask));
  });

  if (!ctx.hostMode) return;

  const addBtn = root.querySelector('#btn-add-task');
  if (addBtn) {
    addBtn.addEventListener('click', () => ctx.openTaskModal(null));
  }

  root.querySelectorAll('[data-edit-task]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.openTaskModal(btn.dataset.editTask));
  });

  root.querySelectorAll('[data-delete-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deleteTask;
      ctx.mutateDraft((draft) => {
        draft.tasks = draft.tasks
          .filter((t) => t.id !== id)
          .map((t) => (t.dependsOnTaskId === id ? { ...t, dependsOnTaskId: null } : t));
      });
    });
  });

  root.querySelectorAll('.task-assignee-select').forEach((sel) => {
    sel.addEventListener('change', () => {
      const taskId = sel.dataset.taskId;
      const val = sel.value;
      ctx.mutateDraft((draft) => {
        const t = draft.tasks.find((x) => x.id === taskId);
        if (!t) return;
        if (val === '__keep__') {
          t.keepUnassigned = true;
          t.assigneeId = null;
          t.pinnedAssigneeId = null;
        } else if (val === '') {
          t.keepUnassigned = false;
          t.assigneeId = null;
        } else {
          t.keepUnassigned = false;
          t.assigneeId = val;
        }
      });
    });
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
