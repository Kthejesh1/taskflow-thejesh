# TaskFlow

## 1. Overview

TaskFlow is a small task-management product: users register, log in with JWT, create **projects**, add **tasks** (status, priority, assignee, due date), and see work grouped and filtered in the UI.

**Tech stack**

- **Backend:** Node.js 20, Express, PostgreSQL 16, `pg`, bcrypt (cost ≥ 12), JWT (24h), request validation aligned with the frontend rules and mapped to the assignment’s `{ error, fields }` shape, **pino** + **pino-http** for structured logs.
- **Frontend:** React (Create React App) + TypeScript, styled-components, React Router. The UI currently talks to an **in-memory mock API** in `frontend/src/mock/`; swapping to the real API is a small follow-up (same routes and JSON shapes as this backend).
- **Infra:** Root `docker-compose.yml` starts Postgres, the API (migrations run on container start), and a static **nginx** build of the React app.

The take-home brief preferred **Go** for the API; this submission uses **Node/Express** instead, as allowed, with that choice documented here.

## 2. Architecture decisions

- **Monorepo** with `backend/` and `frontend/` so one clone and one `docker compose up` match the rubric.
- **SQL migrations** are plain `.up.sql` / `.down.sql` files applied by a tiny runner (`src/db/runMigrations.ts`) on API startup (Docker entrypoint runs `migrate` then `node`). No ORM auto-migrate.
- **JWT in `Authorization: Bearer`** with claims `user_id`, `email`, and `sub` (same as `user_id`). Stateless auth; no refresh tokens (out of scope).
- **Project visibility** matches the mock: list projects you **own** or where you are **assignee** on at least one task. **GET /projects/:id** returns **403** if the project exists but you have no access (same as the frontend mock).
- **`tasks.created_by`** is stored and returned in JSON so **DELETE /tasks/:id** can allow **project owner or creator**, per rubric (extra field allowed on the spec).
- **Graceful shutdown:** **SIGTERM** / **SIGINT** close the HTTP server and the `pg` pool before exit (see `src/index.ts`).
- **Docker API image:** multi-stage build (compile TypeScript → slim runtime with production `npm ci`).

**Intentionally omitted:** refresh tokens, pagination, `/projects/:id/stats`, WebSockets, and wiring the React app to the live API (documented under “More time”).

## 3. Running locally

Prerequisites: **Docker** and **Docker Compose** only.

```bash
git clone <your-repo-url> taskflow-thejesh
cd taskflow-thejesh
cp .env.example .env
# Edit .env — set JWT_SECRET to a long random value
docker compose up --build
```

- **Frontend (static build):** http://localhost:3000  
- **API:** http://localhost:4001  

The UI still uses the **mock** client until you point it at the API (see section 7).

**Local API without Docker (optional)**

The backend loads **`.env`** from `backend/` first, then the **repo root** `.env`, so you can keep one file at the root or copy [`backend/.env.example`](backend/.env.example) to `backend/.env`.

```bash
cd backend
cp .env.example .env   # or cp ../.env.example ../.env at repo root
# Edit .env: set DATABASE_URL (Postgres must be running) and JWT_SECRET
npm install
npm run migrate:up
npm run dev          # hot reload
# or: npm run build && npm start
```

## 4. Running migrations

- **In Docker:** migrations run automatically before the server starts (`backend/docker-entrypoint.sh`).
- **Manually (from `backend/` with `DATABASE_URL` set):**

```bash
npm run migrate:up    # apply pending .up.sql files
npm run migrate:down  # revert the last applied migration pair
```

## 5. Test credentials

After migrations + seed (`002_seed`):

| Field    | Value           |
| -------- | --------------- |
| Email    | `test@example.com` |
| Password | `password123`   |

Seed also creates one project and three tasks (`todo`, `in_progress`, `done`).

## 6. API reference

Base URL: `http://localhost:4001` (when using Compose).  
`Content-Type: application/json` on all JSON bodies.

