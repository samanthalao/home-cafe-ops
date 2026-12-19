import {
  DAYS,
  TIMELINE_TAGS,
  SKILL_ROLES,
  FEEDBACK_OPTIONS,
  createSeedData,
  migrateAndNormalizeState,
  uid
} from './model.js';
import {
  loadCommittedState,
  saveCommittedState,
  cloneState,
  syncRecipePairedTasks,
  downloadJsonBackup,
  getSyncUrl,
  setSyncUrl,
  fetchRemoteState,
  pushRemoteState
} from './store.js?v=4';
import { renderScheduleView, bindScheduleEvents } from './views/schedule.js';
import { renderMyTasksView, bindMyTasksEvents } from './views/myTasks.js';
import { renderRecipesView, bindRecipesEvents } from './views/recipes.js';
import { renderShoppingView, bindShoppingEvents } from './views/shopping.js';
import { renderStaffView, bindStaffEvents } from './views/staff.js';
import { renderRunOfShowView, bindRunOfShowEvents } from './views/runOfShow.js';

const TABS = [
  { id: 'schedule', label: 'Schedule & Tasks' },
  { id: 'my-tasks', label: 'My Tasks (Staff View)' },
  { id: 'recipes', label: 'Recipes & Batches' },
  { id: 'shopping', label: 'Shopping & Supplies' },
  { id: 'staff', label: 'Staff & Assignments' },
  { id: 'run-of-show', label: 'Run-of-Show & Wrap-Up' }
];

let committedState = loadCommittedState();
let draftState = null;
let hostMode = false;
let hasPendingChanges = false;
let syncUrl = getSyncUrl();
let syncStatus = syncUrl ? 'syncing' : 'local'; // 'local' | 'syncing' | 'synced' | 'error'
let syncError = '';
let lastSyncedAt = '';

async function pushToSheetsIfConfigured(state) {
  if (!syncUrl) return;
  syncStatus = 'syncing';
  syncError = '';
  render();
  try {
    const res = await pushRemoteState(syncUrl, state);
    syncStatus = 'synced';
    lastSyncedAt = res.updatedAt || new Date().toISOString();
  } catch (err) {
    syncStatus = 'error';
    syncError = err.message || 'Sync failed';
  }
  render();
}

async function pullFromSheets(pushIfEmpty = false) {
  if (!syncUrl) return;
  syncStatus = 'syncing';
  syncError = '';
  render();
  try {
    const res = await fetchRemoteState(syncUrl);
    if (res.state) {
      committedState = res.state;
      saveCommittedState(committedState);
      if (hostMode && !hasPendingChanges) {
        draftState = cloneState(committedState);
      }
      if (!committedState.staff.some((s) => s.id === ui.myTasksStaffId)) {
        ui.myTasksStaffId = committedState.staff[0]?.id || '';
      }
      syncStatus = 'synced';
      lastSyncedAt = res.updatedAt || new Date().toISOString();
    } else if (pushIfEmpty) {
      await pushToSheetsIfConfigured(committedState);
      return;
    } else {
      syncStatus = 'synced';
    }
  } catch (err) {
    syncStatus = 'error';
    syncError = err.message || 'Could not reach Google Sheets';
  }
  render();
}

const ui = {
  activeTab: 'schedule',
  scheduleDayFilter: 'All',
  myTasksStaffId: committedState.staff[0]?.id || '',
  shoppingCategoryFilter: 'All',
  modal: null // { type, ... }
};

function getActiveState() {
  return hostMode && draftState ? draftState : committedState;
}

function mutateDraft(fn) {
  if (!hostMode) return;
  if (!draftState) draftState = cloneState(committedState);
  fn(draftState);
  hasPendingChanges = true;
  render();
}

function commitImmediate(fn) {
  fn(committedState);
  saveCommittedState(committedState);
  render();
  pushToSheetsIfConfigured(committedState);
}

