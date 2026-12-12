# StagePass — Event Ticket Booking System

StagePass is a full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)** with a **FastAPI** REST API, **SQLAlchemy** ORM, **Supabase PostgreSQL** database support, **JWT** authentication, and a **React + Tailwind CSS** single-page application.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons, Vitest + React Testing Library |
| **Backend** | Python 3.13, FastAPI, Pydantic v2, Uvicorn |
| **ORM & Database** | SQLAlchemy 2.x, `psycopg` v3, Supabase PostgreSQL (file-backed SQLite fallback for local/isolated test runs) |
| **Authentication** | JWT (`PyJWT` HS256) + `bcrypt` password hashing + role-based access control (`user`, `admin`) |
| **Testing** | Pytest, `pytest-cov`, FastAPI `TestClient`, Vitest |
| **Deployment** | Vercel (`vercel.json` + Python serverless `api/index.py` + Vite static build) |

---

## Key Features & Business Rules

### Authentication & Role-Based Access
- `POST /api/auth/register` & `POST /api/auth/login` with normalized lowercase emails and `bcrypt` password hashing.
- Protected endpoints require a valid Bearer JWT (`GET /api/auth/me`, all `/api/events*` and `/api/bookings*` endpoints).
- Standard accounts default to role `"user"`; `"admin"` registration requires `ADMIN_REGISTRATION_SECRET`.

### Events Catalog & Admin Operations
- **Upcoming Events Only (`GET /api/events`)**: Returns events whose `date_time` is in the future, sorted chronologically.
- **Multi-Criteria Search (`GET /api/events/search`)**: Filter by `name`, `venue`, `category`, keyword `q`, date range (`start_date`, `end_date`), and price range (`min_price`, `max_price`).
- **Unique Event Code Enforcement**: `event_code` is normalized to trimmed uppercase and uniqueness is enforced case-insensitively across create (`POST /api/events`) and update (`PUT /api/events/:id`).
- **Admin Seat Management (`POST /api/events/:id/add-seats`)**: Validates strict positive whole integers and increments `seats_available`.

