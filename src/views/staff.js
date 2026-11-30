import {
  DAYS,
  SKILL_ROLES,
  autoAssignTasks,
  getStaffDayMinutes,
  uid
} from '../model.js';
import { cleanupDeletedStaff } from '../store.js';

export function renderStaffView(ctx) {
  const { state, hostMode } = ctx;
  const unassignedTasks = state.tasks.filter((t) => !t.assigneeId);

  return `
    <div class="stack-md">
      <div class="card row-between">
        <div>
          <strong>Staff & Daily Availability</strong>
          <div class="muted">Configure helpers, skills, and daily hours. Auto-Assign respects pinned tasks and Keep Unassigned flags.</div>
        </div>
        ${
          hostMode
            ? `<div class="row-gap">
                <button class="btn-primary btn-sm" id="btn-auto-assign">Auto-Assign Tasks</button>
                <button class="btn-secondary btn-sm" id="btn-add-staff">+ Add Helper</button>
              </div>`
            : `<span class="muted">Enable Host / Edit Mode to edit staff or auto-assign</span>`
        }
      </div>

      <div class="grid-cards grid-2">
        ${state.staff
          .map((s) => {
            return `
              <div class="card stack-sm">
                <div class="row-between">
                  ${
                    hostMode
                      ? `<input type="text" data-staff-name="${s.id}" value="${escapeHtml(s.name)}" style="font-weight:700;max-width:240px" />`
                      : `<strong>${escapeHtml(s.name)}</strong>`
                  }
                  ${
                    hostMode
                      ? `<button class="btn-danger btn-sm" data-del-staff="${s.id}">Remove</button>`
                      : ''
                  }
                </div>

                <div>
                  <div class="field-label">Skills / Roles</div>
                  <div class="row-gap">
                    ${SKILL_ROLES.map((sk) => {
                      const active = s.skills.includes(sk);
                      return hostMode
                        ? `<button class="btn-sm ${active ? 'btn-primary' : 'btn-secondary'}"
                            data-toggle-skill="${s.id}" data-skill="${sk}">${sk}</button>`
                        : active
                        ? `<span class="pill pill-sage">${sk}</span>`
                        : '';
                    }).join('')}
                  </div>
                </div>

                <div>
                  <div class="field-label">Daily Hours & Capacity</div>
                  <div class="grid-cards grid-2" style="gap:0.5rem">
                    ${DAYS.map((d) => {
                      const availHrs = Number(s.availability?.[d] ?? 0);
                      const usedMin = getStaffDayMinutes(s.id, d, state.tasks);
                      const capMin = availHrs * 60;
                      const over = usedMin > capMin;
                      return `
                        <div style="background:var(--bg-subtle);padding:0.5rem;border-radius:var(--radius-sm)">
                          <div class="row-between">
                            <span style="font-size:0.82rem;font-weight:600">${d}</span>
                            <span class="pill ${over ? 'pill-blush' : 'pill-sage'}">
                              ${usedMin}m / ${capMin}m
                            </span>
                          </div>
                          ${
                            hostMode
                              ? `<div class="row-gap" style="margin-top:0.35rem">
                                  <input type="number" step="0.5" min="0" max="16"
                                    data-staff-hours="${s.id}" data-day="${d}"
                                    value="${availHrs}" style="width:76px;min-height:32px" />
                                  <span class="muted" style="font-size:0.8rem">hrs</span>
                                </div>`
                              : ''
                          }
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="section-banner banner-oat">Unassigned Queue (${unassignedTasks.length})</div>
      <div class="card">
        ${
          unassignedTasks.length === 0
            ? `<div class="muted">All tasks are currently assigned.</div>`
            : `<ul style="margin:0;padding-left:1.25rem">
                ${unassignedTasks
                  .map(
                    (t) =>
                      `<li><strong>${escapeHtml(t.title)}</strong> — ${t.day} (${t.durationMinutes} min)${
                        t.keepUnassigned ? ' <span class="pill pill-gray">Keep Unassigned</span>' : ''
                      }</li>`
                  )
                  .join('')}
              </ul>`
        }
      </div>
    </div>
  `;
}

export function bindStaffEvents(root, ctx) {
  if (!ctx.hostMode) return;

  const autoBtn = root.querySelector('#btn-auto-assign');
  if (autoBtn) {
    autoBtn.addEventListener('click', () => {
      ctx.mutateDraft((draft) => {
        draft.tasks = autoAssignTasks(draft);
      });
    });
  }

  const addBtn = root.querySelector('#btn-add-staff');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      ctx.mutateDraft((draft) => {
        draft.staff.push({
          id: uid('staff'),
          name: 'New Helper',
          skills: ['Mise en Place / Weighing'],
          availability: {
            'Prep Day 1': 2,
            'Prep Day 2': 2,
            'Prep Day 3': 2,
            'Day Of': 4
          }
        });
      });
    });
  }

  root.querySelectorAll('[data-del-staff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delStaff;
      ctx.mutateDraft((draft) => cleanupDeletedStaff(draft, id));
    });
  });

  root.querySelectorAll('[data-staff-name]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const id = inp.dataset.staffName;
      ctx.mutateDraft((draft) => {
        const s = draft.staff.find((x) => x.id === id);
        if (s) s.name = inp.value.trim() || 'Unnamed Helper';
      });
    });
  });

  root.querySelectorAll('[data-toggle-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleSkill;
      const skill = btn.dataset.skill;
      ctx.mutateDraft((draft) => {
        const s = draft.staff.find((x) => x.id === id);
        if (!s) return;
        if (s.skills.includes(skill)) {
          s.skills = s.skills.filter((x) => x !== skill);
        } else {
          s.skills.push(skill);
        }
      });
    });
  });

  root.querySelectorAll('[data-staff-hours]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const id = inp.dataset.staffHours;
      const day = inp.dataset.day;
      const hrs = Math.max(0, Number(inp.value) || 0);
      ctx.mutateDraft((draft) => {
        const s = draft.staff.find((x) => x.id === id);
        if (s) s.availability[day] = hrs;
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
