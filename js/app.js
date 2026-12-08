// Dados de demonstracao no MESMO formato da API (openapi.json).
// Sao usados enquanto o fetch correspondente em js/api.js tem lacunas ou a API esta offline.
const demoData = {
  // UserRead: { id, tenant_id, username, role, is_active }  (admin pode ter tenant_id = null)
  user: { id: 1, tenant_id: null, username: "admin", role: "admin", is_active: true },
  // Tenant: cada tenant e um cliente do sistema (whitelabel), com as regras de locacao
  tenants: [
    {
      id: 1, name: "Tenant Demo", slug: "tenant-demo", domain: null, logo_url: null,
      currency: "BRL", timezone: "America/Sao_Paulo", language: "pt-BR",
      min_rental_hours: 2, max_rental_days: 30, advance_booking_days: 90, status: "active",
    },
    {
      id: 2, name: "Tenant Exemplo 2", slug: "tenant-exemplo-2", domain: null, logo_url: null,
      currency: "BRL", timezone: "America/Sao_Paulo", language: "pt-BR",
      min_rental_hours: 1, max_rental_days: 7, advance_booking_days: 30, status: "inactive",
    },
  ],
  // Category: { id, tenant_id, name, slug, description, parent_id }
  categories: [
    { id: 1, tenant_id: 1, name: "Categoria A", slug: "categoria-a", description: null, parent_id: null },
    { id: 2, tenant_id: 1, name: "Categoria B", slug: "categoria-b", description: null, parent_id: null },
    { id: 3, tenant_id: 1, name: "Subcategoria A1", slug: "subcategoria-a1", description: null, parent_id: 1 },
  ],
  // Item: { id, tenant_id, category_id, owner_id, name, slug, description,
  //         daily_price, hourly_price, image_url, status, is_active }  (precos chegam como texto)
  items: [
    {
      id: 1, tenant_id: 1, category_id: 1, owner_id: 2, name: "Item exemplo 1", slug: "item-exemplo-1",
      description: "Descrição do item de exemplo 1.", daily_price: "50.00", hourly_price: "10.00",
      image_url: null, status: "available", is_active: true,
    },
    {
      id: 2, tenant_id: 1, category_id: 2, owner_id: 2, name: "Item exemplo 2", slug: "item-exemplo-2",
      description: "Descrição do item de exemplo 2.", daily_price: "80.00", hourly_price: null,
      image_url: null, status: "available", is_active: true,
    },
    {
      id: 3, tenant_id: 1, category_id: 3, owner_id: null, name: "Item exemplo 3", slug: "item-exemplo-3",
      description: null, daily_price: "120.00", hourly_price: null,
      image_url: null, status: "maintenance", is_active: true,
    },
  ],
  users: [
    { id: 1, tenant_id: null, username: "admin", role: "admin", is_active: true },
    { id: 2, tenant_id: 1, username: "locador1", role: "locador", is_active: true },
    { id: 3, tenant_id: 1, username: "cliente1", role: "cliente", is_active: true },
  ],
  // BookingRead: { id, tenant_id, item_id, user_id, start_at, end_at, status, total_amount, notes }
  bookings: [
    {
      id: 1, tenant_id: 1, item_id: 1, user_id: 3, start_at: "2026-11-23T12:00:00Z",
      end_at: "2026-11-24T16:00:00Z", status: "confirmed", total_amount: "100.00", notes: null,
    },
    {
      id: 2, tenant_id: 1, item_id: 2, user_id: 3, start_at: "2026-12-01T12:00:00Z",
      end_at: "2026-12-03T21:00:00Z", status: "pending", total_amount: "240.00", notes: "Retirada no balcão",
    },
    {
      id: 3, tenant_id: 1, item_id: 1, user_id: 3, start_at: "2026-11-02T12:00:00Z",
      end_at: "2026-11-03T12:00:00Z", status: "completed", total_amount: "50.00", notes: null,
    },
  ],
  // LogPage: { total, skip, limit, items: LogRead[] }
  logs: {
    total: 2,
    skip: 0,
    limit: 20,
    items: [
      {
        id: "demo-2", timestamp: "2026-11-22T20:05:00Z", method: "GET", path: "/items/", status_code: 200,
        duration_ms: 12.4, user: { username: "admin", role: "admin", token_valido: true },
      },
      {
        id: "demo-1", timestamp: "2026-11-22T20:04:00Z", method: "POST", path: "/auth/login", status_code: 200,
        duration_ms: 85.1, user: null,
      },
    ],
  },
};

const STATUS_LABELS = {
  available: "Disponível",
  unavailable: "Indisponível",
  maintenance: "Manutenção",
  pending: "Pendente",
  confirmed: "Confirmada",
  cancelled: "Cancelada",
  completed: "Concluída",
  active: "Ativo",
  inactive: "Inativo",
};

const state = {
  loggedUser: demoData.user,
  tenant: demoData.tenants[0],
  tenants: [...demoData.tenants],
  categories: [...demoData.categories],
  items: [...demoData.items],
  users: [...demoData.users],
  bookings: [...demoData.bookings],
  logs: demoData.logs,
  logFilters: { skip: 0, limit: 20 },
  // id do registro em edicao (null = formulario em modo "criar")
  editing: { tenant: null, category: null, item: null, user: null, booking: null },
  selectedItemId: demoData.items[0].id,
  apiStatus: "checking", // checking | online | offline | todo
};

