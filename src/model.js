export const SCHEMA_VERSION = 1;

export const DAYS = ['Prep Day 1', 'Prep Day 2', 'Prep Day 3', 'Day Of'];

export const TIMELINE_TAGS = [
  'Do First',
  'Needs Chill/Proof/Rest Time',
  'Last-Minute Assembly'
];

export const SKILL_ROLES = [
  'Mise en Place / Weighing',
  'Baking & Assembly',
  'Beverage Prep',
  'Packaging & Setup',
  'Hosting & Cleanup'
];

export const SHOPPING_CATEGORIES = [
  'Ingredients',
  'Cups & Lids',
  'Napkins & Packaging',
  'Misc Decor',
  'Hosting Supplies'
];

export const RUN_OF_SHOW_PHASES = [
  'T-90 min',
  'T-45 min',
  'T-15 min',
  'Doors Open',
  'Wind-Down/Cleanup'
];

export const FEEDBACK_OPTIONS = [
  'Faster than expected',
  'Right on time',
  'Took longer'
];

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}

export function formatQty(val) {
  const num = Number(val);
  if (Number.isNaN(num)) return String(val ?? '');
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
}

export function createSeedData() {
  const staff = [
    {
      id: 'staff_sam',
      name: 'Sam (Host)',
      skills: ['Baking & Assembly', 'Beverage Prep', 'Hosting & Cleanup'],
      availability: {
        'Prep Day 1': 3,
        'Prep Day 2': 4,
        'Prep Day 3': 4,
        'Day Of': 6
      }
    },
    {
      id: 'staff_bob',
      name: 'Bob',
      skills: ['Mise en Place / Weighing', 'Baking & Assembly', 'Packaging & Setup'],
      availability: {
        'Prep Day 1': 2,
        'Prep Day 2': 3,
        'Prep Day 3': 3,
        'Day Of': 5
      }
    },
    {
      id: 'staff_maya',
      name: 'Maya',
      skills: ['Beverage Prep', 'Packaging & Setup', 'Hosting & Cleanup'],
      availability: {
        'Prep Day 1': 1.5,
        'Prep Day 2': 2,
        'Prep Day 3': 3,
        'Day Of': 5
      }
    }
  ];

  const recipes = [
    {
      id: 'rec_cardamom_buns',
      name: 'Cardamom Morning Buns',
      yieldPerBatch: 12,
      yieldUnit: 'buns',
      batchMultiplier: 2,
      prepMinutes: 75,
      weighMinutes: 25,
      defaultDay: 'Prep Day 2',
      defaultSkill: 'Baking & Assembly',
      allergens: ['Wheat/Gluten', 'Dairy', 'Eggs'],
      dietaryNotes: 'Contains butter, milk, and enriched bread flour.',
      ingredients: [
        { id: 'ing_1', name: 'Bread flour', quantity: 500, unit: 'g' },
        { id: 'ing_2', name: 'Whole milk (warm)', quantity: 240, unit: 'ml' },
        { id: 'ing_3', name: 'Unsalted butter', quantity: 115, unit: 'g' },
        { id: 'ing_4', name: 'Freshly ground cardamom', quantity: 12, unit: 'g' },
        { id: 'ing_5', name: 'Brown sugar', quantity: 100, unit: 'g' }
      ],
      steps: [
        'Bloom yeast in warm milk for 5 minutes.',
        'Knead flour, sugar, cardamom, and butter until smooth.',
        'Bulk ferment 60 min, shape into knots, and cold-proof overnight.',
        'Bake at 375°F (190°C) for 18–20 minutes until golden.'
      ]
    },
    {
      id: 'rec_matcha_puffs',
      name: 'Matcha Cream Puffs',
      yieldPerBatch: 16,
      yieldUnit: 'puffs',
      batchMultiplier: 1,
      prepMinutes: 60,
      weighMinutes: 20,
      defaultDay: 'Prep Day 3',
      defaultSkill: 'Baking & Assembly',
      allergens: ['Wheat/Gluten', 'Dairy', 'Eggs'],
      dietaryNotes: 'Ceremonial matcha diplomat cream; keep chilled.',
      ingredients: [
        { id: 'ing_6', name: 'Pastry flour', quantity: 130, unit: 'g' },
        { id: 'ing_7', name: 'Eggs', quantity: 4, unit: 'pcs' },
        { id: 'ing_8', name: 'Heavy cream', quantity: 350, unit: 'ml' },
        { id: 'ing_9', name: 'Ceremonial matcha powder', quantity: 14, unit: 'g' }
      ],
      steps: [
        'Cook choux paste on stovetop, cool slightly, and beat in eggs.',
        'Pipe onto parchment and bake until hollow and crisp.',
        'Whip matcha pastry cream and pipe into cooled shells on Day Of.'
      ]
    },
    {
      id: 'rec_espresso_tonic',
      name: 'Brown Sugar Espresso Syrup',
      yieldPerBatch: 20,
      yieldUnit: 'drinks',
      batchMultiplier: 1,
      prepMinutes: 25,
      weighMinutes: 10,
      defaultDay: 'Prep Day 1',
      defaultSkill: 'Beverage Prep',
      allergens: [],
      dietaryNotes: 'Vegan & gluten-free. Store in glass bottle.',
      ingredients: [
        { id: 'ing_10', name: 'Dark brown sugar', quantity: 300, unit: 'g' },
        { id: 'ing_11', name: 'Filtered water', quantity: 300, unit: 'ml' },
        { id: 'ing_12', name: 'Vanilla bean paste', quantity: 10, unit: 'g' }
      ],
      steps: [
        'Simmer brown sugar and water until dissolved.',
        'Remove from heat, stir in vanilla bean paste, and chill.'
      ]
    }
  ];

  const tasks = [
    // Paired tasks for Cardamom Morning Buns
    {
      id: 'task_weigh_buns',
      title: 'Weigh & Stage Ingredients — Cardamom Morning Buns',
      recipeId: 'rec_cardamom_buns',
      pairRole: 'weigh',
      day: 'Prep Day 1',
      durationMinutes: 25,
      timelineTag: 'Do First',
      skillRole: 'Mise en Place / Weighing',
      dependsOnTaskId: null,
      assigneeId: 'staff_bob',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'done',
      overrideUnlock: false,
      feedback: [
        {
          id: 'fb_1',
          rating: 'Right on time',
          note: 'Pre-ground cardamom pods took ~5 min extra.',
          author: 'Bob',
          timestamp: '2026-11-27T10:15:00Z'
        }
      ]
    },
    {
      id: 'task_make_buns',
      title: 'Make Recipe — Cardamom Morning Buns',
      recipeId: 'rec_cardamom_buns',
      pairRole: 'make',
      day: 'Prep Day 2',
      durationMinutes: 75,
      timelineTag: 'Needs Chill/Proof/Rest Time',
      skillRole: 'Baking & Assembly',
      dependsOnTaskId: 'task_weigh_buns',
      assigneeId: 'staff_bob',
      pinnedAssigneeId: 'staff_bob',
      keepUnassigned: false,
      status: 'in_progress',
      overrideUnlock: false,
      feedback: []
    },

    // Paired tasks for Matcha Cream Puffs
    {
      id: 'task_weigh_puffs',
      title: 'Weigh & Stage Ingredients — Matcha Cream Puffs',
      recipeId: 'rec_matcha_puffs',
      pairRole: 'weigh',
      day: 'Prep Day 2',
      durationMinutes: 20,
      timelineTag: 'Do First',
      skillRole: 'Mise en Place / Weighing',
      dependsOnTaskId: null,
      assigneeId: 'staff_bob',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },
    {
      id: 'task_make_puffs',
      title: 'Make Recipe — Matcha Cream Puffs',
      recipeId: 'rec_matcha_puffs',
      pairRole: 'make',
      day: 'Prep Day 3',
      durationMinutes: 60,
      timelineTag: 'Needs Chill/Proof/Rest Time',
      skillRole: 'Baking & Assembly',
      dependsOnTaskId: 'task_weigh_puffs',
      assigneeId: 'staff_sam',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },

    // Paired tasks for Brown Sugar Espresso Syrup
    {
      id: 'task_weigh_syrup',
      title: 'Weigh & Stage Ingredients — Brown Sugar Espresso Syrup',
      recipeId: 'rec_espresso_tonic',
      pairRole: 'weigh',
      day: 'Prep Day 1',
      durationMinutes: 10,
      timelineTag: 'Do First',
      skillRole: 'Mise en Place / Weighing',
      dependsOnTaskId: null,
      assigneeId: 'staff_maya',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'done',
      overrideUnlock: false,
      feedback: []
    },
    {
      id: 'task_make_syrup',
      title: 'Make Recipe — Brown Sugar Espresso Syrup',
      recipeId: 'rec_espresso_tonic',
      pairRole: 'make',
      day: 'Prep Day 1',
      durationMinutes: 25,
      timelineTag: 'Needs Chill/Proof/Rest Time',
      skillRole: 'Beverage Prep',
      dependsOnTaskId: 'task_weigh_syrup',
      assigneeId: 'staff_maya',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },

    // Required default operational tasks
    {
      id: 'task_clean_house',
      title: 'Clean the house',
      recipeId: null,
      pairRole: null,
      day: 'Prep Day 3',
      durationMinutes: 60,
      timelineTag: 'Do First',
      skillRole: 'Hosting & Cleanup',
      dependsOnTaskId: null,
      assigneeId: 'staff_maya',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },
    {
      id: 'task_restock_1',
      title: 'Restocking the pastries — 1 hour mark',
      recipeId: null,
      pairRole: null,
      day: 'Day Of',
      durationMinutes: 15,
      timelineTag: 'Last-Minute Assembly',
      skillRole: 'Packaging & Setup',
      dependsOnTaskId: null,
      assigneeId: 'staff_bob',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },
    {
      id: 'task_restock_2',
      title: 'Restocking the pastries — 2 hour mark',
      recipeId: null,
      pairRole: null,
      day: 'Day Of',
      durationMinutes: 15,
      timelineTag: 'Last-Minute Assembly',
      skillRole: 'Packaging & Setup',
      dependsOnTaskId: null,
      assigneeId: 'staff_bob',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },
    {
      id: 'task_restock_3',
      title: 'Restocking the pastries — 3 hour mark',
      recipeId: null,
      pairRole: null,
      day: 'Day Of',
      durationMinutes: 15,
      timelineTag: 'Last-Minute Assembly',
      skillRole: 'Packaging & Setup',
      dependsOnTaskId: null,
      assigneeId: null,
      pinnedAssigneeId: null,
      keepUnassigned: true,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },
    {
      id: 'task_dish_1',
      title: 'Dishwasher — 1 hour mark',
      recipeId: null,
      pairRole: null,
      day: 'Day Of',
      durationMinutes: 15,
      timelineTag: 'Last-Minute Assembly',
      skillRole: 'Hosting & Cleanup',
      dependsOnTaskId: null,
      assigneeId: 'staff_maya',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },
    {
      id: 'task_dish_2',
      title: 'Dishwasher — 2 hour mark',
      recipeId: null,
      pairRole: null,
      day: 'Day Of',
      durationMinutes: 15,
      timelineTag: 'Last-Minute Assembly',
      skillRole: 'Hosting & Cleanup',
      dependsOnTaskId: null,
      assigneeId: 'staff_maya',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    },
    {
      id: 'task_dish_3',
      title: 'Dishwasher — 3 hour mark',
      recipeId: null,
      pairRole: null,
      day: 'Day Of',
      durationMinutes: 20,
      timelineTag: 'Last-Minute Assembly',
      skillRole: 'Hosting & Cleanup',
      dependsOnTaskId: null,
      assigneeId: 'staff_sam',
      pinnedAssigneeId: null,
      keepUnassigned: false,
      status: 'ready',
      overrideUnlock: false,
      feedback: []
    }
  ];

  const shopping = [
    {
      id: 'shop_1',
      name: 'Bread flour (2kg bag)',
      category: 'Ingredients',
      quantity: '2 bags',
      checked: true,
      note: 'Already have half a bag in pantry.'
    },
    {
      id: 'shop_2',
      name: 'Ceremonial matcha powder',
      category: 'Ingredients',
      quantity: '60g tin',
      checked: false,
      note: 'Check tea drawer before ordering.'
    },
    {
      id: 'shop_3',
      name: '12oz clear iced drink cups + dome lids',
      category: 'Cups & Lids',
      quantity: '50 pack',
      checked: false,
      note: 'Need strawless sip lids if available.'
    },
    {
      id: 'shop_4',
      name: 'Kraft pastry boxes & parchment sheets',
      category: 'Napkins & Packaging',
      quantity: '30 boxes',
      checked: false,
      note: 'Stamp with home cafe logo on Prep Day 3.'
    },
    {
      id: 'shop_5',
      name: 'Dried eucalyptus & bud vases',
      category: 'Misc Decor',
      quantity: '3 bunches',
      checked: true,
      note: 'Picked up from trader joes.'
    },
    {
      id: 'shop_6',
      name: 'Sanitizer spray & microfiber cloths',
      category: 'Hosting Supplies',
      quantity: '1 set',
      checked: false,
      note: 'Keep extra cloths under espresso bar.'
    }
  ];

  const runOfShow = [
    { id: 'ros_1', phase: 'T-90 min', text: 'Turn on espresso machine & calibrate grinder', done: false },
    { id: 'ros_2', phase: 'T-90 min', text: 'Pipe matcha cream into choux shells & chill', done: false },
    { id: 'ros_3', phase: 'T-45 min', text: 'Set out pastry display, tongs, & allergen cards', done: false },
    { id: 'ros_4', phase: 'T-15 min', text: 'Brew batch filter coffee & start ambient playlist', done: false },
    { id: 'ros_5', phase: 'Doors Open', text: 'Welcome guests, track 1hr/2hr/3hr restock & dishwasher', done: false },
    { id: 'ros_6', phase: 'Wind-Down/Cleanup', text: 'Pack leftover pastries, run final dishwasher load, wipe bar', done: false }
  ];

  const wrapUp = {
    leftovers: '6 Cardamom Morning Buns left — froze 4, gifted 2 to neighbors.',
    postEventNotes: 'Brown sugar espresso tonic was the crowd favorite. Next time double the syrup batch.'
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    hostPin: '1234',
    recipes,
    staff,
    tasks,
    shopping,
    runOfShow,
    wrapUp
  };
}

