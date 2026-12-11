# KrishiConnect

Local Farmer Market Information System built with React 19, Vite, Tailwind CSS 4, React Router 7, Recharts, Node/Express 4, `better-sqlite3`, and JWT authentication.

## Setup

1. Install dependencies for both the server and client:

   ```bash
   npm install --prefix server
   npm install --prefix client
   ```

2. Create `server/.env` from the template:

   ```bash
   cp server/.env.example server/.env
   ```

3. Generate a strong `JWT_SECRET` (minimum 32 characters, must not contain `replace-with`) and put it in `server/.env`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

   > **Security note:** If `JWT_SECRET` was ever committed, shared, or exposed, rotate it immediately in `server/.env` and restart the server. Rotating `JWT_SECRET` invalidates existing login tokens, requiring farmers to sign in again.

## Development

1. Optionally seed demo farmers, crops, and 30-day price history into the SQLite database:

   ```bash
   npm run seed --prefix server
   ```

2. Start the backend API server (watches for changes):

   ```bash
   npm run dev --prefix server
   ```

3. Start the Vite frontend dev server (proxies `/api` to `http://localhost:5000`):

   ```bash
   npm run dev --prefix client
   ```

   To display the demo account hint on the login screen during local development, set `VITE_SHOW_DEMO_CREDS=true` when running Vite (or in `client/.env.local`).

## Production Build & Run

In production, Express serves both the `/api` endpoints and the built React client (`client/dist`) from a single port.

1. Build the client bundle:

   ```bash
   npm run build --prefix client
   ```

2. Ensure `server/.env` (or your process environment) sets `NODE_ENV=production`, a unique strong `JWT_SECRET`, `SEED_DEMO_DATA=false`, and your production `CORS_ORIGIN` / `TRUST_PROXY` values.

3. Start the server:

   ```bash
   NODE_ENV=production npm start --prefix server
   ```

## Environment Variables

| Variable | Scope | Default | Description |
| --- | --- | --- | --- |
| `PORT` | Server | `5000` | HTTP port the Express server listens on. |
| `JWT_SECRET` | Server | *(required)* | Signing key for JWTs. Must be at least 32 characters and not contain `replace-with` (checked at startup unless `NODE_ENV=test`). |
| `DB_PATH` | Server | `server/data/market.db` | Path to the SQLite database file. |
| `CORS_ORIGIN` | Server | `http://localhost:5173` | Comma-separated list of allowed CORS origins. |
| `SEED_DEMO_DATA` | Server | `false` | When `true`, seeds demo farmers, crops, and price history at server startup if the database is empty. |
| `DEMO_PASSWORD` | Server | `farmer123` (non-prod only) | Password used for seeded demo farmer accounts. Required when seeding in production. |
| `NODE_ENV` | Server | `development` | Set to `production` to serve `client/dist` and enforce production defaults; `test` skips startup `JWT_SECRET` validation. |
| `TRUST_PROXY` | Server | `false` | Passed to Express `app.set('trust proxy', ...)` (e.g. `1`, `loopback`, `true`, or `false`). |
| `VITE_SHOW_DEMO_CREDS` | Client | `false` | Set to `true` at Vite build/dev time to display demo credentials on the login page. |

## Backing Up `market.db`

SQLite runs in WAL (`Write-Ahead Logging`) mode, which creates `market.db-wal` and `market.db-shm` alongside `market.db`. Never copy only `market.db` while the server is running without checkpointing or using SQLite's online backup API.

> **Database schema note (v2):** Price tracking and predictions now read from `price_reports` (one row per farmer/crop/market/unit/day, migrated automatically via `PRAGMA user_version = 2`). The legacy `price_history` table is **deprecated** and left untouched for backwards compatibility, but is no longer read or written by the application.

Recommended online backup (safe while the server is running):

```bash
sqlite3 server/data/market.db ".backup 'server/data/market-backup.db'"
```

Or using Node/SQLite `VACUUM INTO`:

```bash
sqlite3 server/data/market.db "VACUUM INTO 'server/data/market-backup.db';"
```

If `sqlite3` CLI is unavailable, stop the server cleanly first and copy `market.db`, `market.db-wal`, and `market.db-shm` together.

## Admin Password Reset

Farmers can change their password from the **Profile Settings** tab in the dashboard, or an administrator with shell access can reset a farmer's password directly (no SMS required):

```bash
cd server
node scripts/reset-password.js <10-digit-phone> <newPassword>
```

Example:

```bash
cd server
node scripts/reset-password.js 9845012345 NewStrongPass123
```

The new password must be at least 8 characters long.

## Tests

Run the server test suite (`node:test`):

```bash
npm test --prefix server
```

Verify the client production build:

```bash
npm run build --prefix client
```