const elements = {
  apiStatus: document.querySelector("#api-status"),
  navAdmin: document.querySelector("#nav-admin"),
  loginForm: document.querySelector("#form-login"),
  loginSummary: document.querySelector("#login-summary"),
  tenantLabel: document.querySelector("#tenant-label"),
  stats: document.querySelector("#dashboard-stats"),
  activities: document.querySelector("#lista-atividades"),
  upcoming: document.querySelector("#lista-proximas"),
  searchItem: document.querySelector("#busca-item"),
  categoryFilter: document.querySelector("#filtro-categoria"),
  statusFilter: document.querySelector("#filtro-status"),
  itemList: document.querySelector("#lista-itens"),
  itemDetail: document.querySelector("#detalhe-item"),
  itemSelect: document.querySelector("#select-item"),
  bookingForm: document.querySelector("#form-reserva"),
  bookingList: document.querySelector("#lista-reservas"),
  bookingStatusFilter: document.querySelector("#filtro-reserva-status"),
  bookingItemFilter: document.querySelector("#filtro-reserva-item"),
  adminSection: document.querySelector("#admin"),
  adminTenantSelect: document.querySelector("#admin-tenant-select"),
  tenantForm: document.querySelector("#form-tenant"),
  tenantList: document.querySelector("#lista-tenants"),
  categoryForm: document.querySelector("#form-categoria"),
  categoryList: document.querySelector("#lista-categorias"),
  categoryParent: document.querySelector("#categoria-parent"),
  itemForm: document.querySelector("#form-item"),
  adminItemList: document.querySelector("#lista-admin-itens"),
  itemCategory: document.querySelector("#item-category"),
  itemOwner: document.querySelector("#item-owner"),
  userForm: document.querySelector("#form-usuario"),
  userList: document.querySelector("#lista-usuarios"),
  logForm: document.querySelector("#form-logs"),
  logMethod: document.querySelector("#log-method"),
  logList: document.querySelector("#lista-logs"),
  logInfo: document.querySelector("#logs-info"),
  logPrev: document.querySelector("#logs-prev"),
  logNext: document.querySelector("#logs-next"),
};

// Textos de cada formulario nos modos "criar" e "editar".
// A rota aparece no cabecalho do formulario para mostrar qual fetch sera disparado.
const FORMS = {
  tenant: {
    form: elements.tenantForm,
    create: { title: "Novo tenant", route: "POST /tenants/", submit: "Criar tenant" },
    edit: { title: "Editar tenant", route: "PATCH /tenants/{id}", submit: "Salvar alterações" },
  },
  category: {
    form: elements.categoryForm,
    create: { title: "Nova categoria", route: "POST /categories/", submit: "Criar categoria" },
    edit: { title: "Editar categoria", route: "PATCH /categories/{id}", submit: "Salvar alterações" },
  },
  item: {
    form: elements.itemForm,
    create: { title: "Novo item", route: "POST /items/", submit: "Criar item" },
    edit: { title: "Editar item", route: "PATCH /items/{id}", submit: "Salvar alterações" },
  },
  user: {
    form: elements.userForm,
    create: { title: "Novo usuário", route: "POST /users/", submit: "Criar usuário" },
    edit: { title: "Editar usuário", route: "PATCH /users/{id}", submit: "Salvar alterações" },
  },
  booking: {
    form: elements.bookingForm,
    create: { title: "Nova reserva", route: "POST /bookings/", submit: "Criar reserva" },
    edit: { title: "Editar reserva", route: "PATCH /bookings/{id}", submit: "Salvar alterações" },
  },
};

// ---------------------------------------------------------------------------
// Utilitarios
// ---------------------------------------------------------------------------

// Escapa texto antes de colocar no innerHTML (nomes, paths de log etc. vem de fora).
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function formatCurrency(value, currency = state.tenant?.currency || "BRL") {
  try {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(Number(value) || 0);
  } catch {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) || 0);
  }
}

