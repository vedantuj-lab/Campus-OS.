# CampusOS

**One Platform for Student Success, Academic Operations and Institutional Intelligence.**

CampusOS is a full-stack educational operations SaaS platform built for schools, colleges, and universities. It unifies student success scoring, attendance intelligence, academic performance tracking, achievement portfolios, advisor interventions, department benchmarking, and placement readiness inside a single dark-mode command workspace.

---

## Core Platform Capabilities

### 1. Campus Operations Command Center (Landing & `/app`)
- **Live Student Activity Feed**: Streams real-time attendance, achievement, placement, workshop, and intervention events.
- **Attendance Overview & Heatmaps**: Daily/monthly trends and department attendance targets.
- **Student Success Engine**: Computes a weighted **Student Health Score (0–100)** from Attendance (30%), GPA (30%), Achievements (15%), Participation (15%), and Activities (10%), classifying students into `optimal` (>= 78), `watch` (65–77), and `critical` (< 65) tiers.
- **Placement Readiness Engine**: Evaluates career readiness from GPA (30%), Projects (25%), Skills (20%), Certifications (15%), and Achievements (10%).
- **System Health & Attention Queue**: Highlights risk alerts and institutional throughput across departments.

### 2. Workspace Modules
| Module | Route | Key Features |
| :--- | :--- | :--- |
| **Institutional Command Center** | `/app` | KPI overview, Health Score distribution, Placement & Department benchmarks, Critical Risk Alerts, Recent Activities |
| **Student Management** | `/app/students` | Create, edit, delete, search, multi-filter (department, risk level, journey stage), column sorting, server-side pagination, and student profile inspection |
| **Attendance Hub** | `/app/attendance` | Daily attendance marking, 14-day attendance heatmap, monthly trend vs. 85% target, department compliance bars |
| **Academic Performance** | `/app/academics` | Semester-by-semester GPA progression, course marks ledger, honors vs. probation tracking, live GPA recalculation |
| **Achievement Portfolio** | `/app/portfolio` | Hackathons, competitions, certifications, research awards, leadership points, and student project showcase |
| **Communication Center** | `/app/communications` | Institutional announcements, department messages, workshop notifications, alert broadcasts, and event seat registration |
| **Department Intelligence** | `/app/departments` | Cross-department comparison matrix, cohort share pie chart, attendance vs. health score analytics, faculty directory |
| **Intervention Center** | `/app/interventions` | Risk-flagged student queue with one-click `Schedule Meeting`, `Recommend Workshop`, and `Contact Student` workflows |
| **Placement Readiness** | `/app/placement` | Readiness tiers (`Interview Ready`, `Developing`, `Needs Acceleration`), cohort skill coverage, candidate matrix |

---

## Design System

CampusOS uses a dark-mode enterprise SaaS visual system with semantic color coding:

