import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="bg-white p-6 rounded-2xl border border-leaf/10 shadow-soft animate-pulse">
      <div className="h-5 bg-fog rounded w-1/3 mb-4"></div>
      <div className="h-4 bg-fog rounded w-full mb-2"></div>
      <div className="h-4 bg-fog rounded w-5/6 mb-2"></div>
      <div className="h-4 bg-fog rounded w-4/6"></div>
    </div>
  );
}