function formatDateTime(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

// ISO da API -> valor aceito por <input type="datetime-local"> (horario local)
function toInputDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function slugify(text) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function formDataToObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function numberOrNull(value) {
  return value === "" || value === null || value === undefined ? null : Number(value);
}

function textOrNull(value) {
  return value ? value : null;
}

function upsert(list, record) {
  const index = list.findIndex((current) => current.id === record.id);
  if (index >= 0) list[index] = record;
  else list.unshift(record);
}

function removeById(list, id) {
  const index = list.findIndex((current) => current.id === id);
  if (index >= 0) list.splice(index, 1);
}

function isAdmin() {
  return state.loggedUser?.role === "admin";
}

function isCliente() {
  return state.loggedUser?.role === "cliente";
}

// A API nao filtra items/categories/users por tenant: o front mostra so os do tenant ativo.
function byTenant(list) {
  return list.filter((record) => record.tenant_id === state.tenant?.id);
}

function tenantUsers() {
  return state.users.filter((user) => user.tenant_id === state.tenant?.id || user.tenant_id == null);
}

function findCategory(id) {
  return state.categories.find((category) => category.id === id) || null;
}

function findItem(id) {
  return state.items.find((item) => item.id === id) || null;
}

function findUser(id) {
  return state.users.find((user) => user.id === id) || null;
}

function itemName(id) {
  return findItem(id)?.name || `Item #${id}`;
}

function userName(id) {
  if (id === state.loggedUser?.id) return state.loggedUser.username;
  return findUser(id)?.username || `Usuário #${id}`;
}

// Valor estimado SO para o modo demo (na API real quem calcula e o servidor):
// menos de 24h usa hourly_price; senao diarias arredondadas para cima x daily_price.
function estimateTotal(item, startAt, endAt) {
  const hours = (new Date(endAt) - new Date(startAt)) / (1000 * 60 * 60);
  if (hours < 24 && item?.hourly_price) return (Math.ceil(hours) * Number(item.hourly_price)).toFixed(2);
  return (Math.max(1, Math.ceil(hours / 24)) * (Number(item?.daily_price) || 0)).toFixed(2);
}

// ---------------------------------------------------------------------------
// Chamadas a API com modo demo
// ---------------------------------------------------------------------------

// Lacuna em branco (error.todo) ou API fora do ar (fetch sem resposta: erro sem status).
function isDemoError(error) {
  return Boolean(error.todo) || !error.status;
}

// LEITURA: lacuna/offline -> mantem o que ja esta na tela (comeca com o demoData)
//          erro HTTP (401/403...) -> lista vazia.
async function safeCall(promise, demo) {
  try {
    return await promise;
  } catch (error) {
    if (isDemoError(error)) {
      console.warn("[modo demo]", error);
      return demo;
    }
    const hint = error.status === 401 ? " (faça login: a rota exige o token)" : "";
    console.warn(`HTTP ${error.status}: ${error.message}${hint}`);
    return Array.isArray(demo) ? [] : null;
  }
}

// ESCRITA: erro HTTP -> alerta e nada muda | lacuna/offline -> aplica so na tela.
async function callApiOrDemo(promise, fallback) {
  try {
    const data = await promise;
    // Se a API nao devolver o registro (ex.: so uma mensagem), usa o objeto montado na tela.
    const isRecord = data && typeof data === "object" && data.id != null;
    return { ok: true, data: isRecord ? data : fallback };
  } catch (error) {
    if (isDemoError(error)) {
      console.warn("[modo demo] mudança aplicada só na tela.", error);
      return { ok: true, data: fallback };
    }
    // 403 papel/tenant | 404 nao encontrado | 409 conflito | 422 validacao
    alert(`A API recusou a operação (HTTP ${error.status}): ${error.message}`);
    return { ok: false, data: null };
  }
}

// ---------------------------------------------------------------------------
// Renderizacao
// ---------------------------------------------------------------------------

function renderEmpty(container, message) {
  container.innerHTML = `<div class="empty-state">${escapeHtml(message)}</div>`;
}

function renderApiStatus() {
  const badges = {
    checking: ["text-bg-secondary", "Verificando API..."],
    online: ["text-bg-success", "API online"],
    offline: ["text-bg-danger", "API offline"],
    todo: ["text-bg-warning", "Health-check: TODO"],
    nodb: ["text-bg-danger", "API sem banco (503)"],
  };
  const [css, text] = badges[state.apiStatus];
  elements.apiStatus.className = `badge ${css} ms-lg-2 me-auto`;
  elements.apiStatus.textContent = text;
}

function renderLoginSummary() {
  const { tenant, loggedUser } = state;
  const rules = tenant?.min_rental_hours != null
    ? `locação de ${tenant.min_rental_hours}h a ${tenant.max_rental_days} dias`
    : "regras: -";
  const summary = [
    { label: "Usuário", value: `${loggedUser.username} (${loggedUser.role})${api.token ? "" : " - demonstração, faça login"}` },
    { label: "Tenant", value: `${tenant?.name || "-"} - ${rules}` },
    { label: "Base URL", value: `${BASE_URL} (${elements.apiStatus.textContent})` },
  ];

  elements.loginSummary.innerHTML = summary
    .map(
      (entry) => `
        <div class="col-12 col-md-4">
          <div class="border rounded p-3 h-100">
            <span class="small text-secondary d-block">${entry.label}</span>
            <strong>${escapeHtml(entry.value)}</strong>
          </div>
        </div>
      `,
    )
    .join("");
}

function renderAdminVisibility() {
  const visible = isAdmin();
  elements.adminSection.classList.toggle("d-none", !visible);
  elements.navAdmin.classList.toggle("d-none", !visible);
}

function bookingRow(booking, extra = "") {
  return `
    <article class="list-group-item">
      <div>
        <strong>Reserva #${booking.id} - ${escapeHtml(itemName(booking.item_id))}</strong>
        <p class="text-secondary">
          ${formatDateTime(booking.start_at)} até ${formatDateTime(booking.end_at)} -
          <span class="badge text-bg-light">${STATUS_LABELS[booking.status] || booking.status}</span>
        </p>
      </div>
      ${extra || `<span class="badge text-bg-light">${formatCurrency(booking.total_amount)}</span>`}
    </article>
  `;
}

function renderDashboard() {
  const items = byTenant(state.items);
  const bookings = byTenant(state.bookings);
  elements.tenantLabel.textContent = state.tenant?.name || "Sem tenant";

  const stats = [
    { label: "Itens", value: items.length, icon: "I" },
    { label: "Reservas", value: bookings.length, icon: "R" },
    { label: "Pendentes", value: bookings.filter((b) => b.status === "pending").length, icon: "P" },
    {
      label: "Valor em reservas",
      value: formatCurrency(
        bookings.filter((b) => b.status !== "cancelled").reduce((sum, b) => sum + (Number(b.total_amount) || 0), 0),
      ),
      icon: "$",
    },
  ];

  elements.stats.innerHTML = stats
    .map(
      (stat) => `
        <div class="col-12 col-md-6 col-xl-3">
          <article class="card border-0 shadow-sm metric-card">
            <div class="card-body d-flex justify-content-between gap-3">
              <div>
                <p class="text-secondary mb-1">${stat.label}</p>
                <strong class="fs-3">${stat.value}</strong>
              </div>
              <span class="metric-icon">${stat.icon}</span>
            </div>
          </article>
        </div>
      `,
    )
    .join("");

  const latest = [...bookings].sort((a, b) => b.id - a.id).slice(0, 5);
  if (!latest.length) renderEmpty(elements.activities, "Nenhuma reserva ainda.");
  else elements.activities.innerHTML = latest.map((booking) => bookingRow(booking)).join("");

  const upcoming = bookings
    .filter((booking) => ["pending", "confirmed"].includes(booking.status))
    .sort((a, b) => new Date(a.start_at) - new Date(b.start_at));
  if (!upcoming.length) renderEmpty(elements.upcoming, "Nenhuma reserva futura.");
  else elements.upcoming.innerHTML = upcoming.map((booking) => bookingRow(booking)).join("");
}

function categoryOptions(list, emptyLabel) {
  return [
    `<option value="">${emptyLabel}</option>`,
    ...list.map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`),
  ].join("");
}

function keepValue(select, html) {
  const current = select.value;
  select.innerHTML = html;
  if ([...select.options].some((option) => option.value === current)) select.value = current;
}

function renderSelects() {
  const categories = byTenant(state.categories);
  keepValue(elements.categoryFilter, categoryOptions(categories, "Todas"));
  keepValue(elements.itemCategory, categoryOptions(categories, "Sem categoria"));
  keepValue(
    elements.categoryParent,
    categoryOptions(categories.filter((category) => category.parent_id == null), "Nenhuma (categoria raiz)"),
  );

  const locadores = tenantUsers().filter((user) => user.role === "locador");
  keepValue(
    elements.itemOwner,
    [
      `<option value="">Nenhum</option>`,
      ...locadores.map((user) => `<option value="${user.id}">${escapeHtml(user.username)}</option>`),
    ].join(""),
  );

  const items = byTenant(state.items);
  keepValue(
    elements.itemSelect,
    items
      .filter((item) => item.status === "available" && item.is_active)
      .map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`)
      .join(""),
  );
  keepValue(
    elements.bookingItemFilter,
    [
      `<option value="">Todos os itens</option>`,
      ...items.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`),
    ].join(""),
  );

  keepValue(
    elements.adminTenantSelect,
    state.tenants
      .map((tenant) => `<option value="${tenant.id}">${escapeHtml(tenant.name)} (#${tenant.id})</option>`)
      .join(""),
  );
  if (state.tenant) elements.adminTenantSelect.value = String(state.tenant.id);
}

function getFilteredItems() {
  const search = elements.searchItem.value.trim().toLowerCase();
  const categoryId = numberOrNull(elements.categoryFilter.value);
  const status = elements.statusFilter.value;

  return byTenant(state.items).filter((item) => {
    const matchesSearch = !search || [item.name, item.slug, findCategory(item.category_id)?.name]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(search));
    const matchesCategory = !categoryId || item.category_id === categoryId;
    const matchesStatus = !status || item.status === status;
    return matchesSearch && matchesCategory && matchesStatus;
  });
}

function itemCover(item) {
  if (item.image_url) {
    return `<img class="item-cover" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" />`;
  }
  return `<div class="item-cover">${escapeHtml(item.name.slice(0, 1).toUpperCase())}</div>`;
}

function renderItems() {
  const items = getFilteredItems();

  if (!items.length) {
    renderEmpty(elements.itemList, "Nenhum item encontrado para os filtros atuais.");
  } else {
    elements.itemList.innerHTML = items
      .map(
        (item) => `
          <article class="list-group-item">
            <div class="d-flex gap-3">
              ${itemCover(item)}
              <div>
                <strong>${escapeHtml(item.name)}</strong>
                <p class="text-secondary">
                  ${escapeHtml(findCategory(item.category_id)?.name || "Sem categoria")} -
                  ${formatCurrency(item.daily_price)}/dia -
                  <span class="badge text-bg-light">${STATUS_LABELS[item.status] || item.status}</span>
                  ${item.is_active ? "" : `<span class="badge text-bg-secondary">inativo</span>`}
                </p>
              </div>
            </div>
            <div class="actions">
              <button class="btn btn-outline-success btn-sm" type="button" data-select-item="${item.id}">Ver</button>
              <button class="btn btn-outline-secondary btn-sm" type="button" data-reserve-item="${item.id}">Reservar</button>
            </div>
          </article>
        `,
      )
      .join("");
  }

  renderItemDetail();
}

function renderItemDetail() {
  const items = byTenant(state.items);
  const item = items.find((current) => current.id === state.selectedItemId) || items[0];

  if (!item) {
    renderEmpty(elements.itemDetail, "Selecione um item para ver detalhes.");
    return;
  }

  state.selectedItemId = item.id;
  const owner = item.owner_id ? userName(item.owner_id) : "-";
  elements.itemDetail.innerHTML = `
    <div class="d-grid gap-3">
      ${item.image_url ? `<img class="item-image" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" />` : itemCover(item)}
      <div>
        <h4 class="h5 mb-1">${escapeHtml(item.name)}</h4>
        <p class="text-secondary mb-0">${escapeHtml(item.description || "Sem descrição.")}</p>
      </div>
      <dl class="row mb-0">
        <dt class="col-5">Slug</dt>
        <dd class="col-7">${escapeHtml(item.slug)}</dd>
        <dt class="col-5">Categoria</dt>
        <dd class="col-7">${escapeHtml(findCategory(item.category_id)?.name || "-")}</dd>
        <dt class="col-5">Responsável</dt>
        <dd class="col-7">${escapeHtml(owner)}</dd>
        <dt class="col-5">Status</dt>
        <dd class="col-7">${STATUS_LABELS[item.status] || item.status}</dd>
        <dt class="col-5">Preço/dia</dt>
        <dd class="col-7">${formatCurrency(item.daily_price)}</dd>
        <dt class="col-5">Preço/hora</dt>
        <dd class="col-7">${item.hourly_price != null ? formatCurrency(item.hourly_price) : "-"}</dd>
      </dl>
    </div>
  `;
}

function bookingActions(booking) {
  // PATCH, confirm, cancel e complete: so admin e locador (o cliente so consulta)
  if (isCliente()) return "";
  const buttons = [];

  if (booking.status === "pending") {
    buttons.push(`<button class="btn btn-outline-secondary btn-sm" type="button" data-edit="booking" data-id="${booking.id}">Editar</button>`);
    buttons.push(`<button class="btn btn-outline-success btn-sm" type="button" data-booking-action="confirm" data-id="${booking.id}">Confirmar</button>`);
  }
  if (booking.status === "confirmed") {
    buttons.push(`<button class="btn btn-outline-success btn-sm" type="button" data-booking-action="complete" data-id="${booking.id}">Concluir</button>`);
  }
  if (["pending", "confirmed"].includes(booking.status)) {
    buttons.push(`<button class="btn btn-outline-danger btn-sm" type="button" data-booking-action="cancel" data-id="${booking.id}">Cancelar</button>`);
  }
  return buttons.join("");
}

function renderBookings() {
  const status = elements.bookingStatusFilter.value;
  const itemId = numberOrNull(elements.bookingItemFilter.value);
  // A API ja filtra (booking_status, item_id); o filtro local cobre o modo demo.
  const bookings = byTenant(state.bookings).filter(
    (booking) => (!status || booking.status === status) && (!itemId || booking.item_id === itemId),
  );

  if (!bookings.length) {
    renderEmpty(elements.bookingList, "Nenhuma reserva encontrada.");
    return;
  }

  elements.bookingList.innerHTML = bookings
    .map(
      (booking) => `
        <article class="list-group-item">
          <div>
            <strong>Reserva #${booking.id} - ${escapeHtml(itemName(booking.item_id))}</strong>
            <p class="text-secondary">
              ${escapeHtml(userName(booking.user_id))} -
              ${formatDateTime(booking.start_at)} até ${formatDateTime(booking.end_at)} -
              <span class="badge text-bg-light">${STATUS_LABELS[booking.status] || booking.status}</span>
              <span class="badge text-bg-success">${formatCurrency(booking.total_amount)}</span>
            </p>
            ${booking.notes ? `<p class="small text-secondary">${escapeHtml(booking.notes)}</p>` : ""}
          </div>
          <div class="actions">${bookingActions(booking)}</div>
        </article>
      `,
    )
    .join("");
}

// O DELETE de tenant, item e usuario so DESATIVA (o registro continua existindo);
// o de categoria apaga de verdade. Registro ja inativo nao mostra o botao.
function adminActions(kind, id, { active = true } = {}) {
  const label = kind === "category" ? "Remover" : "Desativar";
  return `
    <div class="actions">
      <button class="btn btn-outline-secondary btn-sm" type="button" data-edit="${kind}" data-id="${id}">Editar</button>
      ${active ? `<button class="btn btn-outline-danger btn-sm" type="button" data-remove="${kind}" data-id="${id}">${label}</button>` : ""}
    </div>
  `;
}

function renderAdminLists() {
  if (!state.tenants.length) renderEmpty(elements.tenantList, "Nenhum tenant cadastrado.");
  else {
    elements.tenantList.innerHTML = state.tenants
      .map(
        (tenant) => `
          <article class="list-group-item">
            <div>
              <strong>${escapeHtml(tenant.name)}</strong>
              ${tenant.id === state.tenant?.id ? `<span class="badge text-bg-success">ativo no painel</span>` : ""}
              <p class="text-secondary">
                #${tenant.id} - slug: ${escapeHtml(tenant.slug)} - ${escapeHtml(tenant.currency)} -
                <span class="badge text-bg-light">${STATUS_LABELS[tenant.status] || tenant.status}</span>
              </p>
            </div>
            ${adminActions("tenant", tenant.id, { active: tenant.status === "active" })}
          </article>
        `,
      )
      .join("");
  }

  const categories = byTenant(state.categories);
  if (!categories.length) renderEmpty(elements.categoryList, "Nenhuma categoria neste tenant.");
  else {
    elements.categoryList.innerHTML = categories
      .map((category) => {
        const count = state.items.filter((item) => item.category_id === category.id).length;
        const parent = category.parent_id ? ` - dentro de ${escapeHtml(findCategory(category.parent_id)?.name || `#${category.parent_id}`)}` : "";
        return `
          <article class="list-group-item">
            <div>
              <strong>${escapeHtml(category.name)}</strong>
              <p class="text-secondary">slug: ${escapeHtml(category.slug)}${parent} - ${count} itens</p>
            </div>
            ${adminActions("category", category.id)}
          </article>
        `;
      })
      .join("");
  }

  const items = byTenant(state.items);
  if (!items.length) renderEmpty(elements.adminItemList, "Nenhum item neste tenant.");
  else {
    elements.adminItemList.innerHTML = items
      .map(
        (item) => `
          <article class="list-group-item">
            <div>
              <strong>${escapeHtml(item.name)}</strong>
              <p class="text-secondary">
                ${formatCurrency(item.daily_price)}/dia -
                <span class="badge text-bg-light">${STATUS_LABELS[item.status] || item.status}</span>
                ${item.is_active ? "" : `<span class="badge text-bg-secondary">inativo</span>`}
              </p>
            </div>
            ${adminActions("item", item.id, { active: item.is_active })}
          </article>
        `,
      )
      .join("");
  }

  const users = tenantUsers();
  const roleBadge = { admin: "text-bg-dark", locador: "text-bg-warning", cliente: "text-bg-success" };
  if (!users.length) renderEmpty(elements.userList, "Nenhum usuário neste tenant.");
  else {
    elements.userList.innerHTML = users
      .map(
        (user) => `
          <article class="list-group-item">
            <div>
              <strong>${escapeHtml(user.username)}</strong>
              <p class="text-secondary">
                #${user.id} -
                <span class="badge ${roleBadge[user.role] || "text-bg-light"}">${escapeHtml(user.role)}</span>
                ${user.is_active ? "ativo" : `<span class="badge text-bg-secondary">inativo</span>`}
              </p>
            </div>
            ${adminActions("user", user.id, { active: user.is_active })}
          </article>
        `,
      )
      .join("");
  }
}

function statusBadge(code) {
  if (code == null) return "text-bg-light";
  if (code >= 500) return "text-bg-danger";
  if (code >= 400) return "text-bg-warning";
  if (code >= 300) return "text-bg-info";
  return "text-bg-success";
}

const METHOD_BADGES = {
  GET: "text-bg-primary",
  POST: "text-bg-success",
  PUT: "text-bg-warning",
  PATCH: "text-bg-info",
  DELETE: "text-bg-danger",
};

function renderLogs() {
  const page = state.logs || { total: 0, skip: 0, limit: state.logFilters.limit, items: [] };

  if (!page.items.length) {
    elements.logList.innerHTML = `<tr><td colspan="6" class="text-center text-secondary py-4">Nenhum log encontrado.</td></tr>`;
  } else {
    elements.logList.innerHTML = page.items
      .map(
        (log) => `
          <tr>
            <td class="text-nowrap">${formatDateTime(log.timestamp)}</td>
            <td>${log.user?.username ? `${escapeHtml(log.user.username)} <span class="text-secondary">(${escapeHtml(log.user.role)})</span>` : `<span class="text-secondary">anônimo</span>`}</td>
            <td><span class="badge ${METHOD_BADGES[log.method] || "text-bg-secondary"}">${escapeHtml(log.method)}</span></td>
            <td class="log-path">${escapeHtml(log.path)}${log.error ? `<div class="text-danger small">${escapeHtml(log.error)}</div>` : ""}</td>
            <td><span class="badge ${statusBadge(log.status_code)}">${log.status_code ?? "-"}</span></td>
            <td class="text-end text-nowrap">${log.duration_ms != null ? `${Number(log.duration_ms).toFixed(1)} ms` : "-"}</td>
          </tr>
        `,
      )
      .join("");
  }

  const first = page.total ? page.skip + 1 : 0;
  const last = Math.min(page.skip + page.items.length, page.total);
  elements.logInfo.textContent = `${first}-${last} de ${page.total} requisições`;
  elements.logPrev.disabled = page.skip <= 0;
  elements.logNext.disabled = page.skip + page.limit >= page.total;
}

function renderFormMode(kind) {
  const config = FORMS[kind];
  const editing = state.editing[kind] != null;
  const labels = editing ? config.edit : config.create;
  const { form } = config;

  form.querySelector("[data-form-title]").textContent = editing ? `${labels.title} #${state.editing[kind]}` : labels.title;
  form.querySelector("[data-form-route]").textContent = labels.route;
  form.querySelector("[data-submit]").textContent = labels.submit;
  form.querySelector("[data-cancel-edit]")?.classList.toggle("d-none", !editing);
  form.querySelectorAll("[data-edit-only]").forEach((element) => element.classList.toggle("d-none", !editing));
  form.querySelectorAll("[data-create-only]").forEach((element) => {
    element.disabled = editing;
  });
  // Na edicao de usuario a senha e opcional.
  if (kind === "user") form.elements.password.required = !editing;
}

function renderAll() {
  renderApiStatus();
  renderLoginSummary();
  renderAdminVisibility();
  renderSelects();
  renderDashboard();
  renderItems();
  renderBookings();
  renderAdminLists();
  renderLogs();
  Object.keys(FORMS).forEach(renderFormMode);
}

// ---------------------------------------------------------------------------
// Carregamento
// ---------------------------------------------------------------------------

async function checkApi() {
  try {
    await api.verificarApi(); // GET /health-check/
    state.apiStatus = "online";
  } catch (error) {
    // 503 = a API respondeu, mas o banco de dados esta fora
    state.apiStatus = error.todo ? "todo" : error.status === 503 ? "nodb" : "offline";
    console.warn("[health-check]", error);
  }
  renderApiStatus();
  renderLoginSummary();
}

// Descobre o tenant do usuario logado.
// admin: e global -> o loadAll escolhe a partir de GET /tenants/.
// locador/cliente: as rotas /tenants/ sao so do admin, entao o front usa o tenant_id do /auth/me.
async function resolveTenant(user) {
  if (user.role === "admin") return state.tenant;

  const known = state.tenants.find((tenant) => tenant.id === user.tenant_id);
  return known || {
    id: user.tenant_id,
    name: `Tenant #${user.tenant_id ?? "-"}`,
    slug: "",
    currency: "BRL",
    status: "active",
  };
}

// MyRentalRead (GET /bookings/me) -> mesmo formato de BookingRead usado na tela
function rentalToBooking(rental) {
  if (rental.booking_id == null) return rental; // ja esta no formato BookingRead (modo demo)
  return {
    id: rental.booking_id,
    tenant_id: state.tenant?.id,
    item_id: rental.item_id,
    item_name: rental.item_name,
    user_id: state.loggedUser.id,
    start_at: rental.data_retirada,
    end_at: rental.data_devolucao,
    status: rental.status,
    total_amount: rental.total_amount,
    notes: null,
  };
}

async function loadBookings() {
  // O cliente nao pode usar GET /bookings/ (403): ele usa GET /bookings/me.
  if (isCliente()) {
    const rentals = await safeCall(api.listarMinhasReservas(), state.bookings);
    state.bookings = rentals.map(rentalToBooking);
    return;
  }
  const query = {
    tenant_id: state.tenant?.id, // o admin e obrigado a informar
    item_id: elements.bookingItemFilter.value,
    booking_status: elements.bookingStatusFilter.value,
  };
  state.bookings = await safeCall(api.listarReservas(query), state.bookings);
}

async function loadLogs() {
  if (!isAdmin()) return;
  state.logs = await safeCall(api.listarLogs(state.logFilters), state.logs);
}

async function loadAll() {
  const admin = isAdmin();

  if (admin) {
    state.tenants = await safeCall(api.listarTenants(), state.tenants);
    state.tenant = state.tenants.find((tenant) => tenant.id === state.tenant?.id) || state.tenants[0] || state.tenant;
  } else {
    state.tenants = state.tenant ? [state.tenant] : [];
  }

  // O admin precisa mandar ?tenant_id= nas listagens; para locador/cliente a API usa o tenant do token.
  const tenant_id = state.tenant?.id;
  const [categories, items, users] = await Promise.all([
    safeCall(api.listarCategorias({ tenant_id }), state.categories),
    safeCall(api.listarItens({ tenant_id }), state.items),
    isCliente() ? [] : safeCall(api.listarUsuarios({ tenant_id }), state.users), // admin e locador
    loadBookings(),
    loadLogs(),
  ]);

  state.categories = categories;
  state.items = items;
  state.users = users;
  renderAll();
}

// ---------------------------------------------------------------------------
// Modo edicao generico
// ---------------------------------------------------------------------------

const RECORDS = {
  tenant: () => state.tenants,
  category: () => state.categories,
  item: () => state.items,
  user: () => state.users,
  booking: () => state.bookings,
};

function startEdit(kind, id) {
  const record = RECORDS[kind]().find((current) => current.id === id);
  if (!record) return;

  const { form } = FORMS[kind];
  form.reset();
  state.editing[kind] = id;
  renderFormMode(kind);

  // Preenche cada campo do formulario com o valor de mesmo nome no registro.
  [...form.elements].forEach((field) => {
    if (!field.name || !(field.name in record)) return;
    const value = record[field.name];
    if (field.type === "checkbox") field.checked = Boolean(value);
    else if (field.type === "datetime-local") field.value = toInputDateTime(value);
    else field.value = value ?? "";
  });

  form.scrollIntoView({ behavior: "smooth", block: "center" });
}

function cancelEdit(kind) {
  state.editing[kind] = null;
  FORMS[kind].form.reset();
  renderFormMode(kind);
}

// ---------------------------------------------------------------------------
// Eventos: login e reservas
// ---------------------------------------------------------------------------

elements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const credentials = formDataToObject(elements.loginForm);

  try {
    await api.login(credentials); // POST /auth/login
    state.loggedUser = await api.buscarUsuarioLogado(); // GET /auth/me
    state.tenant = await resolveTenant(state.loggedUser);
    Object.keys(state.editing).forEach((kind) => { state.editing[kind] = null; });
    await loadAll();
  } catch (error) {
    alert(`Falha no login: ${error.message}`);
  }

  renderLoginSummary();
});

