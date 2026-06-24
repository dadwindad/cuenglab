# CLAUDE.md — Lab Material Management System

## Project Overview

ระบบจัดการวัสดุอุปกรณ์ห้องปฏิบัติการ (cuenglab) แบ่งเป็น Frontend + Backend สองโปรเจกต์ Next.js แยกกัน รันคนละพอร์ต

- **Base path:** Frontend `/cuenglab`, Backend `/cuenglab/api`
- **DB:** SQLite (`better-sqlite3`) ที่ `backend/data/inventory.db` — ไม่ต้องใช้ MySQL/Postgres
- **Auth:** JWT stored in `token` cookie, หมดอายุ 1 วัน
- **Default admin:** username `ADMIN` / password `admin123`

## Directory Structure

```
cuenglab/
├── frontend/          # Next.js 15, port 3000 (dev) / basePath /cuenglab
├── backend/           # Next.js 15 API Routes, port 3001 (dev) / basePath /cuenglab/api
│   └── data/          # SQLite DB (dev + Docker mount)
└── docker-compose.yml
```

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend UI | Next.js 15, React 19, Tailwind CSS v4, shadcn/ui |
| Backend API | Next.js 15 Route Handlers |
| Database | SQLite via `better-sqlite3` |
| Auth | JWT (`jsonwebtoken`) + bcryptjs |
| i18n | Custom context (`lib/i18n/`) — Thai & English |
| Containerization | Docker + Docker Compose |

## Running Locally

```bash
# Backend (terminal 1)
cd backend && npm install && npm run dev   # http://localhost:3001

# Frontend (terminal 2)
cd frontend && npm install && npm run dev  # http://localhost:3000
```

Frontend proxies `/api/*` → `http://localhost:3001/cuenglab/api/*` via `next.config.ts` rewrites.

## API Endpoints (Backend)

All routes require JWT cookie (`token`). Admin-only routes marked with `[ADMIN]`.

| Method | Path | Description |
|---|---|---|
| POST | `/auth/login` | Login, sets `token` cookie |
| POST | `/auth/logout` | Clears `token` cookie |
| GET/POST | `/materials` | List / create materials `[ADMIN]` |
| GET/PATCH/DELETE | `/materials/[id]` | Get / update / delete material `[ADMIN]` |
| GET | `/materials/stock-status` | Low-stock summary |
| POST | `/materials/receive` | Receive stock (ADMIN) |
| POST | `/materials/withdraw` | Withdraw stock |
| GET/POST | `/projects` | List / create projects `[ADMIN]` |
| GET/PATCH/DELETE | `/projects/[id]` | Project CRUD `[ADMIN]` |
| GET/DELETE | `/transactions/[id]` | Transaction detail / void |
| GET/POST | `/users` | List / create users `[ADMIN]` |
| GET/PATCH/DELETE | `/users/[id]` | User CRUD `[ADMIN]` |
| GET | `/logs` | Activity logs |

## Database Schema

Tables: `users`, `projects`, `materials`, `transactions`, `activity_logs`

See `backend/lib/db.ts` for full schema and seed logic.

## Key Conventions

- Role values: `'ADMIN'` or `'USER'`; `role_digit`: `'0'` = admin, others = user
- All API responses: `{ error: string }` on failure, data object/array on success
- Activity logging on every mutating action via `activity_logs` table
- JWT secret defaults to hardcoded fallback — **set `JWT_SECRET` env var in production**
- Frontend calls backend via relative `/api/*` paths (proxied by Next.js rewrite)

## Environment Variables

```bash
# backend/.env
GEMINI_API_KEY=...   # optional, for AI features
JWT_SECRET=...       # override default secret in production

# frontend/.env
API_URL=http://backend:3001/cuenglab/api   # Docker internal URL
```
