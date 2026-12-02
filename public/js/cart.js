// Client cart. ES module, no build step. Persists to localStorage key "tg-cart-v1"
// as an array of {productId, sizeId, colorId, qty}. Re-validates against
// products.js on every load so stale or unavailable lines never survive a data change.

import { getProduct, getColor, unitPriceCents, formatMoney, SHOP } from '/data/products.js';

const STORAGE_KEY = 'tg-cart-v1';

let storageAvailable = true;
try {
  const probeKey = '__tg_probe__';
  window.localStorage.setItem(probeKey, '1');
  window.localStorage.removeItem(probeKey);
} catch (err) {
  storageAvailable = false;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function lineKey(line) {
  return `${line.productId}::${line.sizeId}::${line.colorId}`;
}

function sanitizeLine(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const product = getProduct(raw.productId);
  if (!product) return null;
  const size = product.sizes.find((s) => s.id === raw.sizeId);
  if (!size) return null;
  const color = getColor(product, raw.colorId);
  if (!color || !color.available) return null;
  let qty = parseInt(raw.qty, 10);
  if (!Number.isFinite(qty)) qty = 1;
  qty = Math.min(Math.max(qty, 1), SHOP.maxQtyPerLine);
  return { productId: product.id, sizeId: size.id, colorId: color.id, qty };
}

function mergeLines(lines) {
  const byKey = new Map();
  for (const line of lines) {
    const key = lineKey(line);
    const existing = byKey.get(key);
    if (existing) {
      existing.qty = Math.min(existing.qty + line.qty, SHOP.maxQtyPerLine);
    } else {
      byKey.set(key, { ...line });
    }
  }
  return Array.from(byKey.values());
}

function loadCart() {
  if (!storageAvailable) return [];
  let raw = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (err) {
    storageAvailable = false;
    return [];
  }
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return mergeLines(parsed.map(sanitizeLine).filter(Boolean));
  } catch (err) {
    return [];
  }
}

function saveCart() {
  if (!storageAvailable) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    storageAvailable = false;
  }
}

let state = loadCart();
saveCart();
let focusBeforeOpen = null;

function items() {
  return state.map((line) => {
    const product = getProduct(line.productId);
    const size = product.sizes.find((s) => s.id === line.sizeId);
    const color = getColor(product, line.colorId);
    const unit = unitPriceCents(product, line.colorId);
    return {
      key: lineKey(line),
      qty: line.qty,
      product,
      size,
      color,
      unitPriceCents: unit,
      lineTotalCents: unit * line.qty,
    };
  });
}

function count() {
  return state.reduce((sum, line) => sum + line.qty, 0);
}

function subtotalCents() {
  return items().reduce((sum, item) => sum + item.lineTotalCents, 0);
}

function dispatchChange() {
  window.dispatchEvent(
    new CustomEvent('cart:change', { detail: { count: count(), subtotalCents: subtotalCents() } })
  );
}

function commit() {
  saveCart();
  renderAll();
  dispatchChange();
}

function add(productId, sizeId, colorId, qty) {
  const line = sanitizeLine({ productId, sizeId, colorId, qty: qty || 1 });
  if (!line) return false;
  const key = lineKey(line);
  const existing = state.find((entry) => lineKey(entry) === key);
  if (existing) {
    existing.qty = Math.min(existing.qty + line.qty, SHOP.maxQtyPerLine);
  } else {
    state.push(line);
  }
  commit();
  return true;
}

function setQty(key, qty) {
  const line = state.find((entry) => lineKey(entry) === key);
  if (!line) return;
  const n = Math.min(Math.max(parseInt(qty, 10) || 1, 1), SHOP.maxQtyPerLine);
  line.qty = n;
  commit();
}

function remove(key) {
  state = state.filter((entry) => lineKey(entry) !== key);
  commit();
}

function clear() {
  state = [];
  commit();
}

// ---- Rendering ----

function updateBadges() {
  const n = count();
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(n);
    el.hidden = n === 0;
  });
  const toggle = document.getElementById('cart-toggle');
  if (toggle) {
    toggle.setAttribute('aria-label', `Cart, ${n} item${n === 1 ? '' : 's'}`);
  }
}

