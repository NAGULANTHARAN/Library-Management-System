# Readify — Digital Library & Storytelling Platform (Frontend)

The React + Vite frontend for **Readify**, a role-based digital library and storytelling web application with separate Reader and Admin workspaces, interactive online reading (EPUB, PDF, HTML/Text), external catalog discovery, and analytics dashboards.

---

## Screenshots

### Reader Dashboard (`/user/dashboard`)

![Readify User Dashboard](./docs/screenshots/user-dashboard.jpg)

### Admin Console (`/admin/dashboard`)

![Readify Admin Dashboard](./docs/screenshots/admin-dashboard.jpg)

---

## Features

### Reader Experience (`/user/*`)
- **Home Dashboard**: Personalized welcome banner, quick navigation to the digital library, curated love & heartbreak stories, and external discovery.
- **Explore Books & Categories**: Search, browse, and filter verified digital books by category, language, and popularity.
- **Online Discovery**: Search and inspect books from integrated external digital library sources (`/user/online-discovery`).
- **Built-in Book Reader (`/user/books/:id/read`)**: Supports EPUB (`epubjs`), PDF (`pdfjs-dist`), and paginated HTML/text with Light, Sepia, and Dark reading themes, zoom/font controls, page-flip/spread modes, bookmarks, and reading progress tracking.
- **Book Details & Downloads**: View metadata, available formats, related titles, and download permitted editions.
- **Wishlist & Profile**: Save favorite titles to My Shelf (`/user/wishlist`), manage notifications, and update profile or security settings (`/user/profile`).

### Admin Console (`/admin/*`)
- **Digital Library Overview (`/admin/dashboard`)**: Real-time metrics for active books, readable titles, downloadable eBooks, registered readers, category breakdown, and interactive `recharts` visualizations.
- **Book Management (`/admin/books`)**: Create, edit, verify, and manage catalog holdings.
- **Book Sources & Sync (`/admin/book-sources`)**: Trigger imports/synchronization from external public-domain & open-access sources and track import job status/history.
- **Categories & Members**: Manage story categories (`/admin/categories`), library members (`/admin/members`), status toggles, and password resets.
- **Reports & Settings**: View library activity/catalog reports (`/admin/reports`) and configure library settings (`/admin/settings`).

---

## Tech Stack

- **Framework**: React 18, Vite 5
- **Routing**: React Router v6 (`react-router-dom`)
- **Styling & Animation**: Tailwind CSS 3, Framer Motion, Lucide Icons (`lucide-react`)
- **Charts & Readers**: Recharts, `epubjs`, `pdfjs-dist`, `page-flip`, `dompurify`
- **HTTP & Notifications**: Axios (with JWT request & refresh-token response interceptors), `react-hot-toast`

---

## Project Structure

```text
LMS-Frontend/
├── docs/
│   └── screenshots/
│       ├── user-dashboard.jpg
│       └── admin-dashboard.jpg
├── public/
│   ├── favicon.svg
│   └── img/
├── src/
│   ├── assets/                 # Static images and gallery assets
│   ├── components/
│   │   ├── books/              # BookCard and catalog components
│   │   ├── common/             # BrandLogo, Modal, ProtectedRoute, Skeleton, etc.
│   │   └── layout/             # GlobalSearch, NotificationDropdown, ProfileDropdown
│   ├── context/
│   │   └── AuthContext.jsx     # Authentication state and session management
│   ├── hooks/
│   │   └── useFetch.js
│   ├── layouts/
│   │   ├── AdminLayout.jsx
│   │   └── UserLayout.jsx
│   ├── pages/
│   │   ├── admin/              # AdminDashboardPage, BookManagementPage, BookSourcesPage, etc.
│   │   ├── auth/               # LoginPage, RegisterPage, ForgotPasswordPage
│   │   └── user/               # UserDashboardPage, ExploreBooksPage, BookReaderPage, etc.
│   ├── services/
│   │   └── api.js              # Axios client & JWT refresh handling
│   ├── utils/
│   │   ├── accessHelpers.js
│   │   ├── formatters.js
│   │   └── readerPagination.js
│   ├── App.jsx                 # Route definitions & role-based protection
│   └── main.jsx
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- Running instance of the **LMS-Backend** REST API (default: `http://localhost:5000`)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file based on `.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

> If `VITE_API_URL` is omitted, the Axios client defaults to `http://localhost:5000/api`.

### 3. Run Development Server

```bash
npm run dev
```

The Vite development server starts on `http://localhost:5173`.

### 4. Build for Production

```bash
npm run build
npm run preview
```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `5173` |
| `npm run build` | Bundle production assets into `dist/` |
| `npm run preview` | Preview the production build locally |
