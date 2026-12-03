# CampusFix — Smart Campus Issue Reporting Platform

CampusFix is a full-stack web application that lets college students report campus maintenance issues (broken fans, damaged desks, water leakage, faulty projectors, Wi-Fi problems, cleanliness) and allows college maintenance staff to track, filter, update, and resolve those complaints.

---

## 1. Tech Stack (Beginner-Friendly & Industry-Standard)

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, Lucide Icons
- **Backend:** Node.js (v22.5+ / v24), Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `multer`
- **Database:** SQLite using Node's built-in `node:sqlite` (`DatabaseSync`) — relational SQL tables with Foreign Keys and zero separate database server installation required!

---

## 2. Folder Structure

```text
CampusFix/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example              # Template for secret environment variables
│   ├── package.json
│   ├── data/                     # SQLite database file (campusfix.db)
│   ├── uploads/                  # Uploaded complaint images
│   └── src/
│       ├── server.js             # Starts the HTTP server
│       ├── app.js                # Configures Express, CORS, routes, error handling
│       ├── seed.js               # Inserts sample students, staff, and issues
│       ├── config/
│       │   ├── env.js            # Loads environment variables safely
│       │   └── database.js       # Database class (creates tables & foreign keys)
│       ├── models/
│       │   ├── User.js           # OOP: User, Student, Staff, UserFactory
│       │   └── Issue.js          # OOP: Issue model & validation
│       ├── services/
│       │   ├── AuthService.js    # Registration, login, password hashing, JWT
│       │   └── IssueService.js   # Complaint CRUD, search/filter, stats
│       ├── middleware/
│       │   ├── authMiddleware.js # Verifies JWT & checks role (student/staff)
│       │   ├── uploadMiddleware.js # Validates & stores optional images
│       │   └── errorMiddleware.js# Consistent JSON error responses
│       ├── routes/
│       │   ├── authRoutes.js     # /api/auth/*
│       │   └── issueRoutes.js    # /api/issues/*
│       ├── utils/
│       │   └── AppError.js       # Custom HTTP error class
│       └── tests/
│           └── api.test.js       # Automated Node test suite
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js            # Dev proxy (/api -> http://localhost:5000)
    └── src/
        ├── App.jsx               # Routes and role-based route protection
        ├── context/
        │   └── AuthContext.jsx   # Global login/logout state
        ├── services/
        │   └── api.js            # Fetch wrapper for backend REST API
        ├── components/           # Reusable UI components (Navbar, Sidebar, Modals, Badges)
        └── pages/                # Landing, Login, Register, Student & Staff Dashboards
```

---

## 3. Database Schema (Relational SQLite)

CampusFix uses two connected tables defined in `backend/src/config/database.js`:

1. **`users`**
   - `id` (Primary Key, auto-increment)
   - `name` (Full name)
   - `email` (Unique college email)
   - `password` (Bcrypt-hashed password — never plain text)
   - `role` (`'student'` or `'staff'`)
   - `created_at` (Timestamp)

2. **`issues`**
   - `id` (Primary Key, auto-increment)
   - `user_id` (Foreign Key -> `users(id)` with `ON DELETE CASCADE`)
   - `title`, `category`, `location`, `description`
   - `image_url` (Optional path to uploaded photo)
   - `status` (`'Open'`, `'In Progress'`, or `'Resolved'`)
   - `resolution_notes` (Optional notes added by staff)
   - `created_at`, `updated_at`

---

## 4. How to Run CampusFix on Your Computer (Step-by-Step)

Make sure **Node.js v22.5 or newer** (v24 recommended) is installed.

### Step 1: Set up the Backend

Open a terminal inside the `CampusFix/backend` folder:

```bash
cd backend
npm install
```

Create your `.env` file from the example template (if not already present):

```bash
cp .env.example .env
```

*(On Windows PowerShell, use `Copy-Item .env.example .env`)*

Seed the database with sample users and complaints:

```bash
npm run seed
```

Start the backend server:

```bash
npm start
```

You should see:
`CampusFix backend running at http://localhost:5000`

### Step 2: Set up the Frontend

Open a **second terminal** inside `CampusFix/frontend`:

```bash
cd frontend
npm install
npm run dev
```

Open your browser and go to: **http://localhost:5173**

### Sample Seeded Accounts (for local testing)

- **Student Account:** `aarav.student@campusfix.edu` / `Student@123`
- **Staff/Admin Account:** `staff@campusfix.edu` / `Staff@123`

*(You can also register brand-new student accounts directly on the Register page!)*