function emptyStateHtml() {
  return `
    <p class="cart-empty">Your cart is empty</p>
    <a class="btn btn-ghost" href="/shop">Shop grips</a>`;
}

function lineItemHtml(item) {
  const media = item.color && item.color.imageSmall
    ? `<img src="${escapeHtml(item.color.imageSmall)}" width="56" height="56" alt="${escapeHtml(item.product.name)}, ${escapeHtml(item.color.label)}">`
    : `<span class="ring cart-line-ring" style="--ring-color:${escapeHtml(item.color ? item.color.hex : 'var(--muted)')}"></span>`;
  const variant = `${item.size ? item.size.label : ''}, ${item.color ? item.color.label : ''}`;
  return `
  <li class="cart-line" data-line-key="${escapeHtml(item.key)}">
    <div class="cart-line-media">${media}</div>
    <div class="cart-line-info">
      <p class="cart-line-name">${escapeHtml(item.product.name)}</p>
      <p class="cart-line-variant">${escapeHtml(variant)}</p>
      <p class="cart-line-unit money">${escapeHtml(formatMoney(item.unitPriceCents))} each</p>
    </div>
    <div class="qty-stepper cart-line-qty">
      <button type="button" data-line-qty-minus aria-label="Decrease quantity">-</button>
      <input type="number" inputmode="numeric" min="1" max="${SHOP.maxQtyPerLine}" value="${item.qty}" data-line-qty-input aria-label="Quantity">
      <button type="button" data-line-qty-plus aria-label="Increase quantity">+</button>
    </div>
    <p class="cart-line-total money">${escapeHtml(formatMoney(item.lineTotalCents))}</p>
    <button type="button" class="cart-line-remove" data-line-remove>Remove</button>
  </li>`;
}

function cartFootHtml() {
  return `
  <div class="cart-foot">
    <div class="cart-subtotal">
      <span>Subtotal</span>
      <span class="money">${formatMoney(subtotalCents())}</span>
    </div>
    <p class="cart-note">Free shipping</p>
    <p class="cart-note">Taxes, if any, are shown at checkout.</p>
    <button type="button" class="btn btn-primary cart-checkout" data-checkout>Checkout</button>
    <div class="cart-notice" data-notice></div>
  </div>`;
}

function drawerHtml() {
  const list = items();
  const body = list.length ? `<ul class="cart-lines">${list.map(lineItemHtml).join('')}</ul>` : emptyStateHtml();
  const foot = list.length ? `${cartFootHtml()}<a class="btn btn-ghost" href="/cart">View cart</a>` : '';
  return `
  <div class="drawer-backdrop" data-drawer-backdrop></div>
  <div class="drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title" tabindex="-1">
    <div class="drawer-head">
      <h2 id="cart-drawer-title">Your cart</h2>
      <button type="button" class="drawer-close" data-drawer-close aria-label="Close cart">
        <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="5" y1="5" x2="19" y2="19" stroke="currentColor" stroke-width="1.75"></line><line x1="19" y1="5" x2="5" y2="19" stroke="currentColor" stroke-width="1.75"></line></svg>
      </button>
    </div>
    <div class="drawer-body">${body}</div>
    ${foot}
  </div>`;
}

function cartPageInnerHtml() {
  const list = items();
  if (!list.length) {
    return emptyStateHtml();
  }
  return `
  <ul class="cart-lines cart-lines-page">${list.map(lineItemHtml).join('')}</ul>
  ${cartFootHtml()}
  <a class="btn btn-ghost" href="/shop">Keep shopping</a>`;
}

function renderDrawer() {
  const root = document.getElementById('cart-drawer');
  if (!root) return;
  root.innerHTML = drawerHtml();
}

function renderCartPage() {
  const root = document.querySelector('[data-cart-page]');
  if (!root) return;
  root.innerHTML = cartPageInnerHtml();
}

function renderAll() {
  renderDrawer();
  renderCartPage();
  updateBadges();
}

// ---- Drawer open/close ----

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

function focusableElements(panel) {
  return Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null
  );
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    close();
    return;
  }
  if (event.key !== 'Tab') return;
  const root = document.getElementById('cart-drawer');
  const panel = root && root.querySelector('.drawer');
  if (!panel) return;
  const focusable = focusableElements(panel);
  if (!focusable.length) {
    event.preventDefault();
    panel.focus();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey) {
    if (document.activeElement === first || !panel.contains(document.activeElement)) {
      event.preventDefault();
      last.focus();
    }
  } else if (document.activeElement === last || !panel.contains(document.activeElement)) {
    event.preventDefault();
    first.focus();
  }
}