- **Background / Surfaces**: `#0A0F1C` (Base Canvas) · `#111827` (Surface) · `#161F33` (Cards)
- **Text**: `#F8FAFC` (Primary) · `#CBD5E1` (Muted)
- **Semantic Category Accents**:
  - **Academic Intelligence** (Purple): `#8B5CF6` / `#A78BFA`
  - **Student Operations** (Blue): `#38BDF8` / `#22D3EE`
  - **Attendance & Success** (Emerald/Mint): `#10B981` / `#34D399`
  - **Achievements** (Gold/Amber): `#FACC15` / `#F59E0B`
  - **Alerts & Attention Items** (Coral/Rose): `#FB7185` / `#F43F5E`

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Axios, React Hook Form + Zod, Motion, Recharts, Lucide Icons
- **Backend**: Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`
- **Authentication & Cloud Integration**: Local JWT accounts + Firebase Authentication (`firebase` / Google Sign-In token exchange) and Firestore security rules (`firestore.rules`)
- **API Documentation**: OpenAPI 3.0.3 via Swagger UI (`/api-docs` and `/api-docs.json`)

---

## Authentication & Role-Based Access

CampusOS enforces role-based access control (`admin`, `faculty`, `student`) on both protected routes and Express API middleware:

- **Sign Up & First-Run Admin Claim** (`/register`):
  - Register as **Student**, **Faculty**, or claim the **Administrator** workspace on initial setup (or provide `ADMIN_PASSCODE` if configured in `.env`).
- **Sign In** (`/login`):
  - Sign in with email & password (JWT) or via **Google (Firebase Auth)**.
- **Password Recovery** (`/forgot-password`):
  - Issues a time-limited verification code and resets local account credentials via `/api/auth/forgot-password` and `/api/auth/reset-password`.

---

## Project Structure

```text
├── server.ts                  # Express server entry point, Swagger UI & Vite/dist serving
├── server/
│   ├── routes.ts              # REST APIs (Auth, Students, Attendance, Academics, Portfolio, etc.)
│   ├── store.ts               # Seeded institutional store & Success/Placement scoring engines
│   ├── swagger.ts             # OpenAPI 3.0.3 specification
│   └── middleware/
│       └── auth.ts            # JWT verification, RBAC guards, express-validator middleware
├── src/
│   ├── App.tsx                # Router & protected workspace routes
│   ├── index.css              # Tailwind CSS v4 theme tokens & dark radial canvas styles
│   ├── types/campus.ts        # Shared TypeScript domain interfaces
│   ├── context/AuthContext.tsx
│   ├── lib/api.ts             # Axios client with JWT bearer interceptor
│   ├── components/
│   │   ├── layout/WorkspaceLayout.tsx
│   │   └── ui/Primitives.tsx  # AnimatedCounter, AnimatedProgressBar, RiskStatusLabel, Skeletons
│   └── pages/
│       ├── LandingPage.tsx    # Dark-mode Campus Operations Command Center
│       ├── AuthPages.tsx      # Login, Register, Forgot Password
│       └── app/               # 9 workspace module pages
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── index.html
└── package.json
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and configure any optional environment overrides:
```bash
cp .env.example .env
```

Available environment variables:
- `PORT` — Server port (defaults to `3000`)
- `JWT_SECRET` — Secret key for signing JWT session tokens
- `ADMIN_PASSCODE` — Optional passcode required to register additional Administrator accounts
- `GEMINI_API_KEY` — Runtime API key (if configuring server-side Gemini features)
- `APP_URL` — Hosted application base URL

### 3. Run in Development
Starts the Express backend and Vite middleware server on port `3000`:
```bash
npm run dev
```
- App: `http://localhost:3000`
- Swagger API Docs: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs.json`

### 4. Type Check & Production Build
```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

---

## Key REST API Endpoints

| Endpoint | Method | Access | Description |
| :--- | :--- | :--- | :--- |
| `/api/public/pulse` | `GET` | Public | Live Command Center telemetry for the landing page |
| `/api/auth/register` | `POST` | Public | Register Student, Faculty, or first-run Admin account |
| `/api/auth/login` | `POST` | Public | Authenticate with email & password (returns JWT) |
| `/api/auth/firebase-exchange` | `POST` | Public | Verify Firebase Google ID token and issue CampusOS JWT |
| `/api/dashboard/overview` | `GET` | Auth | Institutional KPIs, distributions, alerts, and recent activity |
| `/api/students` | `GET` / `POST` | Auth / Admin+Faculty | Paginated, searchable, filterable, sortable student directory |
| `/api/students/:id` | `GET` / `PUT` / `DELETE` | Auth / Admin+Faculty / Admin | Student profile, updates, and deletion |
| `/api/attendance` | `GET` / `POST` | Auth / Admin+Faculty | Attendance trends, heatmap series, and attendance marking |
| `/api/academics` | `GET` | Auth | Semester GPA trends and course marks ledger |
| `/api/academics/marks` | `POST` | Admin+Faculty | Record course marks and recalculate GPA & Health Score |
| `/api/achievements` | `GET` / `POST` | Auth | Achievement portfolio records |
| `/api/projects` | `GET` / `POST` | Auth | Student capstone & research projects |
| `/api/notifications` | `GET` / `POST` | Auth / Admin+Faculty | Institutional announcements & alerts |
| `/api/events` & `/api/events/:id/register` | `GET` / `POST` | Auth | Campus events & workshop seat registration |
| `/api/departments` & `/api/faculty` | `GET` / `POST` | Auth / Admin | Department intelligence metrics & faculty directory |
| `/api/interventions` | `GET` / `POST` / `PATCH` | Auth / Admin+Faculty | Flagged student queue & advisor action tracking |
| `/api/placement-readiness` | `GET` | Auth | Candidate readiness tiers & top verified skills |
