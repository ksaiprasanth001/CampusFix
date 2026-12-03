# CampusFix — Smart Campus Issue Reporting Platform

CampusFix is a full-stack web application that enables college students to report campus maintenance issues (electrical, plumbing, cleaning, furniture, classroom equipment, internet, etc.) and allows maintenance staff and administrators to assign, track, update, and resolve those issues with full audit history, private photo storage, and analytics.

---

## 1. Tech Stack & Architecture

- **Frontend:** React 19, Vite 6 (`@rollup/wasm-node`), React Router 7, Tailwind CSS 4, Lucide Icons, `@supabase/supabase-js`
- **Backend:** Node.js (v22.5+), Express.js, `multer` (memory storage in Supabase mode), `@supabase/supabase-js`
- **Database & Auth:** Supabase PostgreSQL (7 relational tables + Row Level Security + `public.prevent_role_change()` trigger) & Supabase Auth (JWT)
- **File Storage:** Supabase Storage private buckets (`issue-images` max 5 MB; `profile-images` max 2 MB; JPEG/PNG/WebP only, accessed via signed URLs)
- **Local Test Mode:** Built-in `node:sqlite` + JWT fallback used by `npm test` for isolated offline unit/integration testing

---

## 2. Database Overview (Supabase PostgreSQL)

Migrations live in `supabase/migrations/`:

1. `profiles` — 1:1 with `auth.users(id)` (`full_name`, `student_id`, `email`, `phone`, `role` in `student|staff|admin`, `department`, `avatar_url`)
2. `categories` — Seeded campus issue categories (`Electrical`, `Plumbing`, `Cleaning`, `Furniture`, `Classroom Equipment`, `Internet`, `Other`)
3. `issues` — Reported issues (`issue_number`, `title`, `description`, `category_id`, `location_building`, `location_floor`, `location_room`, `priority`, `status`, `reported_by`, `assigned_to`, `image_url`, `internal_notes`, `resolution_notes`, `resolved_at`)
4. `assignments` — Staff assignment records (`issue_id`, `assigned_to`, `assigned_by`, `department`, `due_date`, `notes`)
5. `issue_history` — Status transition & comment audit log (`issue_id`, `updated_by`, `old_status`, `new_status`, `comment`)
6. `feedback` — Student ratings (1–5) & comments after resolution (unique per student per issue)
7. `notifications` — User notifications (`user_id`, `title`, `message`, `issue_id`, `is_read`)

---

## 3. Environment Variables

### Backend (`backend/.env` from `backend/.env.example`)
- `PORT=5000`
- `NODE_ENV=development` (or `production`)
- `SUPABASE_URL` — Your Supabase project URL
- `SUPABASE_ANON_KEY` — Your Supabase publishable/anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Your Supabase secret/service_role key (**server-only, never expose to frontend or commit to Git**)
- `CLIENT_URL` — Comma-separated allowed frontend origins for CORS (e.g. `http://localhost:5173`)

### Frontend (`frontend/.env` from `frontend/.env.example`)
- `VITE_API_URL` — Leave empty in local dev (Vite proxies `/api` to `http://localhost:5000`), or set to your deployed backend URL in production
- `VITE_SUPABASE_URL` — Same Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Public/publishable key (**never put service_role key here**)

---

## 4. Local Installation & Startup

### Step 1: Backend
```bash
cd backend
npm install
cp .env.example .env   # On PowerShell: Copy-Item .env.example .env
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, CLIENT_URL
npm run dev            # Or: npm start
```

### Step 2: Frontend
```bash
cd frontend
npm install
cp .env.example .env   # On PowerShell: Copy-Item .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## 5. Creating Legitimate Staff & Admin Accounts

Public `/register` always creates `student` accounts and ignores any client-supplied role. Because `public.prevent_role_change()` blocks non-service-role role updates:

1. Create the target Admin and Staff users in **Supabase Dashboard → Authentication → Users** (or via `/register`), ensuring each has a row in `public.profiles`.
2. Run the one-time role initialization script from `backend/`:
   ```bash
   cd backend
   node src/init-roles.js --staff-email <staff-email> --admin-email <admin-email>
   ```
   *(Never hardcode passwords or service-role keys in code or documentation.)*

---

## 6. REST API Overview

- `GET /api/health` — Server health & active mode (`supabase` or `sqlite`)
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/reset-password`, `GET /api/auth/me`
- **Issues:** `GET /api/issues/meta`, `GET /api/issues/stats`, `GET /api/issues/my`, `GET /api/issues` (staff/admin), `POST /api/issues` (student, multipart `image`), `GET /api/issues/:id`, `POST /api/issues/:id/assign` (admin), `PATCH /api/issues/:id/status` (staff/admin), `POST /api/issues/:id/reopen` (student), `POST /api/issues/:id/feedback` (student), `DELETE /api/issues/:id` (student open issues)
- **Profile & Notifications:** `GET /api/profile`, `PATCH /api/profile` (multipart `avatar`), `GET /api/notifications`, `PATCH /api/notifications/:id/read`
- **Admin:** `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/:id`, `GET /api/admin/analytics`, `POST /api/admin/categories`, `DELETE /api/admin/categories/:id`, `POST /api/admin/notifications`

---

## 7. Running Tests & Production Build

```bash
# Backend unit & API tests (8 tests)
cd backend
npm test

# Frontend production build (uses @rollup/wasm-node)
cd frontend
npm run build
```

---

## 8. Deployment Guide (Vercel + Render + Supabase)

1. **Supabase:** Apply `supabase/migrations/001_initial_schema.sql`, `002_rls_policies.sql`, `003_storage_buckets.sql`, and ensure PostgreSQL `GRANT`s are applied for `service_role` and `authenticated`.
2. **Backend (Render):** Use the root [render.yaml](file:///c:/Users/parth/Downloads/CampusFix/render.yaml) blueprint. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CLIENT_URL` (your Vercel URL) in Render Environment Variables.
3. **Frontend (Vercel):** Deploy `frontend/` with [vercel.json](file:///c:/Users/parth/Downloads/CampusFix/frontend/vercel.json) SPA rewrite. Set `VITE_API_URL` (your Render URL), `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.

---

## 9. College Demonstration Sequence (5-Student Team)

1. **Presenter 1 (Architecture & Auth):** Show Landing Page, register a new Student account, demonstrate that role escalation is blocked (`role = student`), and show Profile + avatar upload.
2. **Presenter 2 (Student Reporting):** Submit a campus issue (e.g., broken projector in Lecture Hall) with a JPEG/PNG photo and show it on `My Complaints` and `Student Dashboard`.
3. **Presenter 3 (Admin Console):** Log into Admin Portal (`/admin`), view campus-wide stats, assign the new issue to a Staff member, and show category/user management.
4. **Presenter 4 (Staff Portal):** Log into Staff Portal (`/staff`), view the assigned issue, update status (`in_progress` → `resolved`) with resolution notes.
5. **Presenter 5 (Closing the Loop & Security):** Switch back to Student Portal, show the notification, updated timeline in `issue_history`, submit a 5-star feedback rating, and show the updated average rating in Admin Analytics.
