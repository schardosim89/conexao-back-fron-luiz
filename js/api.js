const BASE_URL = "http://127.0.0.1:8000";

// Contrato do back-end sistema-locacoes-turma-K2 ("Template INFO8B API").
// Documentacao interativa: http://127.0.0.1:8000/docs
// - NAO existe prefixo /api/v1.
// - Rotas de colecao terminam com barra (ex.: /items/). Sem a barra o FastAPI responde 307.
// - Erros chegam como { "detail": ... }.
// - Atualizacao e sempre PATCH (parcial): mande so os campos que mudaram.
// - Multi-tenant: Category, Item, User e Booking tem tenant_id.
//   admin   -> global; nas listagens PRECISA mandar ?tenant_id= (senao 422 "Informe o tenant_id").
//   locador -> so o proprio tenant (o back-end usa o tenant_id do token).
//   cliente -> consulta itens/categorias e ve so as proprias reservas (GET /bookings/me).
//
// Permissoes (quem pode chamar cada rota; fora disso a API responde 403):
//   /tenants/  ......................... so admin
//   /users/    GET: admin e locador | POST, PATCH, DELETE: so admin
//   /categories/ e /items/  GET: qualquer usuario logado | POST, PATCH, DELETE: admin e locador
//   /bookings/ POST e availability: qualquer logado | GET, PATCH, confirm/cancel/complete: admin e locador
//   /bookings/me ....................... so cliente
//   /logs/     ......................... so admin
const API_CONTRACT = Object.freeze({
  health: `${BASE_URL}/health-check/`, // GET (publico)
  auth: Object.freeze({
    login: `${BASE_URL}/auth/login`, // POST form-urlencoded -> { access_token, token_type }
    me: `${BASE_URL}/auth/me`, // GET -> UserRead
  }),
  tenants: `${BASE_URL}/tenants/`, // GET ?skip=&limit= | GET/PATCH/DELETE {tenant_id} | POST
  users: `${BASE_URL}/users/`, // GET ?tenant_id=&skip=&limit= | GET/PATCH/DELETE {id} | POST
  categories: `${BASE_URL}/categories/`, // GET ?tenant_id=&skip=&limit= | GET/PATCH/DELETE {category_id} | POST
  items: `${BASE_URL}/items/`, // GET ?tenant_id=&category_id=&skip=&limit= | GET/PATCH/DELETE {id} | POST
  bookings: `${BASE_URL}/bookings/`, // GET ?tenant_id= | POST | me | availability | {id} | confirm/cancel/complete
  logs: `${BASE_URL}/logs/`, // GET ?skip=&limit=&username=&method=&path=&status_code=&start=&end=
});

