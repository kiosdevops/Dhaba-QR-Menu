const RESTAURANT_NAME = "PANJAB DE PARATHE"; // Restaurant name shown in the header, footer, title and WhatsApp order.
const WHATSAPP_NUMBER = "917383885882"; // Receiving WhatsApp number: 8 to 15 international digits, no symbols.
const MENU_URL = "data/menu.csv";
const money = value => `₹${Number(value).toLocaleString("en-IN")}`;
const state = { menu: [], category: "All", query: "", cart: new Map(), table: null };
const $ = selector => document.querySelector(selector);

function parseCsv(text) {
  const rows = []; let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i], next = text[i + 1];
    if (quoted) { if (char === '"' && next === '"') { field += '"'; i++; } else if (char === '"') quoted = false; else field += char; }
    else if (char === '"') quoted = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += char;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  const headers = (rows.shift() || []).map(x => x.trim());
  return rows.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(headers.map((h, i) => [h, (r[i] || "").trim()])));
}
function applyRestaurantBranding() {
  document.querySelectorAll("[data-restaurant-name]").forEach(node => { node.textContent = RESTAURANT_NAME; });
  document.title = `Menu | ${RESTAURANT_NAME}`;
  document.querySelector('meta[property="og:title"]').content = `${RESTAURANT_NAME} | Menu`;
}
function validateTable() {
  const value = new URLSearchParams(location.search).get("table") || "";
  state.table = /^\d{2}$/.test(value) && Number(value) >= 1 && Number(value) <= 99 ? value : null;
  $("#table-badge").textContent = state.table ? `Table ${state.table}` : "Table not identified";
  $("#table-warning").hidden = Boolean(state.table);
  $("#table-warning").textContent = state.table ? "" : "Please scan a valid table QR code (for example, ?table=01) before ordering.";
  updateCart();
}
function renderCategories() {
  const categories = ["All", ...new Set(state.menu.map(item => item.category))];
  $("#categories").innerHTML = categories.map(name => `<button type="button" class="category-chip ${state.category === name ? "active" : ""}" data-category="${escapeHtml(name)}" aria-pressed="${state.category === name}">${escapeHtml(name)}</button>`).join("");
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function renderMenu() {
  const items = state.menu.filter(item => item.available.toLowerCase() === "true" && (state.category === "All" || item.category === state.category) && `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(state.query));
  $("#menu-grid").innerHTML = items.map(item => `<article class="food-card"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy"><div class="food-info"><span class="food-category">${escapeHtml(item.category)}</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description)}</p><div class="food-bottom"><strong>${money(item.price)}</strong><button class="add-button" data-add="${escapeHtml(item.id)}" type="button" aria-label="Add ${escapeHtml(item.name)} to order">＋ <span>Add</span></button></div></div></article>`).join("");
  $("#menu-status").textContent = items.length ? "" : "No dishes match. Try another search or category.";
}
function updateCart() {
  const entries = [...state.cart.entries()].map(([id, qty]) => [state.menu.find(x => x.id === id), qty]).filter(([item]) => item);
  const count = entries.reduce((sum, [, qty]) => sum + qty, 0), total = entries.reduce((sum, [item, qty]) => sum + Number(item.price) * qty, 0);
  $("#cart-count").textContent = count; $("#cart-total").textContent = money(total); $("#clear-cart").hidden = count === 0;
  $("#cart-items").innerHTML = entries.length ? entries.map(([item, qty]) => `<div class="cart-row"><div><strong>${escapeHtml(item.name)}</strong><small>${money(item.price)} each · ${money(Number(item.price) * qty)}</small></div><div class="quantity"><button data-qty="${escapeHtml(item.id)}" data-delta="-1" aria-label="Decrease ${escapeHtml(item.name)} quantity">−</button><span>${qty}</span><button data-qty="${escapeHtml(item.id)}" data-delta="1" aria-label="Increase ${escapeHtml(item.name)} quantity">＋</button></div></div>`).join("") : '<p class="cart-empty">Your cart is waiting for something delicious.</p>';
  $("#order-button").disabled = !count || !state.table;
}
async function loadMenu() {
  try { const response = await fetch(MENU_URL); if (!response.ok) throw new Error(`HTTP ${response.status}`); state.menu = parseCsv(await response.text()).filter(x => x.id && x.name && Number.isFinite(Number(x.price)) && Number(x.price) >= 0); renderCategories(); renderMenu(); }
  catch (error) { $("#menu-status").textContent = "We couldn’t load the menu. Please refresh to try again."; console.error("Menu load failed", error); }
}
$("#categories").addEventListener("click", event => { const button = event.target.closest("[data-category]"); if (button) { state.category = button.dataset.category; renderCategories(); renderMenu(); } });
$("#search").addEventListener("input", event => { state.query = event.target.value.trim().toLowerCase(); renderMenu(); });
$("#menu-grid").addEventListener("click", event => { const button = event.target.closest("[data-add]"); if (button) { const id = button.dataset.add; state.cart.set(id, (state.cart.get(id) || 0) + 1); updateCart(); } });
$("#cart-items").addEventListener("click", event => { const button = event.target.closest("[data-qty]"); if (!button) return; const id = button.dataset.qty, next = (state.cart.get(id) || 0) + Number(button.dataset.delta); if (next <= 0) state.cart.delete(id); else state.cart.set(id, next); updateCart(); });
$("#clear-cart").addEventListener("click", () => { state.cart.clear(); updateCart(); });
$("#order-button").addEventListener("click", () => {
  if (!state.table || !state.cart.size) return;
  const lines = [...state.cart.entries()].map(([id, qty]) => { const item = state.menu.find(x => x.id === id); return `${item.name} × ${qty} — ${money(Number(item.price) * qty)}`; });
  const total = [...state.cart.entries()].reduce((sum, [id, qty]) => sum + Number(state.menu.find(x => x.id === id).price) * qty, 0);
  const message = [`Order for ${RESTAURANT_NAME}`, `Table: ${state.table}`, "", "Items:", ...lines, "", `Grand total: ${money(total)}`, "", "Please confirm my order."].join("\n");
  const number = WHATSAPP_NUMBER.replace(/\D/g, "");
  if (!/^\d{8,15}$/.test(number)) { alert("Please configure a valid WhatsApp number in app.js."); return; }
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
});
applyRestaurantBranding(); validateTable(); loadMenu();

