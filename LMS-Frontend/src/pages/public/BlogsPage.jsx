import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { BLOG_POSTS } from '../../data/blogs';
import { usePageMeta } from '../../utils/seo';

export const BlogsPage = () => {
  usePageMeta({
    title: 'Blogs — Readsify',
    description: 'Thoughts on reading, stories, relationships and the ideas that stay with us.',
    path: '/blogs'
  });

  const categories = ['All', ...Array.from(new Set(BLOG_POSTS.map((p) => p.category)))];
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredPosts =
    selectedCategory === 'All'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === selectedCategory);

  return (
    <div className="bg-white py-14 sm:py-20 px-5 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F7F5] text-[#257A63] text-[11px] font-semibold uppercase tracking-widest">
            Readsify Journal
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#13261F]">
            Beyond the pages.
          </h1>
          <p className="text-base text-[#5E6E68] leading-relaxed">
            Thoughts on reading, stories, relationships and the ideas that stay with us.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#143D30] text-white'
                  : 'bg-[#FAFBF9] text-[#45564F] border border-[#E5EAE7] hover:bg-[#F1F5F3]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Article Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredPosts.map((post) => (
            <article
              key={post.slug}
              className="bg-white rounded-3xl border border-[#E5EAE7] overflow-hidden hover:shadow-[0_18px_36px_-18px_rgba(19,38,31,0.14)] transition-all duration-200 flex flex-col"
            >
              <div
                className="h-44 p-6 flex flex-col justify-between border-b"
                style={{
                  backgroundColor: post.coverTheme.bg,
                  borderColor: post.coverTheme.border
                }}
              >
                <span
                  className="self-start px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: post.coverTheme.tagBg,
                    color: post.coverTheme.tagText
                  }}
                >
                  {post.category}
                </span>
                <div className="flex items-end justify-between">
                  <span className="text-[11px] font-medium text-[#5E6E68]">{post.publishedDate}</span>
                  <BookOpen className="w-6 h-6 opacity-35 text-[#13261F]" />
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6B7A74]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{post.readingTime}</span>
                  </div>
                  <h2 className="font-editorial text-xl font-bold text-[#13261F] leading-snug">
                    {post.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5E6E68] leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>

                <Link
                  to={`/blogs/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D30] hover:text-[#257A63] transition-colors"
                >
                  <span>Read Article</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
