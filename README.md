# SplitMate frontend

A usable React frontend for the existing SplitMate Spring Boot REST API.

## Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS v4
- React Router 7
- Axios
- Lucide React
- Vitest

## Run locally

Requirements: Node.js 20+ and npm. Start the Spring Boot backend and PostgreSQL first.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

Useful checks:

```bash
npm test
npm run typecheck
npm run build
```

The frontend uses `/api` as its API base. Vite forwards `/api/*` to `http://localhost:8080`, so the browser uses one origin and the backend does not need CORS configuration for local development.

To use a different backend host, set `VITE_DEV_PROXY_TARGET` in a local `.env` file:

```env
VITE_DEV_PROXY_TARGET=http://localhost:8080
```

Do not set `VITE_API_BASE_URL` to the backend host while using the Vite proxy. Leave it unset so the browser sends requests to `/api` on port 5173.

## Split enum compatibility

The current frontend supports `EQUAL`, `EXACT`, and `PERCENTAGE` split types. An older archived backend snapshot used `EQUAL` and `CUSTOM` only. The frontend can adapt to that old enum by calculating the member amounts in the browser and sending them as `CUSTOM`:

```env
VITE_SPLIT_TYPE_MODE=legacy
```

Leave this unset for the current backend using `EQUAL`, `EXACT`, and `PERCENTAGE`.

## Routes

| Route | Purpose |
|---|---|
| `/login` | Sign in |
| `/register` | Create an account |
| `/app` | Dashboard and group list |
| `/app/account` | Read-only account and session details |
| `/app/groups/new` | Create a group |
| `/app/groups/:groupId` | Group overview, balances and recent expenses |
| `/app/groups/:groupId/members` | View members, add existing users by email, remove settled members |
| `/app/groups/:groupId/settings` | Edit group name/description and delete group |
| `/app/groups/:groupId/expenses` | List and client-side search of loaded expenses |
| `/app/groups/:groupId/expenses/new` | Create expense |
| `/app/groups/:groupId/expenses/:expenseId` | Expense detail and split breakdown |
| `/app/groups/:groupId/expenses/:expenseId/edit` | Edit expense |
| `/app/groups/:groupId/settle` | Balances, suggestions, record payments and payment history |

## Implemented API integration

- Auth: `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/users/me`
- Groups: create/list/get/update/delete
- Members: list/add by exact email/remove
- Expenses: list/get/create/update/delete
- Balances: `GET /balances`
- Settlements: suggestions, create and history

All protected API calls use the stored JWT as a Bearer token. The existing session-expiry and 401 verification behavior is retained.

## Product constraints reflected in the UI

- Adding a member requires the exact email of an already registered SplitMate user. There is no user-search or invitation endpoint.
- Expense search is client-side over the list already returned by the backend. The backend has no search or pagination endpoint.
- Settlement history is append-only. There are no settlement edit/delete endpoints.
- Group balances are shown per group; the app does not invent cross-group totals.
- Profile editing, password reset, notifications, receipt uploads and category management are not shown because the current backend does not expose those features.
- The UI blocks removal of a member and deletion of a group while the balance endpoint reports a non-zero member net balance. This is a frontend safeguard only; enforce the same rule in Spring Boot before treating it as a server-side security/business guarantee.

## Build status notes

The project scaffold and UI code are included in this source archive. Install dependencies using `npm install` on a machine that can reach the npm registry before running the test/build commands. The working environment used to prepare this archive could not resolve `registry.npmjs.org`, so a full Vite build and browser run could not be performed here.
