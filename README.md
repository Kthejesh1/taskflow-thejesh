# TaskFlow (frontend-first)

Minimal task management UI with a mock REST API. This repo uses **Create React App** (TypeScript) for the frontend, **Material UI** for complex components, **styled-components** for layout (via `@mui/styled-engine-sc` and CRACO), and a small **Express** mock server matching Appendix A of the take-home spec.

## Overview

- **Frontend** ([`frontend/`](frontend/)): React 19, TypeScript, React Router v6, MUI, styled-components, `fetch` API client.
- **Mock API** ([`mock-api/`](mock-api/)): Express on port 4000, in-memory data, JWT-shaped opaque tokens.
- **Bundler**: Create React App with [`@craco/craco`](https://craco.js.org/) so webpack resolves `@mui/styled-engine` to `@mui/styled-engine-sc`.

## Architecture decisions

- **CRA over Vite**: Chosen to match your requirement for Create React App; CRACO adds the single webpack alias MUI needs for the styled-components engine (no eject).
- **React Router v6**: Pinned to v6 for compatibility with CRA’s Jest resolver (v7 is ESM-first and breaks the default test setup without extra config).
- **Mock API in Node**: Fast to iterate before the Go backend exists; passwords are plaintext in memory (mock only — not for production).

## Running locally

Prerequisites: Node.js 18+ and npm.

```bash
git clone https://github.com/your-name/taskflow-thejesh.git
cd taskflow-thejesh
cd mock-api && npm install && npm start
```

In a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). The dev server proxies nothing; the app calls `REACT_APP_API_BASE_URL` (default `http://localhost:4000`).

## Running migrations

None for this phase (in-memory mock API). When the Go service and PostgreSQL are added, migrations will live under `backend/migrations` and run per README there.

## Test credentials (mock seed)

```
Email:    test@example.com
Password: password123
```

## API reference

The mock implements the assignment’s Appendix A shapes (JSON, `400` / `401` / `403` / `404`). Base URL: `http://localhost:4000`.

| Method | Path | Notes |
|--------|------|--------|
| POST | `/auth/register` | Body: `name`, `email`, `password` → `{ token, user }` |
| POST | `/auth/login` | Body: `email`, `password` |
| GET | `/projects` | Bearer required |
| POST | `/projects` | Create (owner = current user) |
| GET | `/projects/:id` | Project + `tasks[]` |
| PATCH | `/projects/:id` | Owner only |
| DELETE | `/projects/:id` | Owner only, `204` |
| GET | `/projects/:id/tasks` | Query: `?status=&assignee=` |
| POST | `/projects/:id/tasks` | Create task |
| PATCH | `/tasks/:id` | Partial update |
| DELETE | `/tasks/:id` | Owner or creator, `204` |

## What we’d do with more time

- Replace the mock with the Go API, shared OpenAPI or contract tests, and environment-based base URL only.
- Refresh tokens, stricter validation, and real bcrypt/JWT from configuration.
- Docker Compose for Postgres + API + static frontend build.
- More integration tests and accessibility passes on key flows.
