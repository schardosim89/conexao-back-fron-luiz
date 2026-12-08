const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const API_PREFIX = "/api/v1";

const tenant = {
  id: "t-1",
  name: "Biblioteca Central",
  slug: "biblioteca-central",
  logo_url: null,
  primary_color: "#146c5f",
};

const user = {
  id: "u-111",
  name: "Joao Silva",
  email: "joao@email.com",
  phone: "+5511999999999",
  document: "123.456.789-00",
  avatar_url: null,
  status: "active",
  user_type: "customer",
  email_verified_at: "2024-01-01T00:00:00Z",
  last_login_at: "2024-01-10T08:00:00Z",
  created_at: "2024-01-01T00:00:00Z",
};

let categories = [
  { id: "c-1", name: "Literatura Brasileira", slug: "literatura-brasileira", parent_id: null, item_count: 2, children: [] },
  { id: "c-2", name: "Memorias", slug: "memorias", parent_id: null, item_count: 1, children: [] },
  { id: "c-3", name: "Tecnologia", slug: "tecnologia", parent_id: null, item_count: 1, children: [] },
];

let items = [
  {
    id: "i-1",
    tenant_id: tenant.id,
    category_id: "c-1",
    category: { id: "c-1", name: "Literatura Brasileira", slug: "literatura-brasileira" },
    name: "Dom Casmurro",
    slug: "dom-casmurro",
    sku: "LIV-001",
    description: "Romance classico de Machado de Assis.",
    short_description: "Romance classico de Machado de Assis.",
    base_price: 8,
    currency: "BRL",
    pricing_model: "per_day",
    deposit_amount: 0,
    total_quantity: 6,
    available_quantity: 4,
    min_rental_duration: 1,
    max_rental_duration: 30,
    images: [],
    specifications: { autor: "Machado de Assis" },
    status: "available",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "i-2",
    tenant_id: tenant.id,
    category_id: "c-2",
    category: { id: "c-2", name: "Memorias", slug: "memorias" },
    name: "Quarto de Despejo",
    slug: "quarto-de-despejo",
    sku: "LIV-002",
    description: "Diario de Carolina Maria de Jesus.",
    short_description: "Diario de Carolina Maria de Jesus.",
    base_price: 10,
    currency: "BRL",
    pricing_model: "per_day",
    deposit_amount: 0,
    total_quantity: 4,
    available_quantity: 2,
    min_rental_duration: 1,
    max_rental_duration: 30,
    images: [],
    specifications: { autor: "Carolina Maria de Jesus" },
    status: "available",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "i-3",
    tenant_id: tenant.id,
    category_id: "c-3",
    category: { id: "c-3", name: "Tecnologia", slug: "tecnologia" },
    name: "Clean Code",
    slug: "clean-code",
    sku: "LIV-003",
    description: "Boas praticas de desenvolvimento de software.",
    short_description: "Boas praticas de desenvolvimento de software.",
    base_price: 18,
    currency: "BRL",
    pricing_model: "per_day",
    deposit_amount: 0,
    total_quantity: 3,
    available_quantity: 0,
    min_rental_duration: 1,
    max_rental_duration: 30,
    images: [],
    specifications: { autor: "Robert C. Martin" },
    status: "reserved",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
];

let bookings = [
  {
    id: "b-1",
    tenant_id: tenant.id,
    booking_number: "BK-2024-0001",
    customer: { id: user.id, name: user.name, email: user.email },
    created_by: user.id,
    status: "confirmed",
    starts_at: "2024-01-10T08:00:00Z",
    ends_at: "2024-01-15T18:00:00Z",
    items: [
      {
        id: "bi-1",
        item_id: "i-1",
        item_name: "Dom Casmurro",
        item_image: null,
        quantity: 1,
        start_at: "2024-01-10T08:00:00Z",
        end_at: "2024-01-15T18:00:00Z",
        unit_price: 8,
        pricing_model: "per_day",
        duration_units: 5,
        line_subtotal: 40,
        line_discount: 0,
        line_total: 40,
      },
    ],
    subtotal: 40,
    discount_amount: 0,
    tax_amount: 0,
    deposit_amount: 0,
    total_amount: 40,
    currency: "BRL",
    payment_status: "paid",
    payment_method: "pix",
    fulfillment_type: "pickup",
    delivery_address: null,
    delivery_fee: 0,
    notes: "Retirada no balcao.",
    confirmed_at: "2024-01-05T10:05:00Z",
    cancelled_at: null,
    created_at: "2024-01-05T10:00:00Z",
    updated_at: "2024-01-05T10:05:00Z",
  },
];

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function sendError(response, statusCode, code, message, details = null) {
  sendJson(response, statusCode, {
    error: { code, message, details },
    request_id: `req_${Date.now().toString(36)}`,
  });
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;
    });

    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function meta(total, page = 1, perPage = 20) {
  return { page, per_page: perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) };
}

