import { SHOPPING_CATEGORIES, uid } from '../model.js';

export function renderShoppingView(ctx) {
  const { state, ui } = ctx;
  const catFilter = ui.shoppingCategoryFilter || 'All';

  const items =
    catFilter === 'All'
      ? state.shopping
      : state.shopping.filter((i) => i.category === catFilter);

  return `
    <div class="stack-md">
      <div class="card stack-sm">
        <div class="row-between">
          <div class="row-gap">
            <span class="field-label" style="margin:0">Category:</span>
            ${['All', ...SHOPPING_CATEGORIES]
              .map(
                (c) => `
              <button class="btn-sm ${catFilter === c ? 'btn-primary' : 'btn-secondary'}" data-shop-cat="${c}">
                ${c}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
        <hr class="divider" style="margin:0.5rem 0"/>
        <form id="add-shopping-form" class="row-gap">
          <input type="text" id="shop-new-name" placeholder="Add item (e.g., Oat milk, 12oz cups)..." required style="flex:2;min-width:180px" />
          <input type="text" id="shop-new-qty" placeholder="Qty (e.g., 2 cartons)" style="flex:1;min-width:120px" />
          <select id="shop-new-cat" style="flex:1;min-width:150px">
            ${SHOPPING_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
          </select>
          <button type="submit" class="btn-primary btn-sm">+ Add Item</button>
        </form>
      </div>

      <div class="stack-sm">
        ${
          items.length === 0
            ? `<div class="card muted">No items in this category.</div>`
            : items
                .map(
                  (item) => `
              <div class="card stack-sm">
                <div class="row-between">
                  <label class="checkbox-row" style="flex:1;cursor:pointer">
                    <input type="checkbox" data-shop-toggle="${item.id}" ${item.checked ? 'checked' : ''} />
                    <span style="font-weight:600;${item.checked ? 'text-decoration:line-through;color:var(--text-muted)' : ''}">
                      ${escapeHtml(item.name)}
                    </span>
                    ${item.quantity ? `<span class="pill pill-gray">${escapeHtml(item.quantity)}</span>` : ''}
                    <span class="pill pill-sage">${escapeHtml(item.category)}</span>
                  </label>
                  <button class="btn-danger btn-sm" data-shop-del="${item.id}">Delete</button>
                </div>
                <input type="text"
                  data-shop-note="${item.id}"
                  value="${escapeHtml(item.note || '')}"
                  placeholder="Quick note (e.g., we have half the amount already)..."
                  style="background:var(--bg-subtle);font-size:0.86rem;min-height:34px" />
              </div>
            `
                )
                .join('')
        }
      </div>
    </div>
  `;
}

export function bindShoppingEvents(root, ctx) {
  const apply = (fn) => (ctx.hostMode ? ctx.mutateDraft(fn) : ctx.commitImmediate(fn));

  root.querySelectorAll('[data-shop-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.ui.shoppingCategoryFilter = btn.dataset.shopCat;
      ctx.render();
    });
  });

  const form = root.querySelector('#add-shopping-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = root.querySelector('#shop-new-name').value.trim();
      const quantity = root.querySelector('#shop-new-qty').value.trim();
      const category = root.querySelector('#shop-new-cat').value;
      if (!name) return;
      apply((s) => {
        s.shopping.unshift({
          id: uid('shop'),
          name,
          quantity,
          category,
          checked: false,
          note: ''
        });
      });
    });
  }

  root.querySelectorAll('[data-shop-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.shopToggle;
      apply((s) => {
        const item = s.shopping.find((x) => x.id === id);
        if (item) item.checked = cb.checked;
      });
    });
  });

  root.querySelectorAll('[data-shop-note]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const id = inp.dataset.shopNote;
      const val = inp.value;
      apply((s) => {
        const item = s.shopping.find((x) => x.id === id);
        if (item) item.note = val;
      });
    });
  });

  root.querySelectorAll('[data-shop-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.shopDel;
      apply((s) => {
        s.shopping = s.shopping.filter((x) => x.id !== id);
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
