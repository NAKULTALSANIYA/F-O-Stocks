import React from 'react';
import { Search } from 'lucide-react';

export const LoadingSpinner = ({ text = 'Loading market intelligence...' }) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4">
      <div className="relative">
        <div className="w-10 h-10 rounded-full border-2 border-[#223148] border-t-[#4F8CFF] animate-spin mb-3"></div>
        <div className="w-3 h-3 rounded-full bg-[#4F8CFF] absolute top-3.5 left-3.5 live-pulse"></div>
      </div>
      <span className="text-xs text-[#94A3B8] font-medium tracking-wide uppercase font-mono">{text}</span>
    </div>
  );
};

export const TableSkeleton = ({ rows = 8, cols = 8 }) => {
  return (
    <div className="w-full animate-pulse p-4 space-y-2.5">
      <div className="h-9 bg-[#152236] rounded w-full mb-3 border border-[#223148]"></div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex space-x-3 py-1">
          {Array.from({ length: cols }).map((_, c) => (
            <div
              key={c}
              className="h-7 bg-[#111C2C] rounded flex-1 border border-[#223148]/60"
              style={{ opacity: 1 - r * 0.08 }}
            ></div>
          ))}
        </div>
      ))}
    </div>
  );
};

export const EmptyState = ({ title = 'No Securities Found', message = 'Adjust active filters or query parameters.', action }) => {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-4 text-center term-card">
      <div className="w-11 h-11 rounded-lg bg-[#152236] border border-[#223148] flex items-center justify-center text-[#94A3B8] mb-3">
        <Search className="w-5 h-5 text-[#4F8CFF]" />
      </div>
      <h3 className="text-sm font-semibold text-[#F1F5F9]">{title}</h3>
      <p className="text-xs text-[#94A3B8] mt-1 max-w-sm leading-relaxed">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