function envelope(data, page = 1, perPage = 20) {
  return { data, meta: meta(data.length, page, perPage) };
}

function routeParts(url) {
  return url.pathname.replace(API_PREFIX, "").split("/").filter(Boolean);
}

function daysBetween(startAt, endAt) {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(diff, 1);
}

function publicItem(item) {
  return { ...item };
}

function dashboardPayload() {
  const totalSpent = bookings.reduce((sum, booking) => sum + Number(booking.total_amount || 0), 0);

  return {
    user: { id: user.id, name: user.name, avatar_url: user.avatar_url },
    tenant,
    stats: [
      { key: "total_bookings", label: "Reservas", value: bookings.length, previous_value: 0, delta_percent: 100, trend: "up", format: "number", icon: "calendar", color: "primary" },
      { key: "upcoming", label: "Proximas", value: bookings.filter((booking) => booking.status === "confirmed").length, format: "number", icon: "clock", color: "info" },
      { key: "active_rentals", label: "Em curso", value: bookings.filter((booking) => booking.status === "in_progress").length, format: "number", icon: "book", color: "warning" },
      { key: "total_spent", label: "Total gasto", value: totalSpent, format: "currency", currency: "BRL", icon: "dollar-sign", color: "success" },
    ],
    recent_activity: bookings.slice(0, 5).map((booking) => ({
      id: `a-${booking.id}`,
      activity_type: "booking.created",
      entity_type: "booking",
      entity_id: booking.id,
      title: `Reserva #${booking.booking_number} criada`,
      description: booking.items.map((item) => `${item.item_name} x ${item.quantity}`).join(", "),
      icon: "calendar-plus",
      color: "success",
      metadata: { total: booking.total_amount },
      created_at: booking.created_at,
    })),
    upcoming_bookings: bookings
      .filter((booking) => booking.status === "confirmed" || booking.status === "pending")
      .map((booking) => ({
        id: booking.id,
        booking_number: booking.booking_number,
        status: booking.status,
        starts_at: booking.starts_at,
        ends_at: booking.ends_at,
        total_amount: booking.total_amount,
        currency: booking.currency,
        items_count: booking.items.length,
        cover_image: null,
      })),
    active_rentals: [],
  };
}

function handleLogin(request, response) {
  if (request.method !== "POST") {
    sendError(response, 405, "method_not_allowed", "Metodo nao permitido.");
    return;
  }

  sendJson(response, 200, {
    access_token: "mock_access_token",
    refresh_token: "mock_refresh_token",
    token_type: "bearer",
    expires_in: 3600,
    user,
    memberships: [
      {
        id: "m-1",
        tenant_id: tenant.id,
        tenant_name: tenant.name,
        tenant_slug: tenant.slug,
        role: "customer",
        status: "active",
      },
    ],
  });
}

function handleMe(request, response, parts) {
  if (parts[1] === "dashboard" && request.method === "GET") {
    sendJson(response, 200, dashboardPayload());
    return;
  }

  if (!parts[1] && request.method === "GET") {
    sendJson(response, 200, user);
    return;
  }

  sendError(response, 404, "not_found", "Recurso nao encontrado.");
}