// Enums da API (models/enums.py)
const TENANT_STATUS = Object.freeze(["active", "inactive"]);
const ITEM_STATUS = Object.freeze(["available", "unavailable", "maintenance"]);
const BOOKING_STATUS = Object.freeze(["pending", "confirmed", "cancelled", "completed"]);
const USER_ROLES = Object.freeze(["admin", "locador", "cliente"]);
const CREATABLE_ROLES = Object.freeze(["locador", "cliente"]); // o admin nao cria outro admin pela API
const LOG_METHODS = Object.freeze(["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]);

function extractErrorMessage(data, status) {
  // FastAPI: { detail: "texto" } ou { detail: [{ loc, msg, type }] } (422 de validacao)
  if (data && typeof data.detail === "string") return data.detail;
  if (data && Array.isArray(data.detail)) {
    return data.detail.map((erro) => `${erro.loc?.slice(-1)[0] ?? "campo"}: ${erro.msg}`).join(" | ");
  }
  return `Erro na requisicao (HTTP ${status}).`;
}

// Monta a query string ignorando valores vazios.
// Ex.: buildQuery({ tenant_id: 1, item_id: "" }) -> "?tenant_id=1"
function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== "") query.set(key, String(value));
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

// O back-end converte tudo para UTC; datas sem fuso sao tratadas como UTC.
// Converte "2026-11-10" ou "2026-11-10T09:00" (horario local) para ISO com fuso,
// ex.: "2026-11-10T09:00:00-03:00".
function toIsoWithOffset(value, defaultTime = "09:00") {
  const local = value.includes("T") ? value : `${value}T${defaultTime}`;
  const withSeconds = local.length === 16 ? `${local}:00` : local;
  const offset = -new Date(withSeconds).getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const pad = (n) => String(Math.floor(Math.abs(n))).padStart(2, "0");
  return `${withSeconds}${sign}${pad(offset / 60)}:${pad(offset % 60)}`;
}

// Erro lancado enquanto um fetch ainda tem campo em branco.
// O app.js mostra o aviso no console e usa os dados de demonstracao.
function todoError(message) {
  const error = new Error(`TODO [ALUNO]: ${message} Veja no stack qual metodo de js/api.js falta completar.`);
  error.todo = true;
  return error;
}

const api = {
  token: null,

  // Funcao central de comunicacao com o back-end (JA PRONTA).
  // Recebe a URL completa e as opcoes do fetch: { method, headers, body }.
  async request(url, options = {}) {
    // Guarda didatica: avisa quando uma lacuna ainda esta em branco.
    if (url === "") throw todoError("a URL esta em branco.");
    if (options.method === "") throw todoError("o metodo HTTP (method) esta em branco.");
    if (["POST", "PUT", "PATCH"].includes(options.method) && options.body === "") {
      throw todoError(`o body do ${options.method} esta em branco.`);
    }

    const headers = {
      Accept: "application/json",
      ...options.headers,
    };

    // Todo body em JSON precisa avisar o servidor do formato.
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    // Rotas protegidas exigem o token recebido no login.
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const response = await fetch(url, { ...options, headers });

    // 204 No Content: deu certo, mas nao tem corpo (ex.: DELETE de categoria).
    if (response.status === 204) {
      return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const error = new Error(extractErrorMessage(data, response.status));
      error.status = response.status; // 401 sem token | 403 papel/tenant | 404 | 409 conflito | 422 validacao
      throw error;
    }

    return data;
  },

  // ======================================================================
  // AUTH (JA IMPLEMENTADO - use como exemplo para completar os demais)
  // ======================================================================

  // POST /auth/login  body form-urlencoded: { username, password }  -> 200 Token
  async login({ username, password }) {
    const data = await this.request(API_CONTRACT.auth.login, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "password", username, password }).toString(),
    });
    this.token = data.access_token;
    return data; // { access_token, token_type: "bearer" }
  },

  // GET /auth/me  (token) -> 200 UserRead { id, tenant_id, username, role, is_active }
  async buscarUsuarioLogado() {
    return this.request(API_CONTRACT.auth.me, {
      method: "GET",
    });
  },

  // ======================================================================
  // CATEGORIES (JA IMPLEMENTADO - CRUD completo de exemplo)
  // Os outros recursos (tenants, usuarios, itens) seguem exatamente o mesmo
  // molde: listar (GET + query), buscar (GET + id), criar (POST + JSON),
  // atualizar (PATCH + id + JSON) e remover (DELETE + id).
  // ======================================================================

  // GET /categories/?tenant_id=&skip=&limit=  (qualquer logado) -> 200 CategoryRead[]
  // CategoryRead: { id, tenant_id, name, slug, description, parent_id }
  // Filtros vao na URL (query string). buildQuery ignora os campos vazios:
  // buildQuery({ tenant_id: 1, skip: undefined }) -> "?tenant_id=1"
  async listarCategorias({ tenant_id, skip, limit } = {}) {
    return this.request(`${API_CONTRACT.categories}${buildQuery({ tenant_id, skip, limit })}`, {
      method: "GET",
    });
  },

  // GET /categories/{category_id}  -> 200 CategoryRead | 404
  // A URL base ja termina com "/", entao basta concatenar o id: /categories/5
  async buscarCategoria(id) {
    return this.request(`${API_CONTRACT.categories}${id}`, {
      method: "GET",
    });
  },

  // POST /categories/  (admin e locador) -> 201 CategoryRead | 409 slug ja existe no tenant
  // body (CategoryCreate): { tenant_id*, name*, slug*, description, parent_id }
  // O objeto vira texto JSON; o request() ja coloca o Content-Type: application/json.
  async criarCategoria(payload) {
    return this.request(API_CONTRACT.categories, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // PATCH /categories/{category_id}  (admin e locador) -> 200 CategoryRead
  // body (CategoryUpdate): { name, slug, description, parent_id }  (todos opcionais)
  // PATCH e atualizacao PARCIAL: so os campos enviados mudam.
  async atualizarCategoria(id, payload) {
    return this.request(`${API_CONTRACT.categories}${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  // DELETE /categories/{category_id}  (admin e locador)
  // -> 204 sem corpo (o request() devolve null) | 409 "Categoria em uso por itens ou subcategorias"
  // DELETE nao tem body.
  async removerCategoria(id) {
    return this.request(`${API_CONTRACT.categories}${id}`, {
      method: "DELETE",
    });
  },

  // ======================================================================
  // A PARTIR DAQUI: complete os campos em branco ("") de cada fetch.
  // Cada comentario mostra o contrato: verbo, rota, parametros, body e resposta.
  // ======================================================================

  // ---------- HEALTH ----------

  // GET /health-check/  (publico, sem token)
  // -> 200 "Conexao estabelecida com sucesso 200 OK" | 503 banco indisponivel
  async verificarApi() {
    return this.request(
      "", // TODO [ALUNO]: URL do health-check (veja API_CONTRACT)
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // ---------- TENANTS (so admin) ----------

  // GET /tenants/?skip=&limit=  -> 200 TenantRead[]
  // TenantRead: { id, name, slug, domain, logo_url, currency, timezone, language,
  //               min_rental_hours, max_rental_days, advance_booking_days, status }
  async listarTenants({ skip, limit } = {}) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de tenants + buildQuery({ skip, limit })
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // GET /tenants/{tenant_id}  -> 200 TenantRead | 404
  async buscarTenant(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de tenants + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // POST /tenants/  -> 201 TenantRead | 409 slug ja existe
  // body (TenantCreate): { name*, slug*, domain, logo_url, currency, timezone, language,
  //                        min_rental_hours (>=1), max_rental_days (>=1), advance_booking_days (>=0) }
  async criarTenant(payload) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de tenants
      {
        method: "", // TODO [ALUNO]: verbo HTTP que cria um recurso
        body: "", // TODO [ALUNO]: payload convertido para texto JSON
      },
    );
  },

  // PATCH /tenants/{tenant_id}  -> 200 TenantRead
  // body (TenantUpdate): os mesmos campos, todos opcionais, + status ("active" | "inactive")
  async atualizarTenant(id, payload) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de tenants + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP de atualizacao PARCIAL
        body: "", // TODO [ALUNO]: payload convertido para texto JSON
      },
    );
  },

  // DELETE /tenants/{tenant_id}  -> 200 TenantRead com status "inactive"
  // (o tenant NAO e apagado: so desativado)
  async removerTenant(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de tenants + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP que remove um recurso
      },
    );
  },

  // ---------- USERS ----------

  // GET /users/?tenant_id=&skip=&limit=  (admin e locador) -> 200 UserRead[]
  // UserRead: { id, tenant_id, username, role, is_active }  (nunca traz senha)
  async listarUsuarios({ tenant_id, skip, limit } = {}) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de usuarios + buildQuery({ tenant_id, skip, limit })
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // GET /users/{id}  (admin e locador) -> 200 UserRead | 404
  async buscarUsuario(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de usuarios + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // POST /users/  (so admin) -> 201 UserRead | 403 role admin | 404 tenant | 409 username em uso
  // body (UserCreate): { tenant_id*, username* (3-50), password* (min 6), role: "locador" | "cliente" }
  async criarUsuario(payload) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de usuarios
      {
        method: "", // TODO [ALUNO]: verbo HTTP que cria um recurso
        body: "", // TODO [ALUNO]: payload convertido para texto JSON
      },
    );
  },

  // PATCH /users/{id}  (so admin) -> 200 UserRead
  // body (UserUpdate): { username, password, role, is_active }  (todos opcionais)
  async atualizarUsuario(id, payload) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de usuarios + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP de atualizacao PARCIAL
        body: "", // TODO [ALUNO]: payload convertido para texto JSON
      },
    );
  },

  // DELETE /users/{id}  (so admin) -> 200 UserRead com is_active = false  (desativa, nao apaga)
  async removerUsuario(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de usuarios + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP que remove um recurso
      },
    );
  },

  // ---------- ITEMS ----------

  // GET /items/?tenant_id=&category_id=&skip=&limit=  (qualquer logado) -> 200 ItemRead[]
  // ItemRead: { id, tenant_id, category_id, owner_id, name, slug, description,
  //             daily_price, hourly_price, image_url, status, is_active }
  // Atencao: daily_price e hourly_price chegam como texto ("50.00").
  async listarItens({ tenant_id, category_id, skip, limit } = {}) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de itens + buildQuery({ tenant_id, category_id, skip, limit })
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // GET /items/{id}  -> 200 ItemRead | 404
  async buscarItem(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de itens + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // POST /items/  (admin e locador) -> 201 ItemRead (status "available") | 404 categoria/dono | 409 slug
  // body (ItemCreate): { tenant_id*, name*, slug*, daily_price* (>=0), category_id, owner_id (um locador
  //                      do mesmo tenant), description, hourly_price, image_url }  (sem status)
  async criarItem(payload) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de itens
      {
        method: "", // TODO [ALUNO]: verbo HTTP que cria um recurso
        body: "", // TODO [ALUNO]: payload convertido para texto JSON
      },
    );
  },

  // PATCH /items/{id}  (admin e locador) -> 200 ItemRead
  // body (ItemUpdate): os campos do ItemCreate (sem tenant_id), todos opcionais, + status e is_active
  async atualizarItem(id, payload) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de itens + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP de atualizacao PARCIAL
        body: "", // TODO [ALUNO]: payload convertido para texto JSON
      },
    );
  },

  // DELETE /items/{id}  (admin e locador) -> 200 ItemRead com is_active = false  (desativa, nao apaga)
  async removerItem(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de itens + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP que remove um recurso
      },
    );
  },

  // ---------- BOOKINGS (reservas) ----------

  // GET /bookings/availability?item_id=&start_at=&end_at=  (qualquer logado; todos obrigatorios)
  // -> 200 AvailabilityRead { item_id, start_at, end_at, available }
  async verificarDisponibilidade({ item_id, start_at, end_at }) {
    return this.request(
      "", // TODO [ALUNO]: URL de bookings + "availability" + buildQuery({ item_id, start_at, end_at })
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // POST /bookings/  (qualquer logado; o cliente so para ele mesmo) -> 201 BookingRead (status "pending")
  // body (BookingCreate): { tenant_id*, item_id*, user_id*, start_at*, end_at*, notes }
  // NAO enviar status nem total_amount: o servidor calcula o valor.
  // Erros: 403 (outro tenant/usuario), 404 (tenant/item/user), 409 (item ja reservado), 422 (regras do tenant).
  async criarReserva(payload) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de bookings
      {
        method: "", // TODO [ALUNO]: verbo HTTP que cria um recurso
        body: "", // TODO [ALUNO]: payload convertido para texto JSON
      },
    );
  },

  // GET /bookings/?tenant_id=&item_id=&user_id=&booking_status=  (admin e locador)
  // -> 200 BookingRead[] { id, tenant_id, item_id, user_id, start_at, end_at, status, total_amount, notes }
  async listarReservas({ tenant_id, item_id, user_id, booking_status } = {}) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de bookings + buildQuery({ tenant_id, item_id, user_id, booking_status })
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // GET /bookings/me  (so cliente; o usuario vem do TOKEN) -> 200 MyRentalRead[]
  // MyRentalRead: { booking_id, item_id, item_name, item_image_url,
  //                 data_retirada, data_devolucao, status, total_amount }
  async listarMinhasReservas() {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de bookings + "me"
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // GET /bookings/{booking_id}  (admin e locador) -> 200 BookingRead
  async buscarReserva(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de bookings + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },

  // PATCH /bookings/{booking_id}  (admin e locador; so enquanto "pending") -> 200 BookingRead
  // body (BookingUpdate): { start_at, end_at, notes }  (todos opcionais)
  async atualizarReserva(id, payload) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de bookings + o id
      {
        method: "", // TODO [ALUNO]: verbo HTTP de atualizacao PARCIAL
        body: "", // TODO [ALUNO]: payload convertido para texto JSON
      },
    );
  },

  // Ciclo de vida (admin e locador, sem body):
  //   pending --confirm--> confirmed --complete--> completed
  //   pending/confirmed --cancel--> cancelled   (booking nunca e apagada)

  // POST /bookings/{booking_id}/confirm  -> 200 BookingRead
  async confirmarReserva(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de bookings + o id + "/confirm"
      {
        method: "", // TODO [ALUNO]: verbo HTTP de uma acao no servidor
      },
    );
  },

  // POST /bookings/{booking_id}/cancel  -> 200 BookingRead
  async cancelarReserva(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de bookings + o id + "/cancel"
      {
        method: "", // TODO [ALUNO]: verbo HTTP de uma acao no servidor
      },
    );
  },

  // POST /bookings/{booking_id}/complete  -> 200 BookingRead
  async concluirReserva(id) {
    return this.request(
      "", // TODO [ALUNO]: URL da colecao de bookings + o id + "/complete"
      {
        method: "", // TODO [ALUNO]: verbo HTTP de uma acao no servidor
      },
    );
  },

  // ---------- LOGS (so admin; cada requisicao que chega na API) ----------

  // GET /logs/?skip=&limit=&username=&method=&path=&status_code=&start=&end=
  // limit: 1 a 100 (padrao 50) | path: busca parcial (/users encontra /users/1)
  // start/end: data com fuso, ex.: 2026-11-12T10:00:00-03:00
  // -> 200 LogPage { total, skip, limit, items: LogRead[] }
  // LogRead: { id, timestamp, method, path, route, query_params, body, client_ip,
  //            user: { username, role, token_valido }, status_code, duration_ms, error }
  async listarLogs({ skip, limit, username, method, path, status_code, start, end } = {}) {
    return this.request(
      "", // TODO [ALUNO]: URL dos logs + buildQuery({ skip, limit, username, method, path, status_code, start, end })
      {
        method: "", // TODO [ALUNO]: verbo HTTP de leitura
      },
    );
  },
};
