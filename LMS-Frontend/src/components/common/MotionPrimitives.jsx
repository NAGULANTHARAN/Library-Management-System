import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PageTransition = ({ children, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export const PageHeader = ({ eyebrow, title, subtitle, actions }) => (
  <div className="bg-white/95 backdrop-blur-sm p-6 md:p-7 rounded-3xl border border-[#E4EAE6] shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div className="min-w-0">
      {eyebrow && (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#257A63]">
          {eyebrow}
        </span>
      )}
      <h1 className="text-2xl md:text-3xl font-bold font-editorial text-[#13261F] mt-1 leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-xs md:text-[13px] text-[#5E6E68] mt-1 max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">{actions}</div>}
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="p-12 md:p-16 text-center bg-white rounded-3xl border border-[#E4EAE6] shadow-soft">
    {Icon && (
      <div className="w-14 h-14 rounded-2xl bg-[#F7F8F2] border border-[#E4EAE6] flex items-center justify-center mx-auto mb-4 text-[#5E6E68]">
        <Icon className="w-6 h-6 opacity-70" />
      </div>
    )}
    <h3 className="font-editorial text-lg font-bold text-[#13261F]">{title}</h3>
    {description && <p className="text-xs text-[#5E6E68] mt-1.5 max-w-sm mx-auto leading-relaxed">{description}</p>}
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export const SectionCarousel = ({ title, subtitle, viewAllTo, children, itemCount = 0 }) => {
  const scrollerRef = useRef(null);

  const scrollByAmount = (dir) => {
    if (!scrollerRef.current) return;
    const width = scrollerRef.current.clientWidth;
    scrollerRef.current.scrollBy({ left: dir * Math.max(280, width * 0.75), behavior: 'smooth' });
  };

  if (itemCount === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl md:text-2xl font-bold font-editorial text-[#13261F] truncate">{title}</h2>
          {subtitle && <p className="text-xs text-[#5E6E68] mt-0.5 truncate">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label={`Scroll ${title} left`}
              className="p-2 rounded-full bg-white border border-[#E4EAE6] text-[#13261F] hover:bg-[#143D30] hover:text-white transition-colors shadow-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label={`Scroll ${title} right`}
              className="p-2 rounded-full bg-white border border-[#E4EAE6] text-[#13261F] hover:bg-[#143D30] hover:text-white transition-colors shadow-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="text-xs font-bold text-[#257A63] hover:text-[#143D30] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-white transition-colors"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-4 md:gap-5 overflow-x-auto pb-3 snap-x snap-mandatory scrollbar-none"
      >
        {React.Children.map(children, (child) => (
          <div className="w-[190px] sm:w-[215px] lg:w-[232px] flex-shrink-0 snap-start">
            {child}
          </div>
        ))}
      </div>
    </section>
  );
};
