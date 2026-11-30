import {
  createSeedData,
  migrateAndNormalizeState,
  uid,
  DAYS
} from './model.js';

const STORAGE_KEY = 'home_cafe_ops_state_v1';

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
