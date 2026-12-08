# Biblioteca Integrada - Exemplo Isolado

Este exemplo e separado do template raiz. Ele demonstra uma biblioteca com
front-end e mock/back-end local usando o contrato `/api/v1`.

## Rodar localmente

```bash
npm start
```

Depois acesse:

```text
http://localhost:3000
```

## Rotas da API mock

- `POST /api/v1/auth/login`
- `GET /api/v1/me`
- `GET /api/v1/me/dashboard`
- `GET /api/v1/categories?tree=true&include_item_count=true`
- `GET /api/v1/items`
- `GET /api/v1/items/:id`
- `POST /api/v1/items`
- `GET /api/v1/items/:id/availability`
- `POST /api/v1/items/:id/pricing/calculate`
- `GET /api/v1/bookings`
- `POST /api/v1/bookings`

Listagens usam envelope:

```json
{
  "data": [],
  "meta": { "page": 1, "per_page": 20, "total": 0, "pages": 0 }
}
```