function handleCategories(request, response) {
  if (request.method !== "GET") {
    sendError(response, 405, "method_not_allowed", "Metodo nao permitido.");
    return;
  }

  sendJson(response, 200, { data: categories });
}

async function handleItems(request, response, parts, url) {
  const id = parts[1];
  const nested = parts[2];

  if (request.method === "GET" && !id) {
    const search = (url.searchParams.get("search") || "").toLowerCase();
    const status = url.searchParams.get("status") || "";
    const categoryId = url.searchParams.get("category_id") || "";
    const filtered = items.filter((item) => {
      const matchesSearch = !search || [item.name, item.sku, item.category?.name].some((value) => String(value || "").toLowerCase().includes(search));
      const matchesStatus = !status || item.status === status;
      const matchesCategory = !categoryId || item.category_id === categoryId;
      return matchesSearch && matchesStatus && matchesCategory;
    });

    sendJson(response, 200, envelope(filtered.map(publicItem)));
    return;
  }

  if (request.method === "POST" && !id) {
    const body = await readBody(request);
    const category = categories.find((current) => current.id === body.category_id)
      || categories.find((current) => current.name === body.category_name)
      || categories[0];
    const item = {
      id: makeId("i"),
      tenant_id: tenant.id,
      category_id: category.id,
      category: { id: category.id, name: category.name, slug: category.slug },
      name: body.name,
      slug: body.slug || String(body.name || "livro").toLowerCase().replaceAll(" ", "-"),
      sku: body.sku || `LIV-${String(items.length + 1).padStart(3, "0")}`,
      description: body.description || "Livro cadastrado pelo exemplo integrado.",
      short_description: body.short_description || "Livro cadastrado pelo exemplo integrado.",
      base_price: Number(body.base_price || 8),
      currency: body.currency || "BRL",
      pricing_model: body.pricing_model || "per_day",
      deposit_amount: Number(body.deposit_amount || 0),
      total_quantity: Number(body.total_quantity || 1),
      available_quantity: Number(body.total_quantity || 1),
      min_rental_duration: 1,
      max_rental_duration: 30,
      images: [],
      specifications: body.specifications || {},
      status: body.status || "available",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    items.unshift(item);
    category.item_count = (category.item_count || 0) + 1;
    sendJson(response, 201, item);
    return;
  }

  const item = items.find((current) => current.id === id);
  if (!item) {
    sendError(response, 404, "item_not_found", "Item nao encontrado.");
    return;
  }

  if (request.method === "GET" && id && !nested) {
    sendJson(response, 200, publicItem(item));
    return;
  }

  if (request.method === "GET" && nested === "availability") {
    const startAt = url.searchParams.get("start_at");
    const endAt = url.searchParams.get("end_at");
    sendJson(response, 200, {
      item_id: item.id,
      start_at: startAt,
      end_at: endAt,
      total_quantity: item.total_quantity,
      available_quantity: item.available_quantity,
      is_available: item.available_quantity > 0,
      min_required_quantity: 1,
      conflicting_bookings: Math.max(item.total_quantity - item.available_quantity, 0),
      next_available_slot: item.available_quantity > 0 ? null : { start_at: "2024-01-16T08:00:00Z", end_at: "2024-01-20T18:00:00Z" },
    });
    return;
  }

  if (request.method === "POST" && nested === "pricing" && parts[3] === "calculate") {
    const body = await readBody(request);
    const quantity = Number(body.quantity || 1);
    const duration = daysBetween(body.start_at, body.end_at);
    const subtotal = item.base_price * quantity * duration;
    sendJson(response, 200, {
      item_id: item.id,
      quantity,
      duration_units: duration,
      unit_price: item.base_price,
      pricing_model: item.pricing_model,
      subtotal,
      discount_amount: 0,
      discounts: [],
      tax_amount: 0,
      deposit_amount: 0,
      total: subtotal,
      currency: item.currency,
    });
    return;
  }

  sendError(response, 405, "method_not_allowed", "Metodo nao permitido.");
}

async function handleBookings(request, response, parts, url) {
  if (request.method === "GET" && !parts[1]) {
    const status = url.searchParams.get("status") || "";
    const filtered = status ? bookings.filter((booking) => booking.status === status) : bookings;
    sendJson(response, 200, envelope(filtered));
    return;
  }

  if (request.method === "POST" && !parts[1]) {
    const body = await readBody(request);
    const requestedItems = Array.isArray(body.items) ? body.items : [];

    if (!requestedItems.length) {
      sendError(response, 400, "validation_error", "Informe ao menos um item.");
      return;
    }

    const bookingItems = [];
    let subtotal = 0;

    for (const requested of requestedItems) {
      const item = items.find((current) => current.id === requested.item_id);
      const quantity = Number(requested.quantity || 1);

      if (!item) {
        sendError(response, 404, "item_not_found", "Item nao encontrado.", { item_id: requested.item_id });
        return;
      }

      if (item.available_quantity < quantity) {
        sendError(response, 409, "insufficient_availability", "Estoque insuficiente para o periodo.", {
          item_id: item.id,
          item_name: item.name,
          requested: quantity,
          available: item.available_quantity,
        });
        return;
      }

      const duration = daysBetween(requested.start_at, requested.end_at);
      const lineSubtotal = item.base_price * quantity * duration;
      subtotal += lineSubtotal;
      item.available_quantity -= quantity;
      item.status = item.available_quantity > 0 ? "available" : "reserved";

      bookingItems.push({
        id: makeId("bi"),
        item_id: item.id,
        item_name: item.name,
        item_image: null,
        quantity,
        start_at: requested.start_at,
        end_at: requested.end_at,
        unit_price: item.base_price,
        pricing_model: item.pricing_model,
        duration_units: duration,
        line_subtotal: lineSubtotal,
        line_discount: 0,
        line_total: lineSubtotal,
      });
    }

    const firstItem = bookingItems[0];
    const booking = {
      id: makeId("b"),
      tenant_id: tenant.id,
      booking_number: `BK-2024-${String(bookings.length + 1).padStart(4, "0")}`,
      customer: { id: user.id, name: user.name, email: user.email },
      created_by: user.id,
      status: "pending",
      starts_at: firstItem.start_at,
      ends_at: firstItem.end_at,
      items: bookingItems,
      subtotal,
      discount_amount: 0,
      tax_amount: 0,
      deposit_amount: 0,
      total_amount: subtotal,
      currency: "BRL",
      payment_status: "pending",
      payment_method: null,
      fulfillment_type: body.fulfillment_type || "pickup",
      delivery_address: body.delivery_address || null,
      delivery_fee: 0,
      notes: body.notes || "",
      confirmed_at: null,
      cancelled_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    bookings.unshift(booking);
    sendJson(response, 201, booking);
    return;
  }

  sendError(response, 405, "method_not_allowed", "Metodo nao permitido.");
}

function serveStatic(request, response, url) {
  const requestedPath = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, requestedPath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    response.writeHead(403);
    response.end("Acesso negado.");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(404);
      response.end("Arquivo nao encontrado.");
      return;
    }

    const extension = path.extname(filePath);
    response.writeHead(200, {
      "Content-Type": contentTypes[extension] || "text/plain; charset=utf-8",
    });
    response.end(content);
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  try {
    if (!url.pathname.startsWith(API_PREFIX)) {
      serveStatic(request, response, url);
      return;
    }

    const parts = routeParts(url);

    if (parts[0] === "auth" && parts[1] === "login") {
      handleLogin(request, response);
      return;
    }

    if (parts[0] === "me") {
      handleMe(request, response, parts);
      return;
    }

    if (parts[0] === "categories") {
      handleCategories(request, response);
      return;
    }

    if (parts[0] === "items") {
      await handleItems(request, response, parts, url);
      return;
    }

    if (parts[0] === "bookings") {
      await handleBookings(request, response, parts, url);
      return;
    }

    sendError(response, 404, "not_found", "Recurso nao encontrado.");
  } catch (error) {
    sendError(response, 400, "bad_request", "Requisicao invalida.", { message: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`Biblioteca integrada em http://localhost:${PORT}`);
});
