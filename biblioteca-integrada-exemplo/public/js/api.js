const BASE_URL = "/api/v1";

const API_CONTRACT = Object.freeze({
  auth: Object.freeze({
    login: `${BASE_URL}/auth/login`,
  }),
  me: `${BASE_URL}/me`,
  dashboard: `${BASE_URL}/me/dashboard`,
  categories: `${BASE_URL}/categories`,
  items: `${BASE_URL}/items`,
  bookings: `${BASE_URL}/bookings`,
});

const api = {
  token: null,

  async request(path, options = {}) {
    const headers = {
      Accept: "application/json",
      ...options.headers,
    };

    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const response = await fetch(path, { ...options, headers });

    if (response.status === 204) {
      return null;
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || "Erro na requisicao.");
    }

    return data;
  },

  async login(credentials) {
    const data = await this.request(API_CONTRACT.auth.login, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "password",
        username: credentials.username,
        password: credentials.password,
        scope: credentials.scope ?? "",
        client_id: credentials.client_id ?? "string",
        client_secret: credentials.client_secret ?? "********",
      }).toString(),
    });
    this.token = data.access_token;
    return data;
  },

  carregarDashboard() {
    return this.request(API_CONTRACT.dashboard);
  },

  listarCategorias() {
    return this.request(`${API_CONTRACT.categories}?tree=true&include_item_count=true`);
  },

  listarLivros(params = {}) {
    const search = new URLSearchParams(params);
    const suffix = search.toString() ? `?${search.toString()}` : "";
    return this.request(`${API_CONTRACT.items}${suffix}`);
  },

  buscarLivro(id) {
    return this.request(`${API_CONTRACT.items}/${id}`);
  },

  criarLivro(payload) {
    return this.request(API_CONTRACT.items, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  calcularPreco(id, payload) {
    return this.request(`${API_CONTRACT.items}/${id}/pricing/calculate`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  criarReserva(payload) {
    return this.request(API_CONTRACT.bookings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  listarReservas(params = {}) {
    const search = new URLSearchParams(params);
    const suffix = search.toString() ? `?${search.toString()}` : "";
    return this.request(`${API_CONTRACT.bookings}${suffix}`);
  },
};
