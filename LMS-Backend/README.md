# Readify — Library Management System REST API (Backend)

The Node.js, Express, and MongoDB REST API powering **Readify**, providing JWT authentication with refresh tokens, role-based access control (`admin` and `user`), digital book catalog & reader endpoints, automated multi-source book synchronization, member management, and library analytics.

---

## Features

- **Authentication & Security**:
  - JWT access & refresh token flow (`/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`, `/api/auth/logout`).
  - Password hashing with `bcryptjs`, role-based authorization (`admin`, `user`), password reset & change-password flows.
  - Security middleware with `helmet`, configurable `cors`, `express-validator`, `sanitize-html`, and API rate limiting (`express-rate-limit`).
- **Digital Book Catalog & Reader API**:
  - Full CRUD, search, categories, languages, popular/recent/free sections, and related book recommendations.
  - Direct book reading (`/api/books/:id/read`), format inspection, file downloads (`/api/books/:id/download`), and reading progress tracking (`/api/books/:id/progress`).
- **External Literary Source Providers & Sync Pipeline**:
  - Modular providers in `modules/books/providers/` supporting **Gutendex**, **Project Gutenberg**, **Open Library**, **Google Books**, **Standard Ebooks**, **Internet Archive**, and **Wikisource**.
  - Normalization, validation, ISBN/title deduplication, import job tracking (`BookImportJob`), and scheduled background synchronization via `node-cron` (`syncScheduler.js`).
- **Administration, Analytics & User Shelves**:
  - Admin endpoints for book verification, bulk/ISBN imports, member creation/status toggling/password resets, categories, system settings, and detailed reports.
  - Reader wishlist toggling, notifications center, and dashboard statistics.

---

## Tech Stack

- **Runtime & Framework**: Node.js (CommonJS), Express 4
- **Database**: MongoDB & Mongoose 8
- **Authentication**: `jsonwebtoken`, `bcryptjs`
- **Security & Validation**: `helmet`, `cors`, `express-rate-limit`, `express-validator`, `sanitize-html`
- **Integrations & Jobs**: `axios`, `fast-xml-parser`, `multer`, `node-cron`, `dotenv`

---

## Project Structure

```text
LMS-Backend/
├── config/
│   └── db.js                   # MongoDB connection & graceful disconnect
├── controllers/                # Route handlers (auth, books, adminBooks, dashboard, reports, etc.)
├── middleware/
│   ├── auth.js                 # JWT protection & role authorization
│   ├── errorHandler.js         # Centralized error handling
│   └── upload.js               # Multer upload middleware
├── models/                     # Mongoose schemas (User, Book, Category, Member, Wishlist, ReadingProgress, etc.)
├── modules/
│   └── books/
│       ├── jobs/               # syncScheduler.js (node-cron background sync)
│       ├── providers/          # gutendex, gutenberg, openlibrary, googlebooks, standardebooks, internetarchive, wikisource
│       └── services/           # normalization, validation, deduplication, import, sync services
├── routes/                     # Express route definitions mounted under /api/*
├── scripts/                    # Database seeders and open-access book import scripts
├── services/                   # Core import & Open Library helper services
├── uploads/                    # Static uploaded assets served at /uploads
├── utils/                      # ISBN deduplication & admin seed helpers
├── .env.example
├── package.json
└── server.js                   # Express app entry point
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- **MongoDB** (MongoDB Atlas URI or local MongoDB instance)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in `LMS-Backend/` using `.env.example` as a template:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173

# Seed Accounts (used by npm run seed)
SEED_ADMIN_EMAIL=admin@library.com
SEED_ADMIN_PASSWORD=your_admin_password
SEED_USER_EMAIL=user@library.com
SEED_USER_PASSWORD=your_user_password

# Book Import & Sync Scheduler
BOOK_IMPORT_TARGET=500
BOOK_IMPORT_ENABLED=true
BOOK_DEFAULT_LANGUAGES=en,ta
GOOGLE_BOOKS_API_KEY=
BOOK_SYNC_INTERVAL_HOURS=24
DEPLOYMENT_TERRITORIES=IN,US,GLOBAL
```

### 3. Seed Initial Data (Optional)

Initialize default admin/user accounts, system settings, and core categories:

```bash
npm run seed
```

### 4. Run the Server

Development mode (with `nodemon`):

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The server listens on `http://localhost:5000` (or the configured `PORT`) and exposes a health endpoint at `GET /api/health`.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the API server in watch mode using `nodemon` |
| `npm start` | Start the API server with `node server.js` |
| `npm run seed` | Seed default accounts, settings, categories, and initial catalog books |

---

## API Overview

All routes are mounted in `server.js` under `/api`:

| Prefix | Purpose |
| :--- | :--- |
| `/health`, `/api/health` | Service, uptime, & MongoDB connection health check (`GET` / `HEAD`) |
| `/api/auth` | Registration, login, logout, token refresh, profile (`me`), password reset/change |
| `/api/books` | Catalog listing, search, categories, languages, reading, downloads, progress, & admin imports |
| `/api/admin/books` | Admin bulk import, sync triggers, import job status/history, statistics, & verification |
| `/api/admin/users` | Admin user management & account status toggles |
| `/api/users` | User management endpoints |
| `/api/external-books` | Search, inspect, and import titles from external providers |
| `/api/categories` | Category listing & admin CRUD |
| `/api/members` | Library member management, status toggles, & password resets |
| `/api/wishlist` | User shelf/wishlist retrieval & toggle |
| `/api/notifications` | User notifications & mark-as-read actions |
| `/api/settings` | Library settings retrieval & admin updates |
| `/api/dashboard` | Role-aware dashboard telemetry & statistics |
| `/api/reports` | Admin catalog & activity reports |
