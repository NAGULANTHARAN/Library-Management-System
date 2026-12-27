import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { ScrollToTop } from './components/common/ScrollToTop';

// Layouts
import { PublicSiteLayout } from './layouts/PublicSiteLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { UserLayout } from './layouts/UserLayout';

// Public Pages
import { LandingPage } from './pages/public/LandingPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { BlogsPage } from './pages/public/BlogsPage';
import { BlogDetailPage } from './pages/public/BlogDetailPage';
import { TermsPage } from './pages/public/TermsPage';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

// Admin Pages
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { BookManagementPage } from './pages/admin/BookManagementPage';
import { BookSourcesPage } from './pages/admin/BookSourcesPage';
import { MembersPage } from './pages/admin/MembersPage';
import { CategoriesPage } from './pages/admin/CategoriesPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { SettingsPage } from './pages/admin/SettingsPage';

// User Pages
import { UserDashboardPage } from './pages/user/UserDashboardPage';
import { ExploreBooksPage } from './pages/user/ExploreBooksPage';
import { OnlineDiscoveryPage } from './pages/user/OnlineDiscoveryPage';
import { BookDetailsPage } from './pages/user/BookDetailsPage';
import { BookReaderPage } from './pages/user/BookReaderPage';
import { WishlistPage } from './pages/user/WishlistPage';
import { ProfilePage } from './pages/user/ProfilePage';

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ScrollToTop />
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
          <Routes>
            {/* Public Readsify Website Routes */}
            <Route element={<PublicSiteLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/blogs" element={<BlogsPage />} />
              <Route path="/blogs/:slug" element={<BlogDetailPage />} />
              <Route path="/terms-and-conditions" element={<TermsPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            </Route>

            {/* Authentication Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Admin Protected Routes */}
            <Route element={<ProtectedRoute allowedRole="admin" />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="books" element={<BookManagementPage />} />
                <Route path="book-sources" element={<BookSourcesPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="members" element={<MembersPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route
                  path="notifications"
                  element={
                    <div className="p-8 bg-white rounded-3xl border border-[#E2E8E4]">
                      <h2 className="font-editorial text-xl font-bold mb-2">Notifications Center</h2>
                      <p className="text-xs text-slate-500">
                        All system and circulation notifications are displayed in the top navbar bell dropdown.
                      </p>
                    </div>
                  }
                />
              </Route>
            </Route>

            {/* User Protected Routes */}
            <Route element={<ProtectedRoute allowedRole="user" />}>
              <Route path="/user" element={<UserLayout />}>
                <Route index element={<Navigate to="/user/dashboard" replace />} />
                <Route path="dashboard" element={<UserDashboardPage />} />
                <Route path="explore" element={<ExploreBooksPage />} />
                <Route path="online-discovery" element={<OnlineDiscoveryPage />} />
                <Route path="categories" element={<ExploreBooksPage />} />
                <Route path="books/:id" element={<BookDetailsPage />} />
                <Route path="books/:id/read" element={<BookReaderPage />} />
                <Route path="external-books/:source/:id" element={<BookDetailsPage />} />
                <Route path="wishlist" element={<WishlistPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route
                  path="notifications"
                  element={
                    <div className="p-8 bg-white rounded-3xl border border-[#E2E8E4]">
                      <h2 className="font-editorial text-xl font-bold mb-2">My Notifications</h2>
                      <p className="text-xs text-slate-500">
                        Live transaction and due date reminders are delivered into your notification center in the top navigation bar.
                      </p>
                    </div>
                  }
                />
              </Route>
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