function submitChanges() {
  if (!hostMode || !draftState) return;
  committedState = cloneState(draftState);
  saveCommittedState(committedState);
  draftState = cloneState(committedState);
  hasPendingChanges = false;
  render();
  pushToSheetsIfConfigured(committedState);
}

function discardChanges() {
  if (!hostMode) return;
  draftState = cloneState(committedState);
  hasPendingChanges = false;
  render();
}

function enterHostMode() {
  ui.modal = { type: 'pin' };
  render();
}

function exitHostMode() {
  if (hasPendingChanges && !confirm('Discard uncommitted Host Mode changes?')) {
    return;
  }
  hostMode = false;
  draftState = null;
  hasPendingChanges = false;
  render();
}

function openFeedbackModal(taskId) {
  ui.modal = { type: 'feedback', taskId };
  render();
}

function openTaskModal(taskId) {
  ui.modal = { type: 'task', taskId };
  render();
}

function openRecipeModal(recipeId) {
  ui.modal = { type: 'recipe', recipeId };
  render();
}

function render() {
  const state = getActiveState();
  const ctx = {
    state,
    hostMode,
    ui,
    render,
    mutateDraft,
    commitImmediate,
    openFeedbackModal,
    openTaskModal,
    openRecipeModal
  };

  let viewHtml = '';
  if (ui.activeTab === 'schedule') viewHtml = renderScheduleView(ctx);
  else if (ui.activeTab === 'my-tasks') viewHtml = renderMyTasksView(ctx);
  else if (ui.activeTab === 'recipes') viewHtml = renderRecipesView(ctx);
  else if (ui.activeTab === 'shopping') viewHtml = renderShoppingView(ctx);
  else if (ui.activeTab === 'staff') viewHtml = renderStaffView(ctx);
  else if (ui.activeTab === 'run-of-show') viewHtml = renderRunOfShowView(ctx);

  const appEl = document.getElementById('app');
  appEl.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <h1 class="app-title">Home Cafe Ops</h1>
        <p class="app-subtitle">Prep Days 1–3 & Day-Of Operations</p>
        <div class="header-actions">
          ${
            syncUrl
              ? `<button class="btn-primary btn-sm" id="btn-refresh-sheets" ${syncStatus === 'syncing' ? 'disabled' : ''}>
                   ${syncStatus === 'syncing' ? 'Syncing…' : 'Refresh'}
                 </button>`
              : ''
          }
          <span class="pill ${
            syncStatus === 'synced'
              ? 'pill-sage'
              : syncStatus === 'error'
              ? 'pill-blush'
              : syncStatus === 'syncing'
              ? 'pill-oat'
              : 'pill-gray'
          }" title="${escapeHtml(syncError || (lastSyncedAt ? `Last synced: ${lastSyncedAt}` : 'Saved locally in browser'))}">
            ${
              syncStatus === 'synced'
                ? 'Sheets Synced'
                : syncStatus === 'error'
                ? 'Sync Error'
                : syncStatus === 'syncing'
                ? 'Syncing…'
                : 'Local Only'
            }
          </span>
          ${
            hostMode
              ? `<button class="btn-oat btn-sm" id="btn-exit-host">Host / Edit Mode: ON (Exit)</button>
                 <button class="btn-secondary btn-sm" id="btn-sheets-sync">Sheets Sync</button>
                 <button class="btn-secondary btn-sm" id="btn-export-json">Export Backup (JSON)</button>
                 <label class="btn-secondary btn-sm" style="display:inline-flex;align-items:center;cursor:pointer;min-height:34px;padding:0.35rem 0.75rem;border-radius:var(--radius-sm);font-weight:600">
                   Import Backup (JSON)
                   <input type="file" id="input-import-json" accept="application/json,.json" style="display:none" />
                 </label>
                 <button class="btn-danger btn-sm" id="btn-reset-demo">Reset Demo Data</button>`
              : `<button class="btn-primary btn-sm" id="btn-enter-host">Host / Edit Mode</button>`
          }
        </div>
      </header>

      ${
        hostMode
          ? `<div class="draft-banner">
              <div>
                <strong>Host / Edit Mode Active</strong>
                <span class="muted" style="margin-left:0.5rem">
                  ${
                    hasPendingChanges
                      ? 'You have unsaved changes buffered locally.'
                      : 'Make edits, then click Submit Changes to sync downstream views.'
                  }
                </span>
              </div>
              <div class="draft-banner-actions">
                <button class="btn-secondary btn-sm" id="btn-discard-changes" ${!hasPendingChanges ? 'disabled' : ''}>Discard</button>
                <button class="btn-primary btn-sm" id="btn-submit-changes" ${!hasPendingChanges ? 'disabled' : ''}>Submit Changes</button>
              </div>
            </div>`
          : ''
      }

      <nav class="nav-tabs" aria-label="Main sections">
        ${TABS.map(
          (t) => `
          <button class="nav-tab ${ui.activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
            ${t.label}
          </button>
        `
        ).join('')}
      </nav>

      <main id="view-root">${viewHtml}</main>
    </div>
    ${renderModal(state)}
  `;

  // Bind header & nav
  appEl.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.activeTab = btn.dataset.tab;
      render();
    });
  });

  const enterBtn = appEl.querySelector('#btn-enter-host');
  if (enterBtn) enterBtn.addEventListener('click', enterHostMode);

  const exitBtn = appEl.querySelector('#btn-exit-host');
  if (exitBtn) exitBtn.addEventListener('click', exitHostMode);

  const refreshBtn = appEl.querySelector('#btn-refresh-sheets');
  if (refreshBtn) refreshBtn.addEventListener('click', () => pullFromSheets(false));

  const sheetsSyncBtn = appEl.querySelector('#btn-sheets-sync');
  if (sheetsSyncBtn) {
    sheetsSyncBtn.addEventListener('click', () => {
      ui.modal = { type: 'sheets-sync' };
      render();
    });
  }

  const submitBtn = appEl.querySelector('#btn-submit-changes');
  if (submitBtn) submitBtn.addEventListener('click', submitChanges);

  const discardBtn = appEl.querySelector('#btn-discard-changes');
  if (discardBtn) discardBtn.addEventListener('click', discardChanges);

  const exportBtn = appEl.querySelector('#btn-export-json');
  if (exportBtn) exportBtn.addEventListener('click', () => downloadJsonBackup(state));

  const importInput = appEl.querySelector('#input-import-json');
  if (importInput) {
    importInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const normalized = migrateAndNormalizeState(parsed);
        ui.modal = { type: 'import-preview', data: normalized, fileName: file.name };
        render();
      } catch (err) {
        alert(`Invalid backup file: ${err.message}`);
      }
    });
  }

  const resetBtn = appEl.querySelector('#btn-reset-demo');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('Reset all data back to the default Home Cafe Ops demo data?')) {
        const seed = createSeedData();
        draftState = cloneState(seed);
        hasPendingChanges = true;
        submitChanges();
      }
    });
  }

  // Bind active view
  const viewRoot = appEl.querySelector('#view-root');
  if (ui.activeTab === 'schedule') bindScheduleEvents(viewRoot, ctx);
  else if (ui.activeTab === 'my-tasks') bindMyTasksEvents(viewRoot, ctx);
  else if (ui.activeTab === 'recipes') bindRecipesEvents(viewRoot, ctx);
  else if (ui.activeTab === 'shopping') bindShoppingEvents(viewRoot, ctx);
  else if (ui.activeTab === 'staff') bindStaffEvents(viewRoot, ctx);
  else if (ui.activeTab === 'run-of-show') bindRunOfShowEvents(viewRoot, ctx);

  bindModalEvents(appEl, ctx);
}

function renderModal(state) {
  if (!ui.modal) return '';

  if (ui.modal.type === 'pin') {
    return `
      <div class="modal-backdrop">
        <div class="modal-card stack-md">
          <h3 style="margin:0">Enter Host / Edit Mode</h3>
          <p class="muted" style="margin:0">Default PIN is <strong>1234</strong> (or click Quick Unlock).</p>
          <form id="pin-form" class="stack-sm">
            <input type="password" id="pin-input" placeholder="Enter PIN (1234)" autofocus />
            <div class="row-between">
              <button type="button" class="btn-secondary btn-sm" id="modal-close">Cancel</button>
              <div class="row-gap">
                <button type="button" class="btn-secondary btn-sm" id="pin-quick-unlock">Quick Unlock</button>
                <button type="submit" class="btn-primary btn-sm">Unlock</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  if (ui.modal.type === 'import-preview') {
    const d = ui.modal.data;
    return `
      <div class="modal-backdrop">
        <div class="modal-card stack-md">
          <h3 style="margin:0">Confirm Backup Import</h3>
          <p class="muted" style="margin:0">File: <strong>${escapeHtml(ui.modal.fileName)}</strong> (Schema v${d.schemaVersion})</p>
          <ul style="margin:0;padding-left:1.25rem">
            <li>${d.recipes.length} recipes</li>
            <li>${d.tasks.length} tasks</li>
            <li>${d.staff.length} staff members</li>
            <li>${d.shopping.length} shopping & supply items</li>
          </ul>
          <div class="row-between">
            <button class="btn-secondary btn-sm" id="modal-close">Cancel</button>
            <button class="btn-primary btn-sm" id="btn-confirm-import">Import & Apply</button>
          </div>
        </div>
      </div>
    `;
  }

  if (ui.modal.type === 'feedback') {
    const task = state.tasks.find((t) => t.id === ui.modal.taskId);
    if (!task) return '';
    return `
      <div class="modal-backdrop">
        <div class="modal-card stack-md">
          <div class="row-between">
            <h3 style="margin:0">Task Feedback & Notes</h3>
            <button class="btn-secondary btn-sm" id="modal-close">Close</button>
          </div>
          <div class="muted"><strong>${escapeHtml(task.title)}</strong></div>
          <form id="feedback-form" class="stack-sm">
            <label class="field-label">How did the timing feel?</label>
            <select id="fb-rating">
              ${FEEDBACK_OPTIONS.map((o) => `<option value="${o}">${o}</option>`).join('')}
            </select>
            <label class="field-label">Optional Notes</label>
            <textarea id="fb-note" placeholder="Any tips for next time..."></textarea>
            <button type="submit" class="btn-primary btn-sm">Save Feedback</button>
          </form>
          <hr class="divider" style="margin:0.25rem 0"/>
          <div class="stack-sm">
            <div class="field-label">Logged Feedback (${task.feedback?.length || 0})</div>
            ${
              !task.feedback?.length
                ? `<div class="muted">No feedback logged yet.</div>`
                : task.feedback
                    .map(
                      (f) => `
                  <div style="background:var(--bg-subtle);padding:0.5rem;border-radius:var(--radius-sm)">
                    <span class="pill pill-oat">${escapeHtml(f.rating)}</span>
                    ${f.note ? `<div style="margin-top:0.25rem">${escapeHtml(f.note)}</div>` : ''}
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  if (ui.modal.type === 'task') {
    const t = ui.modal.taskId ? state.tasks.find((x) => x.id === ui.modal.taskId) : null;
    const otherTasks = state.tasks.filter((x) => x.id !== t?.id);
    return `
      <div class="modal-backdrop">
        <div class="modal-card stack-md">
          <div class="row-between">
            <h3 style="margin:0">${t ? 'Edit Task' : 'Add Task'}</h3>
            <button class="btn-secondary btn-sm" id="modal-close">Close</button>
          </div>
          <form id="task-form" class="stack-sm">
            <div>
              <label class="field-label">Task Title</label>
              <input type="text" id="tf-title" value="${escapeHtml(t?.title || '')}" required />
            </div>
            <div class="grid-cards grid-2">
              <div>
                <label class="field-label">Day</label>
                <select id="tf-day">
                  ${DAYS.map((d) => `<option value="${d}" ${t?.day === d ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="field-label">Duration (minutes)</label>
                <input type="number" id="tf-dur" min="5" value="${t?.durationMinutes || 20}" required />
              </div>
            </div>
            <div class="grid-cards grid-2">
              <div>
                <label class="field-label">Timeline Tag</label>
                <select id="tf-tag">
                  ${TIMELINE_TAGS.map((tg) => `<option value="${tg}" ${t?.timelineTag === tg ? 'selected' : ''}>${tg}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="field-label">Skill / Role</label>
                <select id="tf-skill">
                  <option value="">Any</option>
                  ${SKILL_ROLES.map((sk) => `<option value="${sk}" ${t?.skillRole === sk ? 'selected' : ''}>${sk}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label class="field-label">Depends On (Prerequisite Task)</label>
              <select id="tf-dep">
                <option value="">None</option>
                ${otherTasks
                  .map(
                    (o) =>
                      `<option value="${o.id}" ${t?.dependsOnTaskId === o.id ? 'selected' : ''}>${escapeHtml(o.title)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div>
              <label class="field-label">Pin Assignee (optional)</label>
              <select id="tf-pin">
                <option value="">Not pinned</option>
                ${state.staff
                  .map(
                    (s) =>
                      `<option value="${s.id}" ${t?.pinnedAssigneeId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <button type="submit" class="btn-primary">Save Task to Draft</button>
          </form>
        </div>
      </div>
    `;
  }

  if (ui.modal.type === 'recipe') {
    const r = ui.modal.recipeId ? state.recipes.find((x) => x.id === ui.modal.recipeId) : null;
    const ingText = (r?.ingredients || []).map((i) => `${i.quantity} | ${i.unit} | ${i.name}`).join('\n');
    const stepsText = (r?.steps || []).join('\n');
    return `
      <div class="modal-backdrop">
        <div class="modal-card stack-md">
          <div class="row-between">
            <h3 style="margin:0">${r ? 'Edit Recipe' : 'Add Recipe'}</h3>
            <button class="btn-secondary btn-sm" id="modal-close">Close</button>
          </div>
          <form id="recipe-form" class="stack-sm">
            <div>
              <label class="field-label">Recipe Name</label>
              <input type="text" id="rf-name" value="${escapeHtml(r?.name || '')}" required />
            </div>
            <div class="grid-cards grid-3">
              <div>
                <label class="field-label">Yield / Batch</label>
                <input type="number" id="rf-yield" min="1" value="${r?.yieldPerBatch || 12}" required />
              </div>
              <div>
                <label class="field-label">Yield Unit</label>
                <input type="text" id="rf-unit" value="${escapeHtml(r?.yieldUnit || 'servings')}" required />
              </div>
              <div>
                <label class="field-label">Multiplier</label>
                <input type="number" step="0.5" min="0.5" id="rf-mult" value="${r?.batchMultiplier || 1}" required />
              </div>
            </div>
            <div>
              <label class="field-label">Ingredients (one per line: qty | unit | name)</label>
              <textarea id="rf-ings" placeholder="500 | g | Bread flour">${escapeHtml(ingText)}</textarea>
            </div>
            <div>
              <label class="field-label">Prep Steps (one per line)</label>
              <textarea id="rf-steps">${escapeHtml(stepsText)}</textarea>
            </div>
            <div>
              <label class="field-label">Allergens (comma-separated)</label>
              <input type="text" id="rf-allergens" value="${escapeHtml((r?.allergens || []).join(', '))}" />
            </div>
            <button type="submit" class="btn-primary">Save Recipe to Draft</button>
          </form>
        </div>
      </div>
    `;
  }

  if (ui.modal.type === 'sheets-sync') {
    const shareUrl = syncUrl
      ? `${window.location.origin}${window.location.pathname}?syncUrl=${encodeURIComponent(syncUrl)}`
      : '';
    return `
      <div class="modal-backdrop">
        <div class="modal-card stack-md">
          <div class="row-between">
            <h3 style="margin:0">Google Sheets Database Sync</h3>
            <button class="btn-secondary btn-sm" id="modal-close">Close</button>
          </div>
          <p class="muted" style="margin:0">
            Paste your deployed Google Apps Script Web App URL from <strong>Home Cafe Ops DB</strong>.
            Data is always cached locally and synced to Google Sheets on every save or <strong>Submit Changes</strong>.
          </p>
          <form id="sheets-sync-form" class="stack-sm">
            <label class="field-label">Apps Script Web App URL</label>
            <input type="text" id="sheets-url-input" value="${escapeHtml(syncUrl)}" placeholder="https://script.google.com/macros/s/.../exec" />
            ${
              syncError
                ? `<div style="color:var(--blush-banner-text);font-size:0.85rem">Last error: ${escapeHtml(syncError)}</div>`
                : ''
            }
            <div class="row-between">
              <button type="button" class="btn-danger btn-sm" id="btn-disconnect-sheets" ${!syncUrl ? 'disabled' : ''}>Disconnect</button>
              <div class="row-gap">
                <button type="button" class="btn-secondary btn-sm" id="btn-push-sheets-now" ${!syncUrl ? 'disabled' : ''}>Push Local Data</button>
                <button type="submit" class="btn-primary btn-sm">Save & Sync</button>
              </div>
            </div>
          </form>
          ${
            shareUrl
              ? `<hr class="divider" style="margin:0.25rem 0"/>
                 <div class="stack-sm">
                   <label class="field-label">Helper Quick-Connect Link</label>
                   <input type="text" readonly value="${escapeHtml(shareUrl)}" id="helper-share-link" style="background:var(--bg-subtle);font-size:0.82rem" />
                   <button type="button" class="btn-secondary btn-sm" id="btn-copy-helper-link">Copy Helper Link</button>
                 </div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  return '';
}

function bindModalEvents(appEl, ctx) {
  const closeBtn = appEl.querySelector('#modal-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      ui.modal = null;
      render();
    });
  }

  if (!ui.modal) return;

  if (ui.modal.type === 'pin') {
    const unlock = () => {
      hostMode = true;
      draftState = cloneState(committedState);
      hasPendingChanges = false;
      ui.modal = null;
      render();
    };
    appEl.querySelector('#pin-quick-unlock')?.addEventListener('click', unlock);
    appEl.querySelector('#pin-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = appEl.querySelector('#pin-input').value.trim();
      if (val === (committedState.hostPin || '1234')) {
        unlock();
      } else {
        alert('Incorrect PIN (default is 1234).');
      }
    });
  }

  if (ui.modal.type === 'import-preview') {
    appEl.querySelector('#btn-confirm-import')?.addEventListener('click', () => {
      draftState = cloneState(ui.modal.data);
      hasPendingChanges = true;
      ui.modal = null;
      submitChanges();
    });
  }

  if (ui.modal.type === 'feedback') {
    appEl.querySelector('#feedback-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const rating = appEl.querySelector('#fb-rating').value;
      const note = appEl.querySelector('#fb-note').value.trim();
      const taskId = ui.modal.taskId;
      const apply = (s) => {
        const t = s.tasks.find((x) => x.id === taskId);
        if (!t) return;
        t.feedback = t.feedback || [];
        t.feedback.unshift({
          id: uid('fb'),
          rating,
          note,
          timestamp: new Date().toISOString()
        });
      };
      if (hostMode) ctx.mutateDraft(apply);
      else ctx.commitImmediate(apply);
    });
  }

  if (ui.modal.type === 'task') {
    appEl.querySelector('#task-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = appEl.querySelector('#tf-title').value.trim();
      const day = appEl.querySelector('#tf-day').value;
      const durationMinutes = Math.max(5, Number(appEl.querySelector('#tf-dur').value) || 15);
      const timelineTag = appEl.querySelector('#tf-tag').value;
      const skillRole = appEl.querySelector('#tf-skill').value;
      const dependsOnTaskId = appEl.querySelector('#tf-dep').value || null;
      const pinnedAssigneeId = appEl.querySelector('#tf-pin').value || null;
      const taskId = ui.modal.taskId;

      ctx.mutateDraft((draft) => {
        if (taskId) {
          const t = draft.tasks.find((x) => x.id === taskId);
          if (t) {
            Object.assign(t, {
              title,
              day,
              durationMinutes,
              timelineTag,
              skillRole,
              dependsOnTaskId,
              pinnedAssigneeId,
              assigneeId: pinnedAssigneeId || t.assigneeId
            });
          }
        } else {
          draft.tasks.push({
            id: uid('task'),
            title,
            recipeId: null,
            pairRole: null,
            day,
            durationMinutes,
            timelineTag,
            skillRole,
            dependsOnTaskId,
            assigneeId: pinnedAssigneeId || null,
            pinnedAssigneeId,
            keepUnassigned: false,
            status: 'ready',
            overrideUnlock: false,
            feedback: []
          });
        }
      });
      ui.modal = null;
      render();
    });
  }

  if (ui.modal.type === 'recipe') {
    appEl.querySelector('#recipe-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = appEl.querySelector('#rf-name').value.trim();
      const yieldPerBatch = Math.max(1, Number(appEl.querySelector('#rf-yield').value) || 1);
      const yieldUnit = appEl.querySelector('#rf-unit').value.trim() || 'servings';
      const batchMultiplier = Math.max(0.5, Number(appEl.querySelector('#rf-mult').value) || 1);
      const ingredients = appEl
        .querySelector('#rf-ings')
        .value.split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [q, u, n] = line.split('|').map((s) => s.trim());
          return { id: uid('ing'), quantity: Number(q) || 0, unit: u || '', name: n || line };
        });
      const steps = appEl
        .querySelector('#rf-steps')
        .value.split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const allergens = appEl
        .querySelector('#rf-allergens')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const recipeId = ui.modal.recipeId;
      ctx.mutateDraft((draft) => {
        if (recipeId) {
          const r = draft.recipes.find((x) => x.id === recipeId);
          if (r) {
            Object.assign(r, { name, yieldPerBatch, yieldUnit, batchMultiplier, ingredients, steps, allergens });
            syncRecipePairedTasks(draft, r, false);
          }
        } else {
          const newRec = {
            id: uid('rec'),
            name,
            yieldPerBatch,
            yieldUnit,
            batchMultiplier,
            prepMinutes: 45,
            weighMinutes: 15,
            defaultDay: 'Prep Day 2',
            defaultSkill: 'Baking & Assembly',
            allergens,
            dietaryNotes: '',
            ingredients,
            steps
          };
          draft.recipes.push(newRec);
          syncRecipePairedTasks(draft, newRec, true);
        }
      });
      ui.modal = null;
      render();
    });
  }
  if (ui.modal.type === 'sheets-sync') {
    appEl.querySelector('#sheets-sync-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = appEl.querySelector('#sheets-url-input').value.trim();
      syncUrl = setSyncUrl(val);
      ui.modal = null;
      if (syncUrl) {
        await pullFromSheets(true);
      } else {
        syncStatus = 'local';
        syncError = '';
        render();
      }
    });
    appEl.querySelector('#btn-disconnect-sheets')?.addEventListener('click', () => {
      syncUrl = setSyncUrl('');
      syncStatus = 'local';
      syncError = '';
      ui.modal = null;
      render();
    });
    appEl.querySelector('#btn-push-sheets-now')?.addEventListener('click', async () => {
      ui.modal = null;
      await pushToSheetsIfConfigured(committedState);
    });
    appEl.querySelector('#btn-copy-helper-link')?.addEventListener('click', async () => {
      const inp = appEl.querySelector('#helper-share-link');
      if (inp) {
        try {
          await navigator.clipboard.writeText(inp.value);
          alert('Helper link copied!');
        } catch {
          inp.select();
          document.execCommand('copy');
          alert('Helper link copied!');
        }
      }
    });
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

render();
if (syncUrl) {
  pullFromSheets(true);
}