---

## 5. Running Automated Tests

To run the backend API + OOP test suite:

```bash
cd backend
npm test
```

To verify the frontend builds cleanly for production:

```bash
cd frontend
npm run build
```

---

## 6. Object-Oriented Programming (OOP) Concepts Explained (For Presentation)

1. **Classes & Objects**
   - `User`, `Student`, `Staff` (`backend/src/models/User.js`)
   - `Issue` (`backend/src/models/Issue.js`)
   - `Database` (`backend/src/config/database.js`)
   - `AuthService` & `IssueService` (`backend/src/services/`)
   - Every logged-in user becomes an actual `Student` or `Staff` object created by `UserFactory.fromDatabaseRow(row)`.

2. **Encapsulation**
   - In `User`, the password hash is stored in a **private JavaScript field (`#passwordHash`)**. External code cannot read `user.#passwordHash` directly; only `AuthService` accesses `getPasswordHash()` during login, and `toSafeJSON()` guarantees passwords are never returned in API responses.
   - In `Database`, `AuthService`, and `IssueService`, the raw SQLite connection (`#connection` / `#db`) and JWT secret (`#jwtSecret`) are private fields.

3. **Inheritance**
   - `Student extends User` and `Staff extends User` in `backend/src/models/User.js`. Both subclasses reuse common properties (`id`, `name`, `email`, `createdAt`) and `toSafeJSON()` from the parent `User` class.

4. **Abstraction**
   - `User` acts as an abstract base class (`if (new.target === User) throw ...`), preventing direct instantiation.
   - `Database`, `AuthService`, and `IssueService` abstract away SQL queries, bcrypt hashing, and JWT signing behind clean methods like `issueService.createIssue(...)` and `issueService.updateIssueStatus(...)`.

5. **Polymorphism**
   - `getPermissions()`, `canManageAllIssues()`, and `canDeleteIssue(issue)` behave differently depending on whether the object is a `Student` or `Staff` instance—for example, `student.canDeleteIssue(issue)` returns `true` only if the issue belongs to that student and is still `'Open'`, whereas `staff.canDeleteIssue(issue)` returns `true` for any issue.

---

## 7. Deploying CampusFix Online (Free Tier Guide)

### Step 1: Push Your Code to GitHub

From the root `CampusFix/` folder:

```bash
git add .
git commit -m "Build complete CampusFix full-stack application"
git branch -M main
git remote add origin https://github.com/<your-username>/CampusFix.git
git push -u origin main
```

### Step 2: Deploy the Backend on Render

1. Create a free account on **Render** (https://render.com) and click **New + -> Web Service**.
2. Connect your GitHub repository.
3. Configure the service:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add **Environment Variables** in Render's dashboard:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = *(a long random string, 32+ characters)*
   - `JWT_EXPIRES_IN` = `7d`
   - `DB_PATH` = `./data/campusfix.db`
   - `CLIENT_URL` = `https://your-frontend-app.vercel.app` *(update this right after deploying the frontend)*
5. Deploy and copy your live backend URL (for example: `https://campusfix-api.onrender.com`).
6. Open Render's **Shell** tab (or run seed once) if you want sample staff/student data: `npm run seed`.

> **Important Free-Tier Note (Render + SQLite):**
> Render's free web service spins down after 15 minutes of inactivity (first request takes ~30–50 seconds to wake up), and its local filesystem resets on redeploys unless you attach a paid Render Persistent Disk (or switch to a hosted database like Turso / PostgreSQL / Railway Volume). For a college demo, it works great as long as you run `npm run seed` after deploying if the DB resets!

### Step 3: Deploy the Frontend on Vercel

1. Create a free account on **Vercel** (https://vercel.com) and click **Add New -> Project**.
2. Import the same GitHub repository.
3. Configure the project:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variable:
   - `VITE_API_URL` = `https://campusfix-api.onrender.com` *(your Render backend URL, no trailing slash)*
5. Click **Deploy**.
6. Copy your Vercel URL (e.g. `https://campusfix.vercel.app`), paste it into Render's `CLIENT_URL` environment variable, and redeploy the backend so CORS allows requests from your live frontend.
7. Add a `frontend/vercel.json` rewrite rule if needed for React Router page refreshes (already included in `frontend/vercel.json`!).

### Step 4: Test the Public Website

1. Visit your Vercel URL on desktop and phone.
2. Register a new student account, submit a complaint, log in as Staff (`staff@campusfix.edu` / `Staff@123`), update status to `In Progress` and `Resolved`, and verify the student sees the update!