export function migrateAndNormalizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Backup file must be a JSON object.');
  }
  const seed = createSeedData();
  const version = Number(raw.schemaVersion ?? 1);
  if (Number.isNaN(version) || version < 1) {
    throw new Error('Invalid or unsupported schemaVersion.');
  }

  const staff = Array.isArray(raw.staff)
    ? raw.staff.map((s) => ({
        id: String(s.id || uid('staff')),
        name: String(s.name || 'Unnamed Helper'),
        skills: Array.isArray(s.skills) ? s.skills.filter((sk) => SKILL_ROLES.includes(sk)) : [],
        availability: {
          'Prep Day 1': Number(s.availability?.['Prep Day 1'] ?? 2),
          'Prep Day 2': Number(s.availability?.['Prep Day 2'] ?? 2),
          'Prep Day 3': Number(s.availability?.['Prep Day 3'] ?? 2),
          'Day Of': Number(s.availability?.['Day Of'] ?? 4)
        }
      }))
    : seed.staff;

  const recipes = Array.isArray(raw.recipes)
    ? raw.recipes.map((r) => ({
        id: String(r.id || uid('rec')),
        name: String(r.name || 'Untitled Recipe'),
        yieldPerBatch: Number(r.yieldPerBatch ?? 1),
        yieldUnit: String(r.yieldUnit || 'servings'),
        batchMultiplier: Math.max(0.5, Number(r.batchMultiplier ?? 1)),
        prepMinutes: Math.max(5, Number(r.prepMinutes ?? 30)),
        weighMinutes: Math.max(5, Number(r.weighMinutes ?? 15)),
        defaultDay: DAYS.includes(r.defaultDay) ? r.defaultDay : 'Prep Day 2',
        defaultSkill: SKILL_ROLES.includes(r.defaultSkill) ? r.defaultSkill : 'Baking & Assembly',
        allergens: Array.isArray(r.allergens) ? r.allergens.map(String) : [],
        dietaryNotes: String(r.dietaryNotes || ''),
        ingredients: Array.isArray(r.ingredients)
          ? r.ingredients.map((ing) => ({
              id: String(ing.id || uid('ing')),
              name: String(ing.name || ''),
              quantity: Number(ing.quantity ?? 0),
              unit: String(ing.unit || '')
            }))
          : [],
        steps: Array.isArray(r.steps) ? r.steps.map(String) : []
      }))
    : seed.recipes;

  const tasks = Array.isArray(raw.tasks)
    ? raw.tasks.map((t) => ({
        id: String(t.id || uid('task')),
        title: String(t.title || 'Untitled Task'),
        recipeId: t.recipeId ? String(t.recipeId) : null,
        pairRole: t.pairRole === 'weigh' || t.pairRole === 'make' ? t.pairRole : null,
        day: DAYS.includes(t.day) ? t.day : 'Prep Day 1',
        durationMinutes: Math.max(5, Number(t.durationMinutes ?? 15)),
        timelineTag: TIMELINE_TAGS.includes(t.timelineTag) ? t.timelineTag : 'Do First',
        skillRole: SKILL_ROLES.includes(t.skillRole) ? t.skillRole : '',
        dependsOnTaskId: t.dependsOnTaskId ? String(t.dependsOnTaskId) : null,
        assigneeId: t.assigneeId ? String(t.assigneeId) : null,
        pinnedAssigneeId: t.pinnedAssigneeId ? String(t.pinnedAssigneeId) : null,
        keepUnassigned: Boolean(t.keepUnassigned),
        status: ['ready', 'in_progress', 'done'].includes(t.status) ? t.status : 'ready',
        overrideUnlock: Boolean(t.overrideUnlock),
        feedback: Array.isArray(t.feedback) ? t.feedback : []
      }))
    : seed.tasks;

  const shopping = Array.isArray(raw.shopping)
    ? raw.shopping.map((item) => ({
        id: String(item.id || uid('shop')),
        name: String(item.name || 'Item'),
        category: SHOPPING_CATEGORIES.includes(item.category) ? item.category : 'Ingredients',
        quantity: String(item.quantity || ''),
        checked: Boolean(item.checked),
        note: String(item.note || '')
      }))
    : seed.shopping;

  const runOfShow = Array.isArray(raw.runOfShow)
    ? raw.runOfShow.map((r) => ({
        id: String(r.id || uid('ros')),
        phase: RUN_OF_SHOW_PHASES.includes(r.phase) ? r.phase : 'T-90 min',
        text: String(r.text || ''),
        done: Boolean(r.done)
      }))
    : seed.runOfShow;

  const wrapUp = {
    leftovers: String(raw.wrapUp?.leftovers ?? ''),
    postEventNotes: String(raw.wrapUp?.postEventNotes ?? '')
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    hostPin: String(raw.hostPin || '1234'),
    recipes,
    staff,
    tasks,
    shopping,
    runOfShow,
    wrapUp
  };
}

