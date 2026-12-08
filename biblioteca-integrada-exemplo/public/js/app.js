const state = {
  dashboard: null,
  categories: [],
  books: [],
  bookings: [],
  selectedBookId: null,
  loggedUser: null,
};

const elements = {
  loginForm: document.querySelector("#form-login"),
  loginSummary: document.querySelector("#login-summary"),
  tenantLabel: document.querySelector("#tenant-label"),
  stats: document.querySelector("#dashboard-stats"),
  activities: document.querySelector("#lista-atividades"),
  upcoming: document.querySelector("#lista-proximas"),
  searchBook: document.querySelector("#busca-livro"),
  categoryFilter: document.querySelector("#filtro-categoria"),
  statusFilter: document.querySelector("#filtro-status"),
  bookList: document.querySelector("#lista-livros"),
  bookDetail: document.querySelector("#detalhe-livro"),
  bookSelect: document.querySelector("#select-livro"),
  bookForm: document.querySelector("#form-livro"),
  bookingForm: document.querySelector("#form-reserva"),
  bookingList: document.querySelector("#lista-reservas"),
};

function formDataToObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function formatCurrency(value, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value || 0);
}

function formatDate(value) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR").format(new Date(value));
}

function collectionFromResponse(response) {
  if (Array.isArray(response)) {
    return response;
  }

  return response?.data || [];
}

function renderEmpty(container, message) {
  container.innerHTML = `<div class="empty-state">${message}</div>`;
}

function renderLoginSummary() {
  const tenant = state.dashboard?.tenant;
  const items = [
    { label: "Usuario", value: state.loggedUser?.name || "Nao autenticado" },
    { label: "Tenant", value: tenant?.name || "-" },
    { label: "Base URL", value: BASE_URL },
  ];

  elements.loginSummary.innerHTML = items
    .map(
      (item) => `
        <div class="col-12 col-md-4">
          <div class="border rounded p-3 h-100">
            <span class="small text-secondary d-block">${item.label}</span>
            <strong>${item.value}</strong>
          </div>
        </div>
      `,
    )
    .join("");
}

function renderDashboard() {
  if (!state.dashboard) {
    renderEmpty(elements.stats, "Dashboard ainda nao carregado.");
    return;
  }

  elements.tenantLabel.textContent = state.dashboard.tenant.name;
  elements.stats.innerHTML = state.dashboard.stats
    .map(
      (stat) => `
        <div class="col-12 col-md-6 col-xl-3">
          <article class="card border-0 shadow-sm metric-card">
            <div class="card-body d-flex justify-content-between gap-3">
              <div>
                <p class="text-secondary mb-1">${stat.label}</p>
                <strong class="fs-3">${stat.format === "currency" ? formatCurrency(stat.value, stat.currency) : stat.value}</strong>
              </div>
              <span class="metric-icon">${stat.label.slice(0, 1)}</span>
            </div>
          </article>
        </div>
      `,
    )
    .join("");

  elements.activities.innerHTML = state.dashboard.recent_activity.length
    ? state.dashboard.recent_activity
        .map(
          (activity) => `
            <article class="list-group-item">
              <div>
                <strong>${activity.title}</strong>
                <p class="text-secondary">${activity.description} - ${formatDate(activity.created_at)}</p>
              </div>
              <span class="badge text-bg-success">${activity.color}</span>
            </article>
          `,
        )
        .join("")
    : `<div class="empty-state">Nenhuma atividade recente.</div>`;

  elements.upcoming.innerHTML = state.dashboard.upcoming_bookings.length
    ? state.dashboard.upcoming_bookings
        .map(
          (booking) => `
            <article class="list-group-item">
              <div>
                <strong>${booking.booking_number}</strong>
                <p class="text-secondary">${formatDate(booking.starts_at)} ate ${formatDate(booking.ends_at)}</p>
              </div>
              <span class="badge text-bg-light">${formatCurrency(booking.total_amount, booking.currency)}</span>
            </article>
          `,
        )
        .join("")
    : `<div class="empty-state">Nenhuma reserva futura.</div>`;
}

function renderCategories() {
  elements.categoryFilter.innerHTML = [
    `<option value="">Todas</option>`,
    ...state.categories.map((category) => `<option value="${category.id}">${category.name}</option>`),
  ].join("");
}

function getFilteredBooks() {
  const search = elements.searchBook.value.trim().toLowerCase();
  const categoryId = elements.categoryFilter.value;
  const status = elements.statusFilter.value;

  return state.books.filter((book) => {
    const matchesSearch = !search || [book.name, book.sku, book.category?.name]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(search));
    const matchesCategory = !categoryId || book.category_id === categoryId;
    const matchesStatus = !status || book.status === status;
    return matchesSearch && matchesCategory && matchesStatus;
  });
}

