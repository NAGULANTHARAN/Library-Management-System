import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { usePageMeta } from '../../utils/seo';

const TERMS_SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing or using Readsify, you agree to comply with these Terms & Conditions. If you do not agree with any part of these terms, please discontinue use of the platform.'
  },
  {
    title: '2. User Accounts',
    body: 'To access personal reading shelves, bookmarks, wishlists, and authenticated reader features, you must register an account with accurate information and safeguard your login credentials. You are responsible for all activity occurring under your account.'
  },
  {
    title: '3. Permitted Platform Usage',
    body: 'Readsify is intended solely for personal, non-commercial reading and lawful educational or literary exploration. Automated scraping, bulk harvesting, unauthorized redistribution, or attempting to bypass authentication and access controls is prohibited.'
  },
  {
    title: '4. Digital Book Access',
    body: 'Availability of full-text reading or downloads depends on the verified rights status assigned to each catalog record. Some titles are readable online only, some permit permitted downloads, and others display metadata or authorized previews only.'
  },
  {
    title: '5. Copyright and Intellectual Property',
    body: 'Readsify does not claim ownership over third-party books, literary works, author metadata, or cover images made discoverable through the catalog. All intellectual property rights in individual works remain with their respective authors, publishers, or rights holders.'
  },
  {
    title: '6. Licensed Content',
    body: 'Where copyrighted works are offered through publishing or licensing agreements, access is strictly governed by the scope, territory, and usage permissions granted by the applicable license. Redistribution or commercial use outside those permissions is prohibited.'
  },
  {
    title: '7. Public-Domain Content',
    body: 'Public-domain works included in Readsify originate from recognized open-access repositories and remain free of exclusive copyright restrictions in applicable jurisdictions. Original attribution and source references are preserved where provided.'
  },
  {
    title: '8. Download Restrictions',
    body: 'Offline downloads (such as EPUB, PDF, or TXT files) are enabled only for titles verified as public domain, openly licensed, or explicitly authorized for download. You may not repackage, sell, or host downloaded files in violation of their underlying terms or license.'
  },
  {
    title: '9. User Responsibilities',
    body: 'You agree to use Readsify respectfully, refrain from uploading or submitting unlawful material, respect copyright notices, and promptly notify platform administrators if you observe inaccurate rights metadata or unauthorized access.'
  },
  {
    title: '10. Account Suspension',
    body: 'Readsify administrators reserve the right to deactivate, suspend, or restrict accounts that violate these terms, abuse platform APIs, compromise security, or misuse copyrighted materials.'
  },
  {
    title: '11. Third-Party Content',
    body: 'Catalog metadata and certain open-access editions may reference or originate from third-party digital libraries and providers. Readsify is not responsible for the availability, accuracy, or external policies of third-party websites.'
  },
  {
    title: '12. Changes to the Service',
    body: 'Readsify may update platform features, supported reading formats, catalog availability, or these Terms & Conditions over time. Continued use of the platform after updates constitutes acceptance of the revised terms.'
  }
];

export const TermsPage = () => {
  usePageMeta({
    title: 'Terms & Conditions — Readsify',
    description:
      'Review Readsify Terms & Conditions covering user accounts, permitted digital reading, public-domain works, licensed content, and intellectual property.',
    path: '/terms-and-conditions'
  });

  return (
    <div className="bg-white py-14 sm:py-20 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-3 border-b border-[#E6EBE8] pb-8">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F7F5] text-[#257A63] text-[11px] font-semibold uppercase tracking-widest">
            Legal
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#13261F]">
            Terms &amp; Conditions
          </h1>
          <p className="text-xs text-[#6B7A74]">Last updated: 2026</p>
        </header>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Draft Notice:</strong> These Terms &amp; Conditions are a structured draft prepared for legal review prior to commercial or public production publication.
          </p>
        </div>

        <div className="space-y-7">
          {TERMS_SECTIONS.map((sec) => (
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
              13. Contact Information
            </h2>
            <p className="text-sm sm:text-[15px] text-[#45564F] leading-relaxed">
              For copyright enquiries, licensing questions, or questions about these Terms &amp; Conditions, please reach out through the{' '}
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
