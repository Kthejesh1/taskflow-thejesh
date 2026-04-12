# TaskFlow

## 1. Overview

TaskFlow is a small web app for managing **projects** and **tasks**. You can register, log in, create projects, add tasks (status, priority, assignee, due date), filter and paginate lists, and drag tasks to change status or reorder within the same status.

**Tech stack**

- **Backend:** Node.js, Express, PostgreSQL, JWT auth, bcrypt for passwords.
- **Frontend:** React (Create React App), TypeScript, styled-components, React Router. The UI talks to the API (default `http://localhost:4001`; set `REACT_APP_API_URL` to override).
- **Dev / deploy:** Docker Compose runs Postgres, the API, and a static build of the frontend (nginx).

## 2. Architecture Decisions

**Backend:** Express is wired with **middleware** (auth JWT, JSON, errors), **controllers** for each area, **mappers** / DB access for shaping rows into API payloads, **routing** split by resource, and **logging** (structured HTTP logs).

**Frontend:** **State** lives in React context and local page state; the UI uses **loading** states and skeletons, **pagination** on lists, **theming** (light/dark), and shared **design pieces** such as panels, modals/popups, cards, and form controls.

### Folder structure

High-level layout (omits `node_modules`, build output, and config noise):

```
taskflow-thejesh/
├── backend/
├── frontend/
├── docker-compose.yml
└── .env.example
```

**Backend** — HTTP API, SQL migrations, Docker image

```
backend/
├── migrations/                 # *.up.sql / *.down.sql (schema + seed)
├── src/
│   ├── controllers/            # request handlers (auth, projects, tasks, users)
│   ├── routes/                 # Express routers → controllers
│   ├── middleware/             # JWT auth, error handler
│   ├── db/                     # pool, migrations runner, project access helpers
│   ├── mappers/                # DB rows → API JSON (e.g. tasks)
│   ├── validation/             # input rules (+ tests where useful)
│   ├── util/                   # pagination, dates, API envelope helpers
│   ├── logging/                # pino-http serializers
│   ├── app.ts                  # express app factory (middleware + route mount order)
│   ├── index.ts                # server entry, graceful shutdown
│   └── migrate.ts              # CLI: migrate up / down
├── Dockerfile
└── docker-entrypoint.sh        # migrate then node
```

**Frontend** — React SPA (source under `src/`)

```
frontend/
├── public/
├── src/
│   ├── api/                    # urls.ts + apiService (fetch, auth, envelopes)
│   ├── pages/                  # route screens (login, register, projects, project detail)
│   ├── components/             # modals, table skeletons, protected shell
│   ├── context/                # AuthContext, ThemeModeContext
│   ├── lib/                    # validation, URL/query parsers, small helpers
│   ├── libs/
│   │   ├── layout/             # page chrome (container, stack, titles)
│   │   └── ui/                 # buttons, inputs, cards, pagination, theme
│   ├── mock/                   # optional in-memory API + shared types
│   ├── App.tsx                 # routes + providers
│   └── index.tsx
└── Dockerfile                  # production build → nginx
```

## 3. Running Locally

Assume **Docker** is installed and nothing else is required.

```bash
git clone https://github.com/Kthejesh1/taskflow-thejesh.git
cd taskflow-thejesh
cp .env.example .env
# Edit .env and set JWT_SECRET to a long random string (required for real use).
docker compose up --build
```

- **App in the browser:** http://localhost:3000  
- **API:** http://localhost:4001  

## 4. Running Migrations

**With Docker:** Migrations run **automatically** when the API container starts (`docker-entrypoint.sh` runs migrate, then the server).

**Without Docker** (from the `backend/` folder, with `DATABASE_URL` set in `.env`):

```bash
cd backend
npm install
npm run migrate:up
```

To undo the **last** migration only:

```bash
npm run migrate:down
```

## 5. Test Credentials

Use these after the DB is migrated and seeded (seed runs as part of migration `002_seed`):

```
Email:    test@example.com
Password: password123
```

The seed also adds one sample project and three tasks (different statuses).

## 6. API Reference

**Base URL:** `http://localhost:4001`  
**Headers:** `Content-Type: application/json` for bodies; `Authorization: Bearer <token>` for protected routes.

**Success shape:**

```json
{ "success": true, "message": "…", "data": { } }
```

**Validation error (400):**

```json
{ "error": "validation failed", "fields": { "email": "Email is required" } }
```

**Other errors (401 / 403 / 404 / many 400s):**

```json
{ "error": "unauthorized" }
```

**Example — login**

`POST /auth/login`

```json
{ "email": "test@example.com", "password": "password123" }
```

Response `data`: `{ "token": "<jwt>", "user": { "id", "name", "email" } }`.

| Method | Path | Notes |
|--------|------|--------|
| POST | `/auth/register` | Body: `name`, `email`, `password` → 201 + token + user |
| POST | `/auth/login` | Body: `email`, `password` → 200 + token + user |
| GET | `/users` | List users (for assignee pickers) |
| GET | `/projects` | Query: `page`, `limit` (paginated list + `owner_name`) |
| POST | `/projects` | Body: `name`, optional `description` |
| GET | `/projects/:id` | Project + **all** tasks in that project |
| PATCH | `/projects/:id` | Owner only: `name`, `description` |
| DELETE | `/projects/:id` | Owner only → **204** |
| GET | `/projects/:id/tasks` | Query: `status`, `assignee`, `page`, `limit` → tasks + `total` + `status_counts` |
| POST | `/projects/:id/tasks` | Create task (`title` required; optional `description`, `status`, `priority`, `assignee_id`, `due_date`) |
| PATCH | `/tasks/:id` | Partial update (`title`, `description`, `status`, `priority`, `assignee_id`, `due_date`, **`sort_rank`**) |
| DELETE | `/tasks/:id` | **204** if you are project owner or task creator |

There is a faskflow.postman_collection.json for postman collection
## 7. What You'd Do With More Time

- **Production:** stricter secrets handling, rate limiting, Helmet, shorter-lived JWTs + refresh tokens, and tighter CORS.
- **Testing:** more integration coverage in CI with a Postgres service container.
- **Reorder UX:** if lists get large, a dedicated “reorder” batch API or normalizing `sort_rank` in the background so fractions never run out of room.
- **Mobile drag-and-drop:** pointer/touch-friendly reorder (or keep status/select as the main path).
- **Docs:** a small OpenAPI spec or Bruno collection for reviewers who prefer clicking to reading tables.

---

**Optional — run backend tests locally**

```bash
cd backend
export DATABASE_URL=postgres://taskflow:taskflow_dev_pass@127.0.0.1:5432/taskflow
export JWT_SECRET=integration-test-jwt-secret-minimum-length-32-chars
npm install && npm run migrate:up && npm test
```

If `DATABASE_URL` is not set, only fast unit tests run; integration tests are skipped.