function renderBooks() {
  const books = getFilteredBooks();

  if (!books.length) {
    renderEmpty(elements.bookList, "Nenhum livro encontrado.");
  } else {
    elements.bookList.innerHTML = books
      .map(
        (book) => `
          <article class="list-group-item">
            <div class="d-flex gap-3">
              <div class="book-cover">${book.name.slice(0, 1)}</div>
              <div>
                <strong>${book.name}</strong>
                <p class="text-secondary">
                  ${book.category?.name || "Sem categoria"} - ${book.sku} -
                  <span class="badge text-bg-light">${book.status}</span>
                </p>
              </div>
            </div>
            <div class="actions">
              <button class="btn btn-outline-success btn-sm" type="button" data-select-book="${book.id}">Ver</button>
              <button class="btn btn-outline-secondary btn-sm" type="button" data-reserve-book="${book.id}">Reservar</button>
            </div>
          </article>
        `,
      )
      .join("");
  }

  const availableBooks = state.books.filter((book) => book.status === "available" && book.available_quantity > 0);
  elements.bookSelect.innerHTML = availableBooks
    .map((book) => `<option value="${book.id}">${book.name}</option>`)
    .join("");

  renderBookDetail();
}

function renderBookDetail() {
  const book = state.books.find((current) => current.id === state.selectedBookId) || state.books[0];

  if (!book) {
    renderEmpty(elements.bookDetail, "Selecione um livro.");
    return;
  }

  state.selectedBookId = book.id;
  elements.bookDetail.innerHTML = `
    <div class="d-grid gap-3">
      <div class="book-cover">${book.name.slice(0, 1)}</div>
      <div>
        <h4 class="h5 mb-1">${book.name}</h4>
        <p class="text-secondary mb-0">${book.short_description}</p>
      </div>
      <dl class="row mb-0">
        <dt class="col-5">SKU</dt>
        <dd class="col-7">${book.sku}</dd>
        <dt class="col-5">Categoria</dt>
        <dd class="col-7">${book.category?.name || "-"}</dd>
        <dt class="col-5">Disponiveis</dt>
        <dd class="col-7">${book.available_quantity}/${book.total_quantity}</dd>
        <dt class="col-5">Preco</dt>
        <dd class="col-7">${formatCurrency(book.base_price, book.currency)} por dia</dd>
      </dl>
    </div>
  `;
}

function renderBookings() {
  if (!state.bookings.length) {
    renderEmpty(elements.bookingList, "Nenhuma reserva cadastrada.");
    return;
  }

  elements.bookingList.innerHTML = state.bookings
    .map(
      (booking) => `
        <article class="list-group-item">
          <div>
            <strong>${booking.booking_number}</strong>
            <p class="text-secondary">
              ${booking.customer?.name || "Cliente logado"} -
              ${formatDate(booking.starts_at)} ate ${formatDate(booking.ends_at)} -
              <span class="badge text-bg-light">${booking.status}</span>
            </p>
          </div>
          <span class="badge text-bg-success">${formatCurrency(booking.total_amount, booking.currency)}</span>
        </article>
      `,
    )
    .join("");
}

function renderAll() {
  renderLoginSummary();
  renderDashboard();
  renderCategories();
  renderBooks();
  renderBookings();
}

async function loadAll() {
  const [dashboard, categoriesResponse, booksResponse, bookingsResponse] = await Promise.all([
    api.carregarDashboard(),
    api.listarCategorias(),
    api.listarLivros(),
    api.listarReservas(),
  ]);

  state.dashboard = dashboard;
  state.loggedUser = dashboard.user;
  state.categories = collectionFromResponse(categoriesResponse);
  state.books = collectionFromResponse(booksResponse);
  state.bookings = collectionFromResponse(bookingsResponse);
  state.selectedBookId = state.books[0]?.id || null;
  renderAll();
}

elements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const response = await api.login(formDataToObject(elements.loginForm));
  state.loggedUser = response.user;
  await loadAll();
});

elements.bookForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = formDataToObject(elements.bookForm);
  await api.criarLivro({
    name: payload.name,
    category_name: payload.category_name,
    base_price: Number(payload.base_price || 0),
    currency: "BRL",
    total_quantity: 1,
    status: "available",
  });
  elements.bookForm.reset();
  await loadAll();
});

elements.bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = formDataToObject(elements.bookingForm);
  await api.criarReserva({
    customer_id: null,
    items: [
      {
        item_id: form.item_id,
        quantity: Number(form.quantity || 1),
        start_at: form.start_at,
        end_at: form.end_at,
      },
    ],
    fulfillment_type: "pickup",
    notes: "Reserva criada pelo exemplo integrado.",
    metadata: {},
  });
  elements.bookingForm.reset();
  await loadAll();
});

elements.searchBook.addEventListener("input", renderBooks);
elements.categoryFilter.addEventListener("change", renderBooks);
elements.statusFilter.addEventListener("change", renderBooks);

document.addEventListener("click", (event) => {
  const selectBookId = event.target.dataset.selectBook;
  const reserveBookId = event.target.dataset.reserveBook;

  if (selectBookId) {
    state.selectedBookId = selectBookId;
    renderBookDetail();
  }

  if (reserveBookId) {
    elements.bookSelect.value = reserveBookId;
    document.querySelector("#reservas").scrollIntoView({ behavior: "smooth" });
  }
});

loadAll().catch((error) => {
  console.error(error);
  alert(error.message);
});