**Response envelope:** success responses use  
`{ "success": true, "message": "<string>", "data": <payload> }`.  
Most errors use  
`{ "success": false, "message": "<string>", "data": null }`.  
**Validation errors (HTTP 400)** use a flat body (no `success` field):  
`{ "error": "validation failed", "fields": { "email": "Email is required" } }`.

### Auth

**POST /auth/register** — 201

```json
{ "name": "Jane Doe", "email": "jane@example.com", "password": "secret123" }
```

Response (no JWT — sign in with **POST /auth/login** afterward):

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": { "id": "uuid", "name": "Jane Doe", "email": "jane@example.com" }
  }
}
```

**POST /auth/login** — 200, `data`: `{ "token": "<jwt>", "user": { "id", "name", "email" } }`, `"Login successful"`. Invalid credentials → **401** with `success: false` and `message: "unauthorized"`.

### Users (Bearer required)

| Method | Path | Notes |
|--------|------|--------|
| GET | `/users` | All users (`id`, `name`, `email`, `created_at`) — for assignee pickers, etc. |

### Projects (Bearer required)

| Method | Path | Notes |
|--------|------|--------|
| GET | `/projects` | Query: `?page=1&limit=10` (defaults **1** / **10**, max `limit` **50**). `data`: `projects[]`, `total`, `page`, `limit`; each project includes `owner_name` |
| POST | `/projects` | Body: `{ "name", "description?" }` — 201 |
| GET | `/projects/:id` | Project metadata only (list tasks via `GET /projects/:id/tasks`) |
| PATCH | `/projects/:id` | Owner only; `{ "name?", "description?" }` |
| DELETE | `/projects/:id` | Owner only — **200** with `data: null` |

### Tasks (Bearer required)

| Method | Path | Notes |
|--------|------|--------|
| GET | `/projects/:id/tasks` | Query: `status`, `assignee`, `page` (default **1**), `limit` (default **10**, max **50**). `data`: `tasks[]`, `total`, `page`, `limit`, `status_counts` (`todo` / `in_progress` / `done`, respecting `assignee` only) |
| POST | `/projects/:id/tasks` | Body: `title`, optional `description`, `status`, `priority`, `assignee_id`, `due_date` — **201** |
| PATCH | `/tasks/:id` | Partial update — **200** |
| DELETE | `/tasks/:id` | **200** with `data: null`; allowed if project **owner** or task **creator** |

### Errors

- **400** validation: `{ "error": "validation failed", "fields": { "<field>": "<message>" } }` (no `success` envelope)  
- **401** / **403** / **404**: `success: false`, `message` (`"unauthorized"`, `"forbidden"`, `"not found"`), `data: null`  
- **400** / **409** (database constraints): short messages such as `Invalid id format`, `Invalid date or time value`, `Invalid reference: related record does not exist`, `This record already exists` when Postgres reports a known error class  
- **500** (unexpected): `success: false` with a generic message (details stay in server logs only)

## 7. What you’d do with more time

- **Frontend ↔ API:** set `REACT_APP_API_URL` (see `frontend/.env.example`); the app uses `frontend/src/api/apiService.ts` + `urls.ts` against the real backend (`mock/` is unused by the UI now).
- **Refresh tokens**, rate limiting, and stricter CORS for production.
- **GET /projects/:id/stats** from the bonus brief.
- **More integration tests** (CI job with Postgres service container); **Bruno/Postman** collection checked into `docs/`.
- **Helmet**, request ID propagation, and migration tool (e.g. node-pg-migrate) with richer metadata instead of the minimal runner.

---

### Tests

```bash
cd backend
npm install
# Integration tests (need Postgres + DATABASE_URL):
export DATABASE_URL=postgres://taskflow:taskflow@127.0.0.1:5432/taskflow
export JWT_SECRET=integration-test-jwt-secret-minimum-length-32-chars
npm run migrate:up
npm test
```

Without `DATABASE_URL`, only fast **unit** validation tests run; integration tests are skipped.