export function getTaskBlockInfo(task, state) {
  if (!task.dependsOnTaskId || task.overrideUnlock) {
    return { blocked: false, reason: '' };
  }
  const prereq = state.tasks.find((t) => t.id === task.dependsOnTaskId);
  if (!prereq || prereq.status === 'done') {
    return { blocked: false, reason: '' };
  }
  const prereqStaff = state.staff.find((s) => s.id === prereq.assigneeId);
  const who = prereqStaff ? prereqStaff.name : 'Unassigned';
  return {
    blocked: true,
    reason: `Blocked until "${prereq.title}" is completed by ${who}`
  };
}

export function getStaffDayMinutes(staffId, day, tasks) {
  return tasks
    .filter((t) => t.assigneeId === staffId && t.day === day)
    .reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);
}

export function autoAssignTasks(state) {
  const nextTasks = state.tasks.map((t) => ({ ...t }));
  const staffMap = new Map(state.staff.map((s) => [s.id, s]));

  // Track assigned minutes per staff per day
  const load = {};
  for (const s of state.staff) {
    load[s.id] = {};
    for (const d of DAYS) load[s.id][d] = 0;
  }

  // First pass: lock in pinned, keepUnassigned, or already done tasks
  for (const t of nextTasks) {
    if (t.keepUnassigned) {
      t.assigneeId = null;
      continue;
    }
    if (t.pinnedAssigneeId && staffMap.has(t.pinnedAssigneeId)) {
      t.assigneeId = t.pinnedAssigneeId;
      load[t.pinnedAssigneeId][t.day] += t.durationMinutes;
      continue;
    }
    if (t.status === 'done' && t.assigneeId && staffMap.has(t.assigneeId)) {
      load[t.assigneeId][t.day] += t.durationMinutes;
      continue;
    }
    // Reset non-pinned, non-done tasks for fresh placement
    t.assigneeId = null;
  }

  // Second pass: place remaining tasks
  for (const t of nextTasks) {
    if (t.keepUnassigned || t.pinnedAssigneeId || t.status === 'done') continue;

    const candidates = state.staff
      .filter((s) => {
        const capMin = (Number(s.availability?.[t.day]) || 0) * 60;
        const usedMin = load[s.id]?.[t.day] || 0;
        return usedMin + t.durationMinutes <= capMin;
      })
      .sort((a, b) => {
        const aMatch = t.skillRole && a.skills.includes(t.skillRole) ? 1 : 0;
        const bMatch = t.skillRole && b.skills.includes(t.skillRole) ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
        return (load[a.id][t.day] || 0) - (load[b.id][t.day] || 0);
      });

    if (candidates.length > 0) {
      const chosen = candidates[0];
      t.assigneeId = chosen.id;
      load[chosen.id][t.day] += t.durationMinutes;
    } else {
      // Unplaceable -> stays in Unassigned queue
      t.assigneeId = null;
    }
  }

  return nextTasks;
}
