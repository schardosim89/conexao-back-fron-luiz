# Template Front-end - Sistema de Locação

Template didático de front-end **genérico (whitelabel)** para consumir a API de locação
da aula. Os alunos usam HTML, CSS, JavaScript e Bootstrap e completam os `fetch` que
fazem a comunicação entre o front e o back-end.

## Recursos da API

A tela usa os mesmos nomes da API, sem nenhum domínio específico:

| Na tela | Na API |
| --- | --- |
| Tenant (cliente do sistema whitelabel) | `/tenants/` |
| Categoria | `/categories/` |
| Item | `/items/` |
| Usuário (admin, locador, cliente) | `/users/` |
| Reserva (locação) | `/bookings/` |
| Logs das requisições | `/logs/` |

**Base URL:** `http://127.0.0.1:8000`, **sem** prefixo `/api/v1`. Rotas de coleção
terminam com barra (`/items/`). Sem a barra, o FastAPI responde 307. A documentação
interativa fica em `http://127.0.0.1:8000/docs`.

## O exercício: completar os fetch

Em `js/api.js`:

- `request()` já está pronta. Ela monta os headers, envia o token `Bearer` e transforma
  erros `{ detail }` em exceção.
- `login()` e `buscarUsuarioLogado()` já estão implementados e servem de exemplo.
- Nos demais métodos, a **URL**, o **method** e o **body** estão em branco (`""`), com
  uma dica `TODO [ALUNO]`. O comentário acima de cada método mostra o contrato: verbo,
  rota, parâmetros e schema.

```js
// POST /items/  body (ItemCreate): { tenant_id*, name*, slug*, ... }  -> 200 Item
async criarItem(payload) {
  return this.request(
    "", // TODO [ALUNO]: URL da colecao de itens (veja API_CONTRACT)
    {
      method: "", // TODO [ALUNO]: verbo HTTP que cria um recurso
      body: "", // TODO [ALUNO]: payload convertido para texto JSON
    },
  );
},
```

Enquanto um campo estiver em branco, a tela continua funcionando com **dados de
demonstração** e o console do navegador mostra um aviso `TODO [ALUNO]`. O stack do aviso
aponta o método que falta. Quando o fetch está certo, o aviso some e os dados reais
aparecem.

Ordem sugerida:

1. `verificarApi`: o badge da navbar passa a mostrar "API online".
2. `listarItens` e `listarCategorias`.
3. `criarItem`, `atualizarItem` (PUT) e `removerItem`.
4. `listarReservas`, `verificarDisponibilidade`, `criarReserva`, `atualizarReserva`
   (PATCH) e as ações `confirmar`, `cancelar` e `concluir`.
5. `listarTenants`, `listarUsuarios` e os demais cadastros do admin.
6. `listarLogs`: a aba **Logs** mostra cada requisição que o front enviou.

## Contrato da API

```http
GET    /health-check/                         (público)
POST   /auth/login                            (form-urlencoded: username, password)
GET    /auth/me
GET    /tenants/?id=&skip=&limit=   POST /tenants/   PUT /tenants/{id}   DELETE /tenants/{tenant_id}
GET    /categories/?skip=&limit=    POST /categories/                    DELETE /categories/{id}
GET    /items/?skip=&limit=         POST /items/     PUT /items/{id}     DELETE /items/{id}
GET    /users/?skip=&limit=         POST /users/     PUT /users/{id}     DELETE /users/{id}   GET /users/{id}
GET    /bookings/?tenant_id=&item_id=&user_id=&booking_status=   (tenant_id obrigatório)
GET    /bookings/availability?item_id=&start_at=&end_at=
POST   /bookings/                   GET | PATCH /bookings/{id}
POST   /bookings/{id}/confirm | /cancel | /complete
GET    /logs/?skip=&limit=&username=&method=&path=&status_code=&start=&end=
```

Atenção aos detalhes:

- A API usa **PUT** (e não PATCH) para atualizar tenants, itens e usuários. Só a reserva
  usa **PATCH**.
- Não existe `GET /items/{id}` nem `GET /tenants/{id}`. Para buscar um tenant, use
  `GET /tenants/?id=`.
- `items`, `categories` e `users` não aceitam filtro `tenant_id`, então o front filtra pelo
  tenant ativo.
- Preços e `total_amount` chegam como texto (`"50.00"`). Use `Number()` antes de fazer
  contas.
- Na reserva, o front **não** envia `status` nem `total_amount`, porque quem calcula é o
  servidor. As datas vão com fuso (`toIsoWithOffset`).

## Perfis

| Perfil | O que vê |
| --- | --- |
| `admin` | Tudo, inclusive o **Painel administrativo**: tenants, categorias, itens, usuários e logs |
| `locador` | Itens, categorias e reservas do próprio tenant |
| `cliente` | Itens e as próprias reservas |

O painel administrativo e o link **Admin** da navbar só aparecem quando o `GET /auth/me`
devolve `role: "admin"`. No modo demonstração o usuário é admin, para que a tela inteira
fique visível.

## Como abrir o template

Abra `index.html` direto no navegador, com a API rodando em `http://127.0.0.1:8000`.
O CORS da API já aceita qualquer origem.

## Estrutura

- `index.html`: interface Bootstrap (login, dashboard, itens, reservas, admin e contrato).
- `css/styles.css`: pequenos ajustes visuais.
- `js/api.js`: o contrato HTTP e os fetch que os alunos completam.
- `js/app.js`: estado, renderização, dados de demonstração e eventos.

## Bootstrap

O template usa Bootstrap via CDN (linha 5.3):

- CSS: `https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css`
- JS: `https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js`

## Exemplo integrado

A pasta `biblioteca-integrada-exemplo` contém um exemplo isolado, com front-end e
mock/back-end local em Node.js. Ele usa o contrato próprio dele, com prefixo `/api/v1`.

Para rodar:

```bash
cd biblioteca-integrada-exemplo
npm start
```

Depois acesse `http://localhost:3000`.
