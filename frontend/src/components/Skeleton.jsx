import React from 'react';

/** Reusable Skeleton Loaders for LearnPath UI */
const Skeleton = {
  // Stat card skeleton (for Dashboard stats grid)
  Stat: () => (
    <div className="p-6 border rounded-lg bg-gradient-to-r animate-pulse">
      <div className="h-4 w-12 rounded-full bg-gradient-to-r animate-pulse mb-3" />
      <div className="h-8 w-16 rounded bg-gradient-to-r animate-pulse mb-2" />
      <div className="h-3 w-20 rounded bg-gradient-to-r" />
    </div>
  ),

  // Path list item skeleton
  PathItem: () => (
    <div className="flex items-center justify-between p-4 border rounded-lg bg-gradient-to-r animate-pulse hover-scale">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-3 h-3 rounded-full bg-gradient-to-r" />
        <div className="h-4 w-32 rounded bg-gradient-to-r" />
      </div>
      <div className="h-3 w-16 rounded bg-gradient-to-r" />
    </div>
  ),

  // Pie chart skeleton
  Chart: () => (
    <div className="relative w-full h-[260px] rounded-lg border bg-gradient-to-r p-6 animate-pulse">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-r animate-pulse" />
      </div>
    </div>
  ),

  // Continue card skeleton
  ContinueCard: () => (
    <div className="p-6 border rounded-lg bg-gradient-to-r animate-pulse space-y-3">
      <div className="h-6 w-48 rounded bg-gradient-to-r" />
      <div className="h-4 w-72 rounded bg-gradient-to-r" />
      <div className="h-10 w-full rounded bg-gradient-to-r" />
      <div className="flex gap-3">
        <div className="flex-1 h-8 rounded bg-gradient-to-r" />
        <div className="flex-1 h-8 rounded bg-gradient-to-r" />
      </div>
    </div>
  ),

  // Button skeleton
  Button: () => (
    <div className="h-10 w-full rounded bg-gradient-to-r animate-pulse" />
  ),

  // Full dashboard grid skeleton
  Dashboard: () => (
    <div className="space-y-6 max-w-[860px]">
      {/* Stats grid */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
        {Array(3).fill().map((_, i) => <Skeleton.Stat key={i} />)}
      </div>
      {/* Continue */}
      <Skeleton.ContinueCard />
      {/* Progress card */}
      <div className="border rounded-lg p-4 bg-gradient-to-r animate-pulse space-y-4">
        <div className="h-6 w-32 rounded bg-gradient-to-r" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton.Chart />
          <div className="space-y-2">
            <div className="h-6 w-24 rounded bg-gradient-to-r" />
            {Array(4).fill().map((_, i) => <Skeleton.PathItem key={i} />)}
          </div>
        </div>
      </div>
    </div>
  )
};

export default Skeleton;