elements.bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = formDataToObject(elements.bookingForm);
  const editingId = state.editing.booking;

  if (editingId != null) {
    // PATCH /bookings/{id}  body (BookingUpdate): so datas e observacoes
    const current = state.bookings.find((booking) => booking.id === editingId);
    const payload = {
      start_at: toIsoWithOffset(form.start_at, "09:00"),
      end_at: toIsoWithOffset(form.end_at, "18:00"),
      notes: textOrNull(form.notes),
    };
    const result = await callApiOrDemo(api.atualizarReserva(editingId, payload), {
      ...current,
      ...payload,
      total_amount: estimateTotal(findItem(current.item_id), payload.start_at, payload.end_at),
    });
    if (!result.ok) return;
    upsert(state.bookings, result.data);
    cancelEdit("booking");
    renderDashboard();
    renderBookings();
    return;
  }

  const item = findItem(Number(form.item_id));
  // Payload no formato BookingCreate. Sem status e sem total_amount: o servidor define.
  const payload = {
    tenant_id: item?.tenant_id ?? state.tenant.id,
    item_id: Number(form.item_id),
    user_id: Number(form.user_id) || state.loggedUser.id,
    start_at: toIsoWithOffset(form.start_at, "09:00"), // retirada
    end_at: toIsoWithOffset(form.end_at, "18:00"), // devolucao
    notes: textOrNull(form.notes),
  };

  // 1) GET /bookings/availability -> { available }
  const availability = await safeCall(api.verificarDisponibilidade(payload), null);
  if (availability && !availability.available) {
    alert("Este item já está reservado nesse período.");
    return;
  }

  // 2) POST /bookings/
  const result = await callApiOrDemo(api.criarReserva(payload), {
    id: Date.now(),
    ...payload,
    status: "pending",
    total_amount: estimateTotal(item, payload.start_at, payload.end_at),
  });
  if (!result.ok) return;

  state.bookings.unshift(result.data);
  elements.bookingForm.reset();
  renderDashboard();
  renderBookings();
});

