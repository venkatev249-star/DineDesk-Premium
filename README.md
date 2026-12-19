# DineDesk — Premium Restaurant Ordering & Management Platform

A full-stack fine-dining restaurant ordering, table reservation, and operations management platform built with React, Vite, Tailwind CSS, Express, Drizzle ORM, and PostgreSQL (Google Cloud SQL compatible).

## Brand Palette & Design System
- **Deep Forest Green**: `#173D32`
- **Warm Ivory**: `#F8F6F0`
- **Soft Beige**: `#EAE4D8`
- **Muted Gold**: `#B89B62`
- **Charcoal**: `#242722`
- **Typography**: `Cormorant Garamond` (editorial serif headings) & `Plus Jakarta Sans` (body)

## Architecture
- `shared/` — Drizzle ORM PostgreSQL schema (9 tables with constraints & indexes), Zod validators, pricing/status constants
- `server/` — Express 5 REST API, scrypt password hashing, DB-backed HttpOnly cookie sessions, RBAC (`customer`, `kitchen`, `admin`), dual-mode PostgreSQL driver (`pg` for production/Google Cloud SQL, embedded `PGlite` for zero-config local dev)
- `client/` — Responsive React 19 + Vite + Tailwind CSS v4 frontend with bespoke fine-dining photography in `client/public/images/`

## Local Development

```bash
cp .env.example .env
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api/health`

When `DATABASE_URL` is blank in development, DineDesk runs a real embedded PostgreSQL engine (`@electric-sql/pglite`) persisted to `./data/pglite` and seeds demo data automatically.

## Demo Accounts (Development Only)
Change or remove these seeded accounts prior to production deployment:
- **Customer**: `claire@example.com` / `GuestPass!2026`
- **Kitchen**: `kitchen@dinedesk.com` / `KitchenPass!2026`
- **Admin**: `admin@dinedesk.com` / `AdminPass!2026`

## Production PostgreSQL & Google Cloud SQL
1. Set `DATABASE_URL` (or `CLOUD_SQL_CONNECTION_NAME`, `PG_USER`, `PG_PASSWORD`, `PG_DATABASE`).
2. Set a strong `SESSION_SECRET`, `APP_ORIGIN`, `COOKIE_SECURE=true`, and `SEED_DEMO_DATA=false` after initial setup.
3. Run `npm run db:push` or deploy via the included `Dockerfile`.

## Verification Commands
```bash
npm run typecheck
npm run test:api
npm run build
```

## Safe Demo Payment Mode
Checkout uses a clearly labelled **Demo Payment Mode** that records simulated payment references without collecting real card numbers.
