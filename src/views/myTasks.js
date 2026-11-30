import { DAYS, getTaskBlockInfo } from '../model.js';

export function renderMyTasksView(ctx) {
  const { state, hostMode, ui } = ctx;
  const selectedStaffId = ui.myTasksStaffId || (state.staff[0]?.id ?? '');
  const selectedStaff = state.staff.find((s) => s.id === selectedStaffId);

  const staffOptions = state.staff
    .map(
      (s) =>
        `<option value="${s.id}" ${s.id === selectedStaffId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`
    )
    .join('');

  const myTasks = state.tasks.filter((t) => t.assigneeId === selectedStaffId);

  return `
    <div class="stack-md">
      <div class="card row-between">
        <div class="row-gap" style="flex:1;min-width:220px">
          <label class="field-label" style="margin:0">Viewing Tasks For:</label>
          <select id="my-tasks-staff-select" style="max-width:260px">
            ${staffOptions || '<option value="">No staff configured</option>'}
          </select>
        </div>
        <div class="muted">
          ${selectedStaff ? `${myTasks.length} assigned task(s)` : ''}
        </div>
      </div>

      ${DAYS.map((day) => {
        const dayTasks = myTasks.filter((t) => t.day === day);
        if (dayTasks.length === 0) {
          return `
            <div class="section-banner banner-sage">${day}</div>
            <div class="card muted">No tasks assigned for ${day}.</div>
          `;
        }

        const ready = [];
        const blocked = [];
        const inProgress = [];
        const done = [];

        for (const t of dayTasks) {
          if (t.status === 'done') {
            done.push(t);
          } else {
            const b = getTaskBlockInfo(t, state);
            if (b.blocked) {
              blocked.push({ task: t, reason: b.reason });
            } else if (t.status === 'in_progress') {
              inProgress.push(t);
            } else {
              ready.push(t);
            }
          }
        }

        return `
          <div class="section-banner banner-sage">${day} (${dayTasks.length})</div>
          <div class="stack-md">
            ${renderBucket('Ready', 'banner-sage', ready, (t) => renderTaskCard(t, { blocked: false, reason: '' }, hostMode))}
            ${renderBucket('Blocked', 'banner-blush', blocked, ({ task, reason }) => renderTaskCard(task, { blocked: true, reason }, hostMode))}
            ${renderBucket('In Progress', 'banner-oat', inProgress, (t) => renderTaskCard(t, { blocked: false, reason: '' }, hostMode))}
            ${renderBucket('Done', 'banner-gray', done, (t) => renderTaskCard(t, { blocked: false, reason: '' }, hostMode))}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderBucket(title, bannerClass, items, renderFn) {
  if (items.length === 0) return '';
  return `
    <div>
      <div class="section-banner ${bannerClass}" style="margin-top:0.25rem">${title} (${items.length})</div>
      <div class="grid-cards grid-2">
        ${items.map(renderFn).join('')}
      </div>
    </div>
  `;
}

function renderTaskCard(t, blockInfo, hostMode) {
  const fbCount = t.feedback?.length || 0;
  return `
    <div class="card stack-sm">
      <div class="row-between">
        <strong>${escapeHtml(t.title)}</strong>
        <span class="pill pill-gray">${t.durationMinutes} min</span>
      </div>
      <div class="row-gap">
        <span class="pill pill-oat">${escapeHtml(t.timelineTag)}</span>
        ${t.skillRole ? `<span class="pill pill-gray">${escapeHtml(t.skillRole)}</span>` : ''}
      </div>
      ${
        blockInfo.blocked
          ? `<div style="background:var(--blush-banner-bg);color:var(--blush-banner-text);padding:0.5rem 0.75rem;border-radius:var(--radius-sm);font-size:0.86rem;font-weight:600">
              ${escapeHtml(blockInfo.reason)}
            </div>`
          : ''
      }
      <div class="row-between" style="margin-top:0.25rem">
        <div class="row-gap">
          ${
            t.status === 'ready'
              ? `<button class="btn-primary btn-sm" data-task-action="start" data-task-id="${t.id}" ${
                  blockInfo.blocked ? 'disabled' : ''
                }>Start</button>`
              : ''
          }
          ${
            t.status === 'in_progress'
              ? `<button class="btn-primary btn-sm" data-task-action="complete" data-task-id="${t.id}">Mark Done</button>`
              : ''
          }
          ${
            t.status === 'done'
              ? `<button class="btn-secondary btn-sm" data-task-action="reopen" data-task-id="${t.id}">Reopen</button>`
              : ''
          }
          ${
            hostMode && blockInfo.blocked
              ? `<button class="btn-oat btn-sm" data-task-action="override" data-task-id="${t.id}">Host Override Unlock</button>`
              : ''
          }
        </div>
        <button class="btn-secondary btn-sm" data-feedback-task="${t.id}">
          Feedback (${fbCount})
        </button>
      </div>
    </div>
  `;
}

export function bindMyTasksEvents(root, ctx) {
  const sel = root.querySelector('#my-tasks-staff-select');
  if (sel) {
    sel.addEventListener('change', () => {
      ctx.ui.myTasksStaffId = sel.value;
      ctx.render();
    });
  }

  root.querySelectorAll('[data-task-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.taskAction;
      const taskId = btn.dataset.taskId;
      const updateFn = (targetState) => {
        const t = targetState.tasks.find((x) => x.id === taskId);
        if (!t) return;
        if (action === 'start') t.status = 'in_progress';
        if (action === 'complete') t.status = 'done';
        if (action === 'reopen') t.status = 'ready';
        if (action === 'override') t.overrideUnlock = true;
      };
      if (ctx.hostMode) {
        ctx.mutateDraft(updateFn);
      } else {
        ctx.commitImmediate(updateFn);
      }
    });
  });

  root.querySelectorAll('[data-feedback-task]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.openFeedbackModal(btn.dataset.feedbackTask));
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
