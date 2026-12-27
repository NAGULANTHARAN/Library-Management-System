import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, ShieldCheck, Sparkles } from 'lucide-react';
import { usePageMeta } from '../../utils/seo';

const ABOUT_SECTIONS = [
  {
    icon: Sparkles,
    title: 'Our Story',
    body: 'Readsify began with a straightforward idea: digital reading should feel as calm and inviting as opening a favourite book in a quiet room. Rather than crowding pages with noise, we focus on curated storytelling and thoughtful presentation.'
  },
  {
    icon: Compass,
    title: 'Our Mission',
    body: 'Our goal is to make reading more accessible, enjoyable and personal through a thoughtfully designed digital library. We organize English novels, short stories, and literary works so readers can discover titles that speak to real human experiences.'
  },
  {
    icon: BookOpen,
    title: 'Our Reading Experience',
    body: 'Readsify combines a two-page book-style digital reader with practical controls for EPUB, PDF, and TXT editions—supporting Light, Sepia, and Dark themes, comfortable font sizing, bookmarks, and saved reading progress.'
  },
  {
    icon: ShieldCheck,
    title: 'Our Commitment to Responsible Digital Access',
    body: 'We distinguish clearly between public-domain classics, openly licensed editions, and works made available through authorized permissions. Free online reading and downloads on Readsify apply only to eligible, verified titles.'
  }
];

export const AboutPage = () => {
  usePageMeta({
    title: 'About Readsify — Digital Reading Space',
    description:
      'Learn about Readsify, a digital reading space built for meaningful stories, calm reading experiences, and responsible digital access.',
    path: '/about'
  });

  return (
    <div className="bg-white py-14 sm:py-20 px-5 sm:px-8">
      <div className="max-w-4xl mx-auto space-y-12">
        <header className="space-y-5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F7F5] text-[#257A63] text-[11px] font-semibold uppercase tracking-widest">
            About
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#13261F] leading-tight">
            About Readsify
          </h1>
          <div className="space-y-4 text-base sm:text-lg text-[#44554E] leading-relaxed">
            <p>
              Readsify is a digital reading space created for people who love stories, meaningful ideas and the simple joy of turning a page.
            </p>
            <p>
              Our goal is to make reading more accessible, enjoyable and personal through a thoughtfully designed digital library.
            </p>
            <p>
              From timeless romance and emotional fiction to philosophical stories and meaningful literature, Readsify brings readers closer to the stories that matter.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ABOUT_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <section
                key={section.title}
                className="rounded-3xl border border-[#E5EAE7] bg-[#FAFBF9] p-7 space-y-3"
              >
                <div className="w-10 h-10 rounded-2xl bg-white border border-[#E4EAE6] flex items-center justify-center text-[#143D30]">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-editorial text-xl font-bold text-[#13261F]">
                  {section.title}
                </h2>
                <p className="text-sm text-[#55665F] leading-relaxed">
                  {section.body}
                </p>
              </section>
            );
          })}
        </div>

        <div className="rounded-3xl border border-[#E5EAE7] bg-white p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#13261F]">
              Ready to explore the shelf?
            </h2>
            <p className="text-sm text-[#5E6E68] mt-1">
              Create a reader account or sign in to continue your reading journey.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 flex-shrink-0">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-xs font-semibold transition-colors"
            >
              <span>Start Reading</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FAFBF9] hover:bg-[#F2F5F3] text-[#13261F] border border-[#DCE3DF] text-xs font-semibold transition-colors"
            >
              <span>Contact Us</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
