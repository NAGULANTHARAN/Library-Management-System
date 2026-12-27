import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Bookmark, BookOpen, CheckCircle2 } from 'lucide-react';

export const HeroIllustration = () => {
  const prefersReducedMotion = useReducedMotion();

  const floatSlow = prefersReducedMotion
    ? {}
    : {
        y: [0, -7, 0],
        transition: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }
      };

  const floatOffset = prefersReducedMotion
    ? {}
    : {
        y: [0, 6, 0],
        transition: { duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }
      };

  return (
    <div className="relative mx-auto max-w-5xl pt-4 pb-4 px-2 sm:px-6 lg:px-28">
      {/* Subtle Ambient Soft Halo */}
      <div
        aria-hidden="true"
        className="absolute inset-x-16 top-10 bottom-4 rounded-full bg-gradient-to-b from-[#EDF5F1] via-[#F9F6EE] to-transparent blur-2xl opacity-80 pointer-events-none"
      />

      {/* Floating Left Book Cover (Positioned in outer left gutter so it never covers reader text) */}
      <motion.div
        animate={floatSlow}
        className="hidden lg:flex flex-col justify-between absolute left-2 top-12 w-32 h-44 rounded-2xl bg-gradient-to-br from-[#143D30] to-[#0D2B22] p-3.5 text-white shadow-[0_18px_36px_-14px_rgba(19,38,31,0.3)] border border-white/15 z-0 -rotate-6"
      >
        <div className="flex items-center justify-between text-[9px] uppercase tracking-widest text-emerald-200/80 font-semibold">
          <span>Romance</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#E5A93B]" />
        </div>
        <div>
          <p className="font-editorial text-sm font-bold leading-snug">
            Letters Across Quiet Waters
          </p>
          <p className="text-[10px] text-emerald-200/75 mt-1">Classic Edition</p>
        </div>
      </motion.div>

      {/* Floating Right Book Cover (Positioned in outer right gutter so it never covers reader text) */}
      <motion.div
        animate={floatOffset}
        className="hidden lg:flex flex-col justify-between absolute right-2 bottom-10 w-32 h-44 rounded-2xl bg-gradient-to-br from-[#FBF6EA] to-[#F3E7CC] p-3.5 text-[#13261F] shadow-[0_18px_36px_-14px_rgba(19,38,31,0.18)] border border-[#E6D7B7] z-0 rotate-6"
      >
        <div className="flex items-center justify-between text-[9px] uppercase tracking-widest text-[#7E5A17] font-semibold">
          <span>Short Stories</span>
          <BookOpen className="w-3 h-3 text-[#7E5A17]" />
        </div>
        <div>
          <p className="font-editorial text-sm font-bold leading-snug">
            The Art of Staying Whole
          </p>
          <p className="text-[10px] text-[#6E5C3A] mt-1">EPUB · PDF</p>
        </div>
      </motion.div>

      {/* Central Digital Book Reader Preview */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 rounded-[28px] bg-white border border-[#E3E9E5] shadow-[0_24px_64px_-20px_rgba(19,38,31,0.14)] overflow-hidden"
      >
        {/* Minimal Reader Chrome */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-7 py-3.5 border-b border-[#EEF2EF] bg-[#FAFBF9]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DCE4DF] flex-shrink-0" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#DCE4DF] flex-shrink-0" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#DCE4DF] flex-shrink-0" />
            <span className="ml-2 text-[11px] font-semibold text-[#5E6E68] truncate">
              Readsify Reader · Chapter IV
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1F6F3] text-[#143D30] text-[10px] font-semibold">
              <CheckCircle2 className="w-3 h-3 text-[#257A63]" />
              EPUB · PDF · TXT
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FDF6E7] text-[#855A10] text-[10px] font-semibold border border-[#F0DFBA]">
              <Bookmark className="w-3 h-3" />
              Bookmarked
            </span>
          </div>
        </div>

        {/* Two-Page Open Book Spread */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#EAEFE9] bg-[#FCFDFB]">
          {/* Left Page */}
          <div className="p-6 sm:p-8 md:p-10 text-left space-y-3.5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#7D8C86] font-semibold">
              Page 42 · Quiet Reflections
            </p>
            <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#13261F]">
              Where the Evening Settles
            </h3>
            <p className="text-xs sm:text-[13px] text-[#3F5049] leading-[1.8]">
              Some conversations do not end when the room grows silent; they linger gently in the margin of our days, asking only to be remembered with kindness.
            </p>
            <div className="space-y-2 pt-1">
              <div className="h-2 rounded-full bg-[#EDF1EE] w-11/12" />
              <div className="h-2 rounded-full bg-[#EDF1EE] w-10/12" />
              <div className="h-2 rounded-full bg-[#EDF1EE] w-8/12" />
            </div>
          </div>

          {/* Right Page */}
          <div className="p-6 sm:p-8 md:p-10 text-left space-y-3.5 bg-white">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#7D8C86] font-semibold">
                Page 43
              </p>
              <span className="text-[10px] font-semibold text-[#257A63]">24% read</span>
            </div>
            <p className="text-xs sm:text-[13px] text-[#3F5049] leading-[1.8]">
              She turned the corner page slowly, letting the lantern light settle over the ink. Every chapter felt less like a distant tale and more like an honest letter written for anyone still learning how to begin again.
            </p>
            <div className="space-y-2 pt-1">
              <div className="h-2 rounded-full bg-[#EDF1EE] w-full" />
              <div className="h-2 rounded-full bg-[#EDF1EE] w-9/12" />
            </div>

            {/* Reading Progress Bar */}
            <div className="pt-4">
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#5E6E68] mb-1.5">
                <span>Reading progress</span>
                <span>Page 43 of 180</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#EDF1EE] overflow-hidden">
                <div className="h-full w-1/4 rounded-full bg-[#257A63]" />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
