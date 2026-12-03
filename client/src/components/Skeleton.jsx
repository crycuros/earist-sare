import React from 'react';

export function CardSkeleton() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm animate-pulse space-y-3">
      <div className="flex items-center justify-between">
        <div className="h-4 w-20 bg-slate-200 rounded" />
        <div className="h-3 w-16 bg-slate-100 rounded" />
      </div>
      <div className="h-3.5 w-24 bg-amber-100/60 rounded" />
      <div className="space-y-1.5 pt-1">
        <div className="h-4 w-5/6 bg-slate-200 rounded" />
        <div className="h-3 w-4/6 bg-slate-100 rounded" />
      </div>
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="h-3 w-14 bg-slate-200 rounded" />
        <div className="h-3 w-10 bg-slate-200 rounded" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Banner Skeleton */}
      <div className="bg-white border border-slate-200 border-t-4 border-t-brand-700/60 rounded-xl p-6 space-y-3">
        <div className="h-3 w-48 bg-slate-200 rounded" />
        <div className="h-6 w-72 bg-slate-200 rounded" />
        <div className="h-3 w-96 max-w-full bg-slate-100 rounded" />
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="h-3 w-20 bg-slate-200 rounded" />
            <div className="h-7 w-16 bg-slate-300 rounded" />
            <div className="h-2.5 w-28 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      {/* 2-Column Content Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="h-4 w-40 bg-slate-200 rounded mb-4" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-3 border border-slate-100 rounded-lg flex justify-between items-center">
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-4/5 bg-slate-200 rounded" />
                <div className="h-2.5 w-2/5 bg-slate-100 rounded" />
              </div>
              <div className="h-6 w-16 bg-slate-100 rounded ml-4" />
            </div>
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="h-4 w-32 bg-slate-200 rounded mb-4" />
          {[1, 2].map((i) => (
            <div key={i} className="p-3 border border-slate-100 rounded-lg space-y-2">
              <div className="h-3 w-2/3 bg-slate-200 rounded" />
              <div className="h-2.5 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
      <div className="p-4 border-b border-slate-200 flex justify-between">
        <div className="h-4 w-36 bg-slate-200 rounded" />
        <div className="h-7 w-24 bg-slate-100 rounded" />
      </div>
      <div className="p-4 space-y-3">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex space-x-4 items-center py-2 border-b border-slate-50 last:border-none">
            {Array.from({ length: cols }).map((_, c) => (
              <div
                key={c}
                className="h-3 bg-slate-100 rounded flex-1"
                style={{ width: `${100 / cols}%` }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