### Ticket Booking & Cancellation Invariants
- **Atomic Seat Reservation (`POST /api/events/:id/book`)**: Uses a conditional SQL `UPDATE` (`WHERE id = :id AND seats_available >= :tickets`) so concurrent requests cannot oversell seats.
- **Strict Ticket Validation**: Rejects `0`, negative numbers, floats, booleans, non-numeric inputs, and counts exceeding `seats_available` without altering inventory.
- **No Past Events**: Events whose `date_time` has already passed cannot be booked.
- **Immutable Price Snapshot**: Stores `total_price = ticket_price * tickets` at booking time so future event price changes never affect past receipts.
- **Owner-Only Cancellation (`POST /api/bookings/:id/cancel`)**: Only the user who created the booking can cancel it (even admins cannot cancel another user's booking), only before the event starts, and never twice. Cancelling marks the booking `cancelled` and atomically returns tickets to `seats_available`.

---

## Project Structure

```text
event_registration_incubyte/
├── api/
│   └── index.py                 # Vercel Python serverless FastAPI entrypoint
├── backend/
│   ├── app/
│   │   ├── core/                # Config, DB engine, exceptions, JWT & bcrypt security, UTC helpers
│   │   ├── models/              # SQLAlchemy User, Event, Booking models
│   │   ├── repositories/        # Data-access & atomic conditional SQL updates
│   │   ├── routers/             # FastAPI /api/auth, /api/events, /api/bookings routers
│   │   ├── schemas/             # Pydantic request/response contracts & strict validators
│   │   ├── services/            # Business rules & domain validation
│   │   ├── main.py              # FastAPI app factory & lifespan seeding
│   │   └── seed.py              # Idempotent demo accounts & sample events
│   ├── tests/                   # Pytest TDD test suite (auth, events, bookings, edge cases)
│   ├── .env.example
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # Typed fetch wrapper with API error handling
│   │   ├── components/          # AuthPage, Navbar, EventCard, SearchFilterBar, Modals, AdminDashboard
│   │   ├── context/AuthContext.jsx
│   │   ├── utils/format.js
│   │   └── __tests__/App.test.jsx
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/screenshots/            # Captured screenshots of the running application
├── prompts/                     # Unedited AI conversation transcripts
├── requirements.txt             # Vercel Python runtime dependencies
├── vercel.json                  # Vercel unified SPA + API routing
└── README.md
```

---

## Local Setup & Running Instructions

### 1. Configure Supabase PostgreSQL (or Local File DB)
1. Create a PostgreSQL database on [Supabase](https://supabase.com/) and copy the **Session/Transaction Pooler** connection string from **Project Settings -> Database**.
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   DATABASE_URL=postgresql+psycopg://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require
   JWT_SECRET_KEY=your-strong-random-secret-at-least-32-characters
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=1440
   CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   ```
   > If `DATABASE_URL` is omitted during local evaluation, the backend defaults to a persistent file-backed SQLite database at `backend/data/stagepass.db` (never in-memory).

### 2. Run the Backend API (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- API Docs (Swagger UI): `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/health`
- Seeded Demo Accounts on first startup:
  - **Admin**: `admin@stagepass.dev` / `AdminPass123!`
  - **Attendee**: `attendee@stagepass.dev` / `Attendee123!`

### 3. Run the Frontend SPA (React + Tailwind)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

---

## Deploying to Vercel + Supabase

This repository includes `vercel.json`, root `requirements.txt`, and `api/index.py` for zero-config unified deployment on Vercel:
1. Push this repository to GitHub and import it into Vercel.
2. Add the following **Environment Variables** in Vercel Project Settings:
   - `DATABASE_URL` = your Supabase PostgreSQL connection string (`postgresql+psycopg://...`)
   - `JWT_SECRET_KEY` = strong production secret
   - `CORS_ORIGINS` = your Vercel deployment URL (e.g. `https://stagepass.vercel.app`)
3. Deploy — Vercel builds `frontend/dist` and serves FastAPI endpoints under `/api/*` via `api/index.py`.

---

## Application Screenshots

### 1. Authentication & Quick Demo Access
![Authentication Page](docs/screenshots/01-auth-page.png)

### 2. Upcoming Events Dashboard & Multi-Criteria Filter Bar
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Live Ticket Reservation Modal
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings & Pre-Event Cancellation
![My Bookings Page](docs/screenshots/04-my-bookings.png)

### 5. Admin Studio (Create, Edit, Delete Events & Add Seats)
![Admin Studio](docs/screenshots/05-admin-studio.png)

---

## Test Report

### Backend Suite (`pytest --cov=app --cov-report=term-missing`)
- **Result**: **32 passed, 0 failed**
- **Statement Coverage**: **96%** across `app/` (`699` statements, `26` missed)
- **Test Modules**:
  - `tests/test_auth.py` (7 tests): Registration, duplicate email rejection (case-insensitive), input validation, admin secret check, JWT login & claims, `/api/auth/me` invalid/expired token handling.
  - `tests/test_events.py` (10 tests): Auth guards, Admin RBAC enforcement, unique `event_code` creation & update checks, upcoming-only sorting, search by name/venue/category/date/price, deletion, and strict whole-integer `add-seats` validation.
  - `tests/test_bookings.py` (9 tests): Booking seat deduction, price snapshot immutability, invalid/oversized ticket rejection, past event rejection, user-scoped `GET /api/bookings/me`, owner-only cancellation, double-cancel prevention, and post-start cancellation rejection.
  - `tests/test_edge_cases.py` (6 tests): Health check, PostgreSQL URL normalization, keyword search & bad date ranges, missing booking 404, cascade delete, and idempotent database seeding.

### Frontend Suite (`vitest run` & `vite build`)
- **Result**: **5 passed, 0 failed** (`src/__tests__/App.test.jsx`)
- **Production Build**: `vite build` succeeded cleanly (`dist/index.html`, CSS bundle, JS bundle).

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used as an interactive AI pair-programmer throughout the development lifecycle within the workspace IDE.

### How I Used AI
1. **Architecture & TDD Scaffolding**: Designed the layered FastAPI structure (`models` -> `repositories` -> `services` -> `routers`) and wrote failing `pytest` specifications before implementing each backend feature (`auth`, `events`, `bookings`) to maintain a clear Red-Green-Refactor commit log.
2. **Concurrency & Edge-Case Design**: Reviewed atomic seat-decrement queries (`UPDATE ... WHERE seats_available >= tickets`) and UTC datetime normalization (`ensure_utc`) so behavior stays consistent across both file-backed SQLite tests and Supabase PostgreSQL.
3. **Frontend Component Implementation & Visual Verification**: Built the React + Tailwind UI components (`AuthPage`, `EventCard`, `SearchFilterBar`, `BookingModal`, `MyBookingsPage`, `AdminDashboard`) and used the integrated browser verifier to inspect the rendered app—catching and fixing a filter-bar column width issue where `Min $` and `Max $` inputs were visually clipped at `1280px` width.
4. **Documentation & Deployment Config**: Structured Vercel serverless routing (`vercel.json`, `api/index.py`), test suites, and this README.

### Reflection on AI Impact
Using an AI assistant accelerated boilerplate creation and enabled thorough edge-case testing (strict integer vs. boolean/float validation, timezone normalization, and owner-only cancellation checks) while keeping the codebase modular. Running automated tests first (TDD Red) and visually inspecting the running browser UI caught real integration issues early—such as Vite CLI flag forwarding on Windows and narrow numeric inputs in the filter bar—ensuring the final application works reliably end-to-end.
