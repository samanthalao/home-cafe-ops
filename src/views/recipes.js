import { formatQty } from '../model.js';
import { deleteRecipeAndTasks } from '../store.js';

export function renderRecipesView(ctx) {
  const { state, hostMode } = ctx;

  return `
    <div class="stack-md">
      <div class="card row-between">
        <div>
          <strong>Recipes & Batch Scaling</strong>
          <div class="muted">Adjust batch multiplier to scale ingredient quantities. Each recipe automatically maintains a paired Weigh & Stage + Make Recipe task.</div>
        </div>
        ${
          hostMode
            ? `<button class="btn-primary btn-sm" id="btn-add-recipe">+ Add Recipe</button>`
            : `<span class="muted">Host / Edit Mode required to edit recipes</span>`
        }
      </div>

      <div class="grid-cards grid-2">
        ${state.recipes
          .map((r) => {
            const mult = Number(r.batchMultiplier) || 1;
            const totalYield = formatQty(r.yieldPerBatch * mult);
            const weighTask = state.tasks.find((t) => t.recipeId === r.id && t.pairRole === 'weigh');
            const makeTask = state.tasks.find((t) => t.recipeId === r.id && t.pairRole === 'make');

            return `
              <div class="card stack-md">
                <div class="row-between">
                  <div>
                    <h3 style="margin:0;font-size:1.15rem">${escapeHtml(r.name)}</h3>
                    <div class="muted">${totalYield} ${escapeHtml(r.yieldUnit)} (${mult}x batch)</div>
                  </div>
                  ${
                    hostMode
                      ? `<div class="row-gap">
                          <button class="btn-secondary btn-sm" data-edit-recipe="${r.id}">Edit</button>
                          <button class="btn-danger btn-sm" data-delete-recipe="${r.id}">Del</button>
                        </div>`
                      : ''
                  }
                </div>

                <div class="row-gap">
                  <span class="field-label" style="margin:0">Batch Multiplier:</span>
                  ${[1, 2, 3]
                    .map(
                      (m) => `
                    <button class="btn-sm ${mult === m ? 'btn-primary' : 'btn-secondary'}"
                      data-set-mult="${r.id}" data-mult="${m}" ${!hostMode ? 'disabled' : ''}>
                      ${m}x
                    </button>
                  `
                    )
                    .join('')}
                  <input type="number" step="0.5" min="0.5" value="${mult}"
                    data-custom-mult="${r.id}" style="width:76px" ${!hostMode ? 'disabled' : ''} />
                </div>

                <div>
                  <div class="field-label">Scaled Ingredients (${mult}x)</div>
                  <ul style="margin:0.25rem 0 0;padding-left:1.25rem">
                    ${r.ingredients
                      .map(
                        (ing) =>
                          `<li><strong>${formatQty(ing.quantity * mult)} ${escapeHtml(ing.unit)}</strong> ${escapeHtml(ing.name)}</li>`
                      )
                      .join('')}
                  </ul>
                </div>

                <div>
                  <div class="field-label">Prep Steps</div>
                  <ol style="margin:0.25rem 0 0;padding-left:1.25rem">
                    ${r.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
                  </ol>
                </div>

                <div class="row-gap">
                  ${
                    r.allergens.length
                      ? r.allergens.map((a) => `<span class="pill pill-blush">${escapeHtml(a)}</span>`).join('')
                      : `<span class="pill pill-sage">No Major Allergens</span>`
                  }
                </div>

                <div class="card" style="background:var(--bg-subtle);padding:0.65rem">
                  <div class="field-label">Paired Tasks</div>
                  <div class="muted" style="font-size:0.84rem">
                    1. Weigh & Stage: <strong>${weighTask ? weighTask.status : 'missing'}</strong> (${weighTask?.day || '-'})<br/>
                    2. Make Recipe: <strong>${makeTask ? makeTask.status : 'missing'}</strong> (${makeTask?.day || '-'})
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

export function bindRecipesEvents(root, ctx) {
  if (!ctx.hostMode) return;

  const addBtn = root.querySelector('#btn-add-recipe');
  if (addBtn) addBtn.addEventListener('click', () => ctx.openRecipeModal(null));

  root.querySelectorAll('[data-edit-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.openRecipeModal(btn.dataset.editRecipe));
  });

  root.querySelectorAll('[data-delete-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deleteRecipe;
      ctx.mutateDraft((draft) => deleteRecipeAndTasks(draft, id));
    });
  });

  root.querySelectorAll('[data-set-mult]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.setMult;
      const mult = Number(btn.dataset.mult);
      ctx.mutateDraft((draft) => {
        const r = draft.recipes.find((x) => x.id === id);
        if (r) r.batchMultiplier = mult;
      });
    });
  });

  root.querySelectorAll('[data-custom-mult]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const id = inp.dataset.customMult;
      const val = Math.max(0.5, Number(inp.value) || 1);
      ctx.mutateDraft((draft) => {
        const r = draft.recipes.find((x) => x.id === id);
        if (r) r.batchMultiplier = val;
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
