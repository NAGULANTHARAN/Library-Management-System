import React from 'react';

export const Skeleton = ({ className = 'h-4 w-full' }) => (
  <div className={`animate-pulse bg-[#E4EAE6]/70 rounded-xl ${className}`} />
);

export const BookCardSkeleton = () => (
  <div className="bg-white rounded-3xl border border-[#E4EAE6] p-3.5 flex flex-col justify-between space-y-3 shadow-soft">
    <Skeleton className="aspect-[2/3] w-full rounded-2xl" />
    <div className="space-y-2 px-0.5">
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-3 w-3/5" />
    </div>
    <div className="pt-2 border-t border-[#E4EAE6] flex justify-between gap-2">
      <Skeleton className="h-8 flex-1 rounded-xl" />
      <Skeleton className="h-8 w-14 rounded-xl" />
    </div>
  </div>
);