function open() {
  const root = document.getElementById('cart-drawer');
  if (!root) return;
  focusBeforeOpen = document.activeElement;
  root.hidden = false;
  document.body.classList.add('drawer-open');
  document.addEventListener('keydown', onKeydown);
  const panel = root.querySelector('.drawer');
  if (panel) panel.focus();
}

function close() {
  const root = document.getElementById('cart-drawer');
  if (!root) return;
  root.hidden = true;
  document.body.classList.remove('drawer-open');
  document.removeEventListener('keydown', onKeydown);
  const target = focusBeforeOpen && typeof focusBeforeOpen.focus === 'function'
    ? focusBeforeOpen
    : document.getElementById('cart-toggle');
  if (target) target.focus();
}

// ---- Checkout ----

function notConfiguredHtml() {
  const emailPart = SHOP.contactEmail
    ? ` or email <a href="mailto:${escapeHtml(SHOP.contactEmail)}">${escapeHtml(SHOP.contactEmail)}</a>`
    : '';
  return `<p>Online checkout is not switched on yet. To order now, message us on <a href="${escapeHtml(SHOP.instagram)}">Instagram</a>${emailPart}.</p>`;
}

async function checkout(button, noticeEl) {
  if (!state.length) return;
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = 'Starting checkout...';
  if (noticeEl) noticeEl.innerHTML = '';
  try {
    const response = await fetch('/api/create-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: state.map((line) => ({
          productId: line.productId,
          sizeId: line.sizeId,
          colorId: line.colorId,
          qty: line.qty,
        })),
      }),
    });
    const data = await response.json().catch(() => null);
    if (response.ok && data && data.url) {
      window.location.href = data.url;
      return;
    }
    if (noticeEl) noticeEl.innerHTML = notConfiguredHtml();
  } catch (err) {
    if (noticeEl) noticeEl.innerHTML = notConfiguredHtml();
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

// ---- Event delegation ----

function findLine(key) {
  return items().find((item) => item.key === key) || null;
}

document.addEventListener('click', (event) => {
  if (event.target.closest('#cart-toggle')) {
    open();
    return;
  }
  if (event.target.closest('[data-drawer-close]') || event.target.closest('[data-drawer-backdrop]')) {
    close();
    return;
  }
  const minus = event.target.closest('[data-line-qty-minus]');
  if (minus) {
    const li = minus.closest('[data-line-key]');
    const line = li && findLine(li.dataset.lineKey);
    if (line) setQty(li.dataset.lineKey, line.qty - 1);
    return;
  }
  const plus = event.target.closest('[data-line-qty-plus]');
  if (plus) {
    const li = plus.closest('[data-line-key]');
    const line = li && findLine(li.dataset.lineKey);
    if (line) setQty(li.dataset.lineKey, line.qty + 1);
    return;
  }
  const removeBtn = event.target.closest('[data-line-remove]');
  if (removeBtn) {
    const li = removeBtn.closest('[data-line-key]');
    if (li) remove(li.dataset.lineKey);
    return;
  }
  const checkoutBtn = event.target.closest('[data-checkout]');
  if (checkoutBtn) {
    const container = checkoutBtn.closest('.drawer') || checkoutBtn.closest('[data-cart-page]');
    const notice = container ? container.querySelector('[data-notice]') : null;
    checkout(checkoutBtn, notice);
  }
});

document.addEventListener('change', (event) => {
  const input = event.target.closest('[data-line-qty-input]');
  if (!input) return;
  const li = input.closest('[data-line-key]');
  if (li) setQty(li.dataset.lineKey, input.value);
});

// The /cart page shows a canceled notice when Stripe redirects back with ?canceled=1.
function initCanceledNote() {
  const note = document.querySelector('[data-canceled]');
  if (!note) return;
  const params = new URLSearchParams(window.location.search);
  if (params.get('canceled') === '1') note.hidden = false;
}

renderAll();
initCanceledNote();

window.TGCart = { add, setQty, remove, clear, items, count, subtotalCents, open, close };
