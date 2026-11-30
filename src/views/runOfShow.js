import { RUN_OF_SHOW_PHASES, uid } from '../model.js';

export function renderRunOfShowView(ctx) {
  const { state, hostMode } = ctx;

  return `
    <div class="stack-md">
      <div class="section-banner banner-sage">Day-Of Run-of-Show & Buffer Checklist</div>

      ${
        hostMode
          ? `<div class="card">
              <form id="add-ros-form" class="row-gap">
                <select id="ros-phase" style="max-width:190px">
                  ${RUN_OF_SHOW_PHASES.map((p) => `<option value="${p}">${p}</option>`).join('')}
                </select>
                <input type="text" id="ros-text" placeholder="Add run-of-show step..." required style="flex:1;min-width:200px" />
                <button type="submit" class="btn-primary btn-sm">+ Add Step</button>
              </form>
            </div>`
          : ''
      }

      <div class="grid-cards grid-2">
        ${RUN_OF_SHOW_PHASES.map((phase) => {
          const items = state.runOfShow.filter((r) => r.phase === phase);
          return `
            <div class="card stack-sm">
              <strong>${phase}</strong>
              ${
                items.length === 0
                  ? `<div class="muted">No items for ${phase}.</div>`
                  : items
                      .map(
                        (item) => `
                    <div class="row-between">
                      <label class="checkbox-row" style="flex:1;cursor:pointer">
                        <input type="checkbox" data-ros-toggle="${item.id}" ${item.done ? 'checked' : ''} />
                        <span style="${item.done ? 'text-decoration:line-through;color:var(--text-muted)' : ''}">
                          ${escapeHtml(item.text)}
                        </span>
                      </label>
                      ${
                        hostMode
                          ? `<button class="btn-danger btn-sm" data-ros-del="${item.id}">Del</button>`
                          : ''
                      }
                    </div>
                  `
                      )
                      .join('')
              }
            </div>
          `;
        }).join('')}
      </div>

      <div class="section-banner banner-oat">Dietary & Allergen Reference</div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Menu Item</th>
              <th>Allergens</th>
              <th>Dietary Notes</th>
            </tr>
          </thead>
          <tbody>
            ${state.recipes
              .map(
                (r) => `
              <tr>
                <td><strong>${escapeHtml(r.name)}</strong></td>
                <td>
                  ${
                    r.allergens.length
                      ? r.allergens.map((a) => `<span class="pill pill-blush">${escapeHtml(a)}</span>`).join(' ')
                      : `<span class="pill pill-sage">None listed</span>`
                  }
                </td>
                <td class="muted">${escapeHtml(r.dietaryNotes || '—')}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="section-banner banner-gray">Leftovers & Post-Event Wrap-Up Notes</div>
      <div class="card stack-md">
        <div>
          <label class="field-label">Leftovers Log</label>
          <textarea id="wrapup-leftovers" placeholder="Record leftover quantities, freezing, or gifting...">${escapeHtml(
            state.wrapUp.leftovers
          )}</textarea>
        </div>
        <div>
          <label class="field-label">Post-Event Notes & Next-Time Improvements</label>
          <textarea id="wrapup-notes" placeholder="What sold out, what took longer, equipment notes...">${escapeHtml(
            state.wrapUp.postEventNotes
          )}</textarea>
        </div>
      </div>
    </div>
  `;
}

export function bindRunOfShowEvents(root, ctx) {
  const apply = (fn) => (ctx.hostMode ? ctx.mutateDraft(fn) : ctx.commitImmediate(fn));

  root.querySelectorAll('[data-ros-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.rosToggle;
      apply((s) => {
        const item = s.runOfShow.find((x) => x.id === id);
        if (item) item.done = cb.checked;
      });
    });
  });

  if (ctx.hostMode) {
    const form = root.querySelector('#add-ros-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const phase = root.querySelector('#ros-phase').value;
        const text = root.querySelector('#ros-text').value.trim();
        if (!text) return;
        ctx.mutateDraft((draft) => {
          draft.runOfShow.push({ id: uid('ros'), phase, text, done: false });
        });
      });
    }

    root.querySelectorAll('[data-ros-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.rosDel;
        ctx.mutateDraft((draft) => {
          draft.runOfShow = draft.runOfShow.filter((x) => x.id !== id);
        });
      });
    });
  }

  const leftEl = root.querySelector('#wrapup-leftovers');
  if (leftEl) {
    leftEl.addEventListener('change', () => {
      apply((s) => {
        s.wrapUp.leftovers = leftEl.value;
      });
    });
  }

  const notesEl = root.querySelector('#wrapup-notes');
  if (notesEl) {
    notesEl.addEventListener('change', () => {
      apply((s) => {
        s.wrapUp.postEventNotes = notesEl.value;
      });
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
