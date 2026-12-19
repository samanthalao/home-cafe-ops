import {
  createSeedData,
  migrateAndNormalizeState,
  uid,
  DAYS
} from './model.js';

const STORAGE_KEY = 'home_cafe_ops_state_v1';

export const SUPABASE_URL = 'https://lpbzjwpbgtghptmdpwat.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_NLNxG5hHdwkimakA66yG0A_cJk32Xer';
const SUPABASE_TABLE = 'cafe_ops_state';
const STATE_ROW_ID = 'default';

export async function fetchRemoteState() {
  const endpoint = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(STATE_ROW_ID)}&select=data,updated_at`;
  const res = await fetch(endpoint, {
    method: 'GET',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Accept: 'application/json'
    }
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} from Supabase${text ? `: ${text}` : ''}`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.data) {
    return { ok: true, state: null, updatedAt: null };
  }
  return {
    ok: true,
    state: migrateAndNormalizeState(rows[0].data),
    updatedAt: rows[0].updated_at || null
  };
}

export async function pushRemoteState(state) {
  const endpoint = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?on_conflict=id`;
  const now = new Date().toISOString();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation'
    },
    body: JSON.stringify({
      id: STATE_ROW_ID,
      schema_version: Number(state?.schemaVersion || 1),
      data: state,
      updated_at: now
    })
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} saving to Supabase${text ? `: ${text}` : ''}`);
  }
  const rows = await res.json().catch(() => []);
  return {
    ok: true,
    updatedAt: rows?.[0]?.updated_at || now
  };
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