const BOOKING_ACTIONS = {
  confirm: { call: (id) => api.confirmarReserva(id), status: "confirmed" },
  cancel: { call: (id) => api.cancelarReserva(id), status: "cancelled" },
  complete: { call: (id) => api.concluirReserva(id), status: "completed" },
};

async function runBookingAction(action, id) {
  const booking = state.bookings.find((current) => current.id === id);
  const { call, status } = BOOKING_ACTIONS[action];
  const result = await callApiOrDemo(call(id), { ...booking, status });
  if (!result.ok) return;
  upsert(state.bookings, result.data);
  renderDashboard();
  renderBookings();
}

elements.bookingStatusFilter.addEventListener("change", async () => {
  await loadBookings();
  renderBookings();
});
elements.bookingItemFilter.addEventListener("change", async () => {
  await loadBookings();
  renderBookings();
});

// ---------------------------------------------------------------------------
// Eventos: painel admin
// ---------------------------------------------------------------------------

elements.adminTenantSelect.addEventListener("change", async () => {
  const id = Number(elements.adminTenantSelect.value);
  state.tenant = state.tenants.find((tenant) => tenant.id === id) || state.tenant;
  Object.keys(state.editing).forEach((kind) => { state.editing[kind] = null; });
  await loadBookings(); // bookings sao listadas por tenant_id
  renderAll();
});

