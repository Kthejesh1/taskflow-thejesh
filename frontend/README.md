# TaskFlow (frontend)

Take-home UI for **TaskFlow**: login/register, projects, tasks with filters, modals, and optimistic task status updates.

## Stack

- **Create React App** (TypeScript)
- **styled-components** (only styling layer — no MUI/Tailwind)
- **React Router v6**
- **In-memory mock API** under [`src/mock/`](src/mock/) (`mockApi.ts`, `seed.ts`, `store.ts`) — replace calls with real `fetch` to your backend when ready

## Component library

Reusable primitives live in [`src/libs/`](src/libs/):

- `libs/ui` — Button, Input, TextArea, Select, Card, Modal, Spinner, Alert, Navbar
- `libs/layout` — Container, Stack, Row, PageTitle
- `libs/theme.ts` + `libs/globalStyle.ts` — design tokens and global reset

## Run locally

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). You will be redirected to `/login` until authenticated.

## Test credentials (mock seed)

```
Email:    test@example.com
Password: password123
```

## Integrating a real API

1. Keep response shapes aligned with [`src/mock/types.ts`](src/mock/types.ts) (same as the assignment / Appendix A).
2. Implement HTTP calls (e.g. in `src/api/client.ts`) and swap page logic from `mock/*` imports to that client.
3. Remove or bypass `syncAuthSession` / `revokeSession` if your backend uses opaque JWT validation only.

## Scripts

- `npm start` — dev server  
- `npm run build` — production build  
- `npm test` — tests (CI: `CI=true npm test -- --watchAll=false`)
