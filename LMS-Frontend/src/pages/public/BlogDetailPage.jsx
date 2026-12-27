import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Clock } from 'lucide-react';
import { BLOG_POSTS, getBlogBySlug } from '../../data/blogs';
import { usePageMeta } from '../../utils/seo';

export const BlogDetailPage = () => {
  const { slug } = useParams();
  const post = getBlogBySlug(slug);

  usePageMeta({
    title: post ? `${post.title} — Readsify Journal` : 'Article Not Found — Readsify',
    description: post
      ? post.excerpt
      : 'Explore reading reflections and stories on Readsify.',
    path: `/blogs/${slug || ''}`
  });

  if (!post) {
    return (
      <div className="bg-white py-20 px-5 sm:px-8">
        <div className="max-w-xl mx-auto text-center rounded-3xl border border-[#E5EAE7] bg-[#FAFBF9] p-10 space-y-4">
          <BookOpen className="w-8 h-8 text-[#257A63] mx-auto" />
          <h1 className="font-editorial text-2xl font-bold text-[#13261F]">Article not found</h1>
          <p className="text-sm text-[#5E6E68]">
            The article you requested could not be found in the Readsify journal.
          </p>
          <Link
            to="/blogs"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#143D30] text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Blogs</span>
          </Link>
        </div>
      </div>
    );
  }

  const otherPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <article className="bg-white py-12 sm:py-16 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link
          to="/blogs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#257A63] hover:text-[#143D30] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to all articles</span>
        </Link>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: post.coverTheme.tagBg,
                color: post.coverTheme.tagText
              }}
            >
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7A74]">
              <Clock className="w-3.5 h-3.5" />
              {post.readingTime}
            </span>
            <span className="text-xs text-[#6B7A74]">· {post.publishedDate}</span>
          </div>

          <h1 className="font-editorial text-3xl sm:text-5xl font-bold text-[#13261F] leading-tight">
            {post.title}
          </h1>
          <p className="text-base sm:text-lg text-[#55665F] leading-relaxed">
            {post.excerpt}
          </p>
        </header>

        {/* Minimal Editorial Banner */}
        <div
          className="rounded-3xl border p-8 sm:p-10 flex items-center justify-between"
          style={{
            backgroundColor: post.coverTheme.bg,
            borderColor: post.coverTheme.border
          }}
        >
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5E6E68]">
              Readsify Editorial Essay
            </p>
            <p className="font-editorial italic text-lg text-[#13261F]">
              For curious minds, quiet moments, and stories worth staying with.
            </p>
          </div>
          <BookOpen className="w-8 h-8 text-[#143D30] opacity-40 flex-shrink-0 hidden sm:block" />
        </div>

        {/* Article Body */}
        <div className="space-y-5 text-base sm:text-[17px] text-[#283932] leading-[1.85]">
          {post.content.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {/* Related Journal Reading */}
        {otherPosts.length > 0 && (
          <div className="pt-10 mt-10 border-t border-[#E6EBE8] space-y-5">
            <h2 className="font-editorial text-2xl font-bold text-[#13261F]">
              More from Beyond the pages
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {otherPosts.map((other) => (
                <Link
                  key={other.slug}
                  to={`/blogs/${other.slug}`}
                  className="p-5 rounded-3xl border border-[#E5EAE7] bg-[#FAFBF9] hover:bg-white hover:shadow-soft transition-all space-y-2"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#257A63]">
                    {other.category} · {other.readingTime}
                  </span>
                  <h3 className="font-editorial text-lg font-bold text-[#13261F]">
                    {other.title}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#143D30]">
                    <span>Read Article</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