elements.tenantForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = formDataToObject(elements.tenantForm);
  const editingId = state.editing.tenant;

  // TenantCreate / TenantUpdate
  const payload = {
    name: form.name,
    slug: form.slug || slugify(form.name),
    domain: textOrNull(form.domain),
    logo_url: textOrNull(form.logo_url),
    currency: form.currency.toUpperCase(),
    timezone: form.timezone,
    language: form.language,
    min_rental_hours: Number(form.min_rental_hours),
    max_rental_days: Number(form.max_rental_days),
    advance_booking_days: Number(form.advance_booking_days),
  };

  const result = editingId != null
    ? await callApiOrDemo(api.atualizarTenant(editingId, { ...payload, status: form.status }), {
      id: editingId,
      ...payload,
      status: form.status,
    })
    : await callApiOrDemo(api.criarTenant(payload), { id: Date.now(), ...payload, status: "active" });
  if (!result.ok) return;

  upsert(state.tenants, result.data);
  if (result.data.id === state.tenant?.id) state.tenant = result.data;
  cancelEdit("tenant");
  renderAll();
});

elements.categoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = formDataToObject(elements.categoryForm);
  const editingId = state.editing.category;

  // Campos comuns de CategoryCreate e CategoryUpdate
  const payload = {
    name: form.name,
    slug: form.slug || slugify(form.name),
    description: textOrNull(form.description),
    parent_id: numberOrNull(form.parent_id),
  };

  let result;
  if (editingId != null) {
    if (payload.parent_id === editingId) {
      alert("Uma categoria não pode ser pai dela mesma.");
      return;
    }
    result = await callApiOrDemo(api.atualizarCategoria(editingId, payload), { ...findCategory(editingId), ...payload });
  } else {
    const create = { tenant_id: state.tenant.id, ...payload };
    result = await callApiOrDemo(api.criarCategoria(create), { id: Date.now(), ...create });
  }
  if (!result.ok) return;

  upsert(state.categories, result.data);
  cancelEdit("category");
  renderAll();
});

