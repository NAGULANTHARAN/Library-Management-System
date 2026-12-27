import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { usePageMeta } from '../../utils/seo';

const PRIVACY_SECTIONS = [
  {
    title: '1. Account Information & Email Addresses',
    body: 'When you create a Readsify account, the application collects your full name, email address, optional phone number, derived username, and your password (stored as a salted cryptographic hash using bcryptjs, never in plain text).'
  },
  {
    title: '2. User Profiles & Role Metadata',
    body: 'Your user record stores your member identifier, assigned role (user or admin), account status, optional profile avatar, and last login timestamp so you can manage your profile and access role-appropriate workspaces.'
  },
  {
    title: '3. Reading History, Progress & Bookmarks',
    body: 'When authenticated readers open books in the Readsify reader, the backend stores reading progress per user and book (current page, percentage, EPUB location CFI, chapter title, and saved bookmarks) in the ReadingProgress collection. Recent book IDs are also cached in your browser localStorage (lms_recent_reads) to populate Continue Reading.'
  },
  {
    title: '4. Wishlist & Download Telemetry',
    body: 'Books you save to My Shelf are stored in your Wishlist record. When permitted files are downloaded, a DownloadEvent record logs the book, format, and timestamp for library analytics, alongside ActivityLog entries for key actions such as sign-ins.'
  },
  {
    title: '5. Sessions, Local Storage & Authentication',
    body: 'Readsify uses JSON Web Tokens (JWT access and refresh tokens) for authentication. The frontend stores your active session token, refresh token, and serialized user profile summary in browser localStorage (lms_token, lms_refresh_token, lms_user), while the backend stores a SHA-256 hash of your refresh token for token rotation and revocation.'
  },
  {
    title: '6. Data Storage',
    body: 'Application records—including user accounts, book catalog metadata, wishlists, reading progress, notifications, and system settings—are stored in a MongoDB Atlas database configured by the Readsify backend.'
  },
  {
    title: '7. Third-Party Services & Book Providers',
    body: 'To populate verified catalog entries, cover images, and permitted reading editions, the backend interacts with external digital book services such as Open Library, Gutendex, Project Gutenberg, Standard Ebooks, Internet Archive, Wikisource, and Google Books. Fonts are loaded from Google Fonts in index.html.'
  },
  {
    title: '8. Data Security',
    body: 'Readsify applies standard safeguards including password hashing (bcryptjs), signed JWT authentication, HTTP security headers (helmet), rate limiting, and input sanitization. However, no internet service or storage system can guarantee absolute security.'
  },
  {
    title: '9. Data Retention',
    body: 'Account data, reading progress, and wishlists are retained while your account remains active or as required by library administration policies. You may sign out at any time to clear local browser session tokens.'
  },
  {
    title: '10. Your Privacy Rights',
    body: 'You can view and update your profile details and password within your Readsify account settings. For account deactivation or data removal enquiries, contact your Readsify library administrator.'
  }
];

export const PrivacyPolicyPage = () => {
  usePageMeta({
    title: 'Privacy Policy — Readsify',
    description:
      'Learn how Readsify handles account information, reading progress, bookmarks, wishlists, authentication tokens, and MongoDB Atlas storage.',
    path: '/privacy-policy'
  });

  return (
    <div className="bg-white py-14 sm:py-20 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-3 border-b border-[#E6EBE8] pb-8">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F7F5] text-[#257A63] text-[11px] font-semibold uppercase tracking-widest">
            Legal
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#13261F]">
            Privacy Policy
          </h1>
          <p className="text-xs text-[#6B7A74]">Last updated: 2026</p>
        </header>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Draft Notice:</strong> This Privacy Policy accurately reflects the Readsify application&apos;s current data handling and is marked for formal legal review before production publication.
          </p>
        </div>

        <div className="space-y-7">
          {PRIVACY_SECTIONS.map((sec) => (
            <section key={sec.title} className="space-y-2">
              <h2 className="font-editorial text-xl font-bold text-[#13261F]">
                {sec.title}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#45564F] leading-relaxed">
                {sec.body}
              </p>
            </section>
          ))}

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-bold text-[#13261F]">
              11. Contact Information
            </h2>
            <p className="text-sm sm:text-[15px] text-[#45564F] leading-relaxed">
              If you have privacy-related questions regarding Readsify, please reach out through the{' '}
              <Link to="/contact" className="text-[#143D30] font-semibold underline underline-offset-2">
                Readsify Contact page
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
