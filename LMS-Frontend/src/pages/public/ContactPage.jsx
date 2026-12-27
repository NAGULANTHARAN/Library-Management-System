import React, { useState } from 'react';
import { AlertCircle, Info, Send } from 'lucide-react';
import { usePageMeta } from '../../utils/seo';

const SUBJECT_OPTIONS = [
  'General Enquiry',
  'Technical Support',
  'Book Recommendation',
  'Copyright Enquiry',
  'Author Partnership',
  'Publisher Partnership',
  'Book Licensing'
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ContactPage = () => {
  usePageMeta({
    title: 'Contact — Readsify',
    description:
      'Connect with Readsify regarding general enquiries, technical support, book recommendations, copyright, or licensing.',
    path: '/contact'
  });

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    subject: 'General Enquiry',
    message: ''
  });
  const [errors, setErrors] = useState({});
  const [statusNotice, setStatusNotice] = useState('');

  const validate = () => {
    const nextErrors = {};
    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!SUBJECT_OPTIONS.includes(formData.subject)) {
      nextErrors.subject = 'Please select a valid subject.';
    }
    if (!formData.message.trim() || formData.message.trim().length < 10) {
      nextErrors.message = 'Please enter a message of at least 10 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatusNotice('');
    if (!validate()) return;

    // No backend contact endpoint exists in the current API; report integration status honestly.
    setStatusNotice(
      'Your details passed form validation, but this contact form is not yet connected to a backend delivery service. No message was transmitted.'
    );
  };

  return (
    <div className="bg-white py-14 sm:py-20 px-5 sm:px-8">
      <div className="max-w-2xl mx-auto space-y-8">
        <header className="space-y-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F7F5] text-[#257A63] text-[11px] font-semibold uppercase tracking-widest">
            Contact
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#13261F]">
            Let&apos;s connect.
          </h1>
          <p className="text-base text-[#5E6E68] leading-relaxed">
            Have a question, suggestion or partnership opportunity? We&apos;d love to hear from you.
          </p>
        </header>

        {/* Honest Integration Notice */}
        <div className="rounded-2xl border border-[#DCE6E0] bg-[#F8FAF9] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#394A43]">
          <Info className="w-4 h-4 text-[#257A63] flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[#13261F]">Integration status:</strong> This contact form currently performs client-side validation only and is not yet connected to a backend email or ticketing endpoint.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-[#E5EAE7] bg-white p-6 sm:p-8 shadow-[0_10px_32px_-18px_rgba(19,38,31,0.1)] space-y-5"
        >
          <div>
            <label
              htmlFor="contact-fullName"
              className="block text-xs font-bold uppercase tracking-wider text-[#13261F] mb-2"
            >
              Full Name
            </label>
            <input
              id="contact-fullName"
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder="Your full name"
              className="w-full px-4 py-3 rounded-2xl border border-[#DCE3DF] bg-[#FAFBF9] focus:bg-white text-sm text-[#13261F] outline-none focus:ring-2 focus:ring-[#257A63]/25 focus:border-[#257A63] transition-all"
            />
            {errors.fullName && (
              <p className="text-xs text-red-600 mt-1.5">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block text-xs font-bold uppercase tracking-wider text-[#13261F] mb-2"
            >
              Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-2xl border border-[#DCE3DF] bg-[#FAFBF9] focus:bg-white text-sm text-[#13261F] outline-none focus:ring-2 focus:ring-[#257A63]/25 focus:border-[#257A63] transition-all"
            />
            {errors.email && (
              <p className="text-xs text-red-600 mt-1.5">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="block text-xs font-bold uppercase tracking-wider text-[#13261F] mb-2"
            >
              Subject
            </label>
            <select
              id="contact-subject"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className="w-full px-4 py-3 rounded-2xl border border-[#DCE3DF] bg-[#FAFBF9] focus:bg-white text-sm text-[#13261F] outline-none focus:ring-2 focus:ring-[#257A63]/25 focus:border-[#257A63] transition-all"
            >
              {SUBJECT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.subject && (
              <p className="text-xs text-red-600 mt-1.5">{errors.subject}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-bold uppercase tracking-wider text-[#13261F] mb-2"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              rows={5}
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Write your message here..."
              className="w-full px-4 py-3 rounded-2xl border border-[#DCE3DF] bg-[#FAFBF9] focus:bg-white text-sm text-[#13261F] outline-none focus:ring-2 focus:ring-[#257A63]/25 focus:border-[#257A63] transition-all resize-y"
            />
            {errors.message && (
              <p className="text-xs text-red-600 mt-1.5">{errors.message}</p>
            )}
          </div>

          {statusNotice && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed">{statusNotice}</p>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <Send className="w-4 h-4" />
              <span>Send Message</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