elements.itemForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = formDataToObject(elements.itemForm);
  const editingId = state.editing.item;

  // Campos comuns de ItemCreate e ItemUpdate
  const payload = {
    category_id: numberOrNull(form.category_id),
    owner_id: numberOrNull(form.owner_id),
    name: form.name,
    slug: form.slug || slugify(form.name),
    description: textOrNull(form.description),
    daily_price: Number(form.daily_price),
    hourly_price: numberOrNull(form.hourly_price),
    image_url: textOrNull(form.image_url),
  };

  let result;
  if (editingId != null) {
    // ItemUpdate aceita status e is_active
    const update = { ...payload, status: form.status, is_active: elements.itemForm.elements.is_active.checked };
    result = await callApiOrDemo(api.atualizarItem(editingId, update), { ...findItem(editingId), ...update });
  } else {
    // ItemCreate nao tem status: o servidor cria como "available"
    const create = { tenant_id: state.tenant.id, ...payload };
    result = await callApiOrDemo(api.criarItem(create), { id: Date.now(), ...create, status: "available", is_active: true });
  }
  if (!result.ok) return;

  upsert(state.items, result.data);
  cancelEdit("item");
  renderAll();
});

elements.userForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = formDataToObject(elements.userForm);
  const editingId = state.editing.user;

  let result;
  if (editingId != null) {
    // UserUpdate: a senha so vai se foi preenchida
    const changes = {
      username: form.username,
      role: form.role,
      is_active: elements.userForm.elements.is_active.checked,
    };
    const update = form.password ? { ...changes, password: form.password } : changes;
    result = await callApiOrDemo(api.atualizarUsuario(editingId, update), { ...findUser(editingId), ...changes });
  } else {
    // UserCreate: tenant_id e obrigatorio; o admin so cria "locador" ou "cliente"
    const create = { tenant_id: state.tenant.id, username: form.username, password: form.password, role: form.role };
    result = await callApiOrDemo(api.criarUsuario(create), {
      id: Date.now(),
      tenant_id: create.tenant_id,
      username: create.username,
      role: create.role,
      is_active: true,
    });
  }
  if (!result.ok) return;

  upsert(state.users, result.data); // UserRead nunca traz senha
  cancelEdit("user");
  renderAll();
});

