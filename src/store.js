import {
  createSeedData,
  migrateAndNormalizeState,
  uid,
  DAYS
} from './model.js';

const STORAGE_KEY = 'home_cafe_ops_state_v1';
const SYNC_URL_KEY = 'home_cafe_ops_sheets_url_v1';

function getDefaultSyncUrl() {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return host === 'localhost' || host === '127.0.0.1' ? '/api/state' : '';
}

export function getSyncUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('syncUrl');
    if (fromQuery && fromQuery.startsWith('https://')) {
      localStorage.setItem(SYNC_URL_KEY, fromQuery.trim());
      return fromQuery.trim();
    }
    const saved = localStorage.getItem(SYNC_URL_KEY);
    if (saved === '__disabled__') return '';
    return (saved || getDefaultSyncUrl()).trim();
  } catch {
    return getDefaultSyncUrl();
  }
}

export function setSyncUrl(url) {
  const cleaned = String(url || '').trim();
  if (cleaned) {
    localStorage.setItem(SYNC_URL_KEY, cleaned);
    return cleaned;
  }
  localStorage.setItem(SYNC_URL_KEY, '__disabled__');
  return '';
}

export async function fetchRemoteState(syncUrl) {
  if (!syncUrl) return { ok: false, error: 'No sync URL configured' };
  const res = await fetch(syncUrl, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from Google Sheets`);
  }
  const data = await res.json();
  if (!data || !data.ok) {
    throw new Error(data?.error || 'Unexpected response from Google Sheets');
  }
  return {
    ok: true,
    state: data.state ? migrateAndNormalizeState(data.state) : null,
    updatedAt: data.updatedAt || null
  };
}

export async function pushRemoteState(syncUrl, state) {
  if (!syncUrl) return { ok: false, error: 'No sync URL configured' };
  // text/plain avoids CORS preflight (OPTIONS) with Google Apps Script Web Apps
  const res = await fetch(syncUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(state)
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saving to Google Sheets`);
  }
  const data = await res.json();
  if (!data || !data.ok) {
    throw new Error(data?.error || 'Failed to save to Google Sheets');
  }
  return { ok: true, updatedAt: data.updatedAt || new Date().toISOString() };
}

export function loadCommittedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    return migrateAndNormalizeState(JSON.parse(raw));
  } catch {
    return createSeedData();
  }
}

export function saveCommittedState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export function syncRecipePairedTasks(state, recipe, isNew = false) {
  const weighTitle = `Weigh & Stage Ingredients — ${recipe.name}`;
  const makeTitle = `Make Recipe — ${recipe.name}`;

  let weighTask = state.tasks.find(
    (t) => t.recipeId === recipe.id && t.pairRole === 'weigh'
  );
  let makeTask = state.tasks.find(
    (t) => t.recipeId === recipe.id && t.pairRole === 'make'
  );

  if (!weighTask) {
    const dayIdx = Math.max(0, DAYS.indexOf(recipe.defaultDay) - 1);
    weighTask = {
      id: uid('task'),
      title: weighTitle,
      recipeId: recipe.id,
      pairRole: 'weigh',
      day: DAYS[dayIdx] || 'Prep Day 1',
      durationMinutes: Number(recipe.weighMinutes) || 15,
      timelineTag: 'Do First',
      skillRole: 'Mise en Place / Weighing',
      dependsOnTaskId: null,
      assigneeId: null,
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    };
    state.tasks.push(weighTask);
  } else {
    weighTask.title = weighTitle;
    if (isNew) {
      weighTask.durationMinutes = Number(recipe.weighMinutes) || weighTask.durationMinutes;
    }
  }

  if (!makeTask) {
    makeTask = {
      id: uid('task'),
      title: makeTitle,
      recipeId: recipe.id,
      pairRole: 'make',
      day: recipe.defaultDay || 'Prep Day 2',
      durationMinutes: Number(recipe.prepMinutes) || 45,
      timelineTag: 'Needs Chill/Proof/Rest Time',
      skillRole: recipe.defaultSkill || 'Baking & Assembly',
      dependsOnTaskId: weighTask.id,
      assigneeId: null,
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    };
    state.tasks.push(makeTask);
  } else {
    makeTask.title = makeTitle;
    if (!makeTask.dependsOnTaskId) {
      makeTask.dependsOnTaskId = weighTask.id;
    }
  }
}

export function deleteRecipeAndTasks(state, recipeId) {
  state.recipes = state.recipes.filter((r) => r.id !== recipeId);
  const removedIds = new Set(
    state.tasks.filter((t) => t.recipeId === recipeId).map((t) => t.id)
  );
  state.tasks = state.tasks
    .filter((t) => t.recipeId !== recipeId)
    .map((t) =>
      removedIds.has(t.dependsOnTaskId) ? { ...t, dependsOnTaskId: null } : t
    );
}

export function cleanupDeletedStaff(state, staffId) {
  state.staff = state.staff.filter((s) => s.id !== staffId);
  state.tasks = state.tasks.map((t) => ({
    ...t,
    assigneeId: t.assigneeId === staffId ? null : t.assigneeId,
    pinnedAssigneeId: t.pinnedAssigneeId === staffId ? null : t.pinnedAssigneeId
  }));
}

export function downloadJsonBackup(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `home-cafe-ops-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