// deactivate: como o registro fica depois do DELETE (null = apagado de verdade)
const REMOVERS = {
  tenant: { call: (id) => api.removerTenant(id), label: "Desativar o tenant", deactivate: { status: "inactive" } },
  category: { call: (id) => api.removerCategoria(id), label: "Remover a categoria", deactivate: null },
  item: { call: (id) => api.removerItem(id), label: "Desativar o item", deactivate: { is_active: false } },
  user: { call: (id) => api.removerUsuario(id), label: "Desativar o usuário", deactivate: { is_active: false } },
};

async function removeRecord(kind, id) {
  const { call, label, deactivate } = REMOVERS[kind];
  if (!confirm(`${label} #${id}?`)) return;

  const list = RECORDS[kind]();
  const current = list.find((record) => record.id === id);
  const result = await callApiOrDemo(call(id), deactivate ? { ...current, ...deactivate } : null);
  if (!result.ok) return;

  if (deactivate) upsert(list, result.data); // a API devolve o registro desativado
  else removeById(list, id); // categoria: 204, foi apagada
  if (state.editing[kind] === id) cancelEdit(kind);
  if (kind === "tenant" && state.tenant?.id === id) state.tenant = result.data;
  renderAll();
}

// ---------------------------------------------------------------------------
// Eventos: logs
// ---------------------------------------------------------------------------

elements.logMethod.innerHTML = [
  `<option value="">Todos</option>`,
  ...LOG_METHODS.map((method) => `<option value="${method}">${method}</option>`),
].join("");

elements.logForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = formDataToObject(elements.logForm);
  state.logFilters = {
    skip: 0,
    limit: Number(form.limit),
    username: form.username,
    method: form.method,
    path: form.path,
    status_code: form.status_code,
    start: form.start ? toIsoWithOffset(form.start) : "",
    end: form.end ? toIsoWithOffset(form.end) : "",
  };
  await loadLogs();
  renderLogs();
});

elements.logForm.addEventListener("reset", () => {
  setTimeout(() => elements.logForm.requestSubmit(), 0);
});

elements.logPrev.addEventListener("click", async () => {
  state.logFilters.skip = Math.max(0, state.logFilters.skip - state.logFilters.limit);
  await loadLogs();
  renderLogs();
});

elements.logNext.addEventListener("click", async () => {
  state.logFilters.skip += state.logFilters.limit;
  await loadLogs();
  renderLogs();
});

// ---------------------------------------------------------------------------
// Eventos: filtros e cliques delegados
// ---------------------------------------------------------------------------

elements.searchItem.addEventListener("input", renderItems);
elements.categoryFilter.addEventListener("change", renderItems);
elements.statusFilter.addEventListener("change", renderItems);

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { dataset } = button;
  const id = Number(dataset.id);

  if (dataset.selectItem) {
    state.selectedItemId = Number(dataset.selectItem);
    renderItemDetail();
  }

  if (dataset.reserveItem) {
    cancelEdit("booking");
    elements.itemSelect.value = dataset.reserveItem;
    document.querySelector("#reservas").scrollIntoView({ behavior: "smooth" });
  }

  if (dataset.edit) startEdit(dataset.edit, id);
  if (dataset.cancelEdit) cancelEdit(dataset.cancelEdit);
  if (dataset.remove) removeRecord(dataset.remove, id);
  if (dataset.bookingAction) runBookingAction(dataset.bookingAction, id);
});

// ---------------------------------------------------------------------------
// Inicio
// ---------------------------------------------------------------------------

renderAll();
checkApi();
loadAll().catch((error) => {
  console.error(error);
  renderAll();
});
