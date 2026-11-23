import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export const PriceChange = ({ change = 0, pChange = 0, showAmount = true, className = '' }) => {
  const isPositive = pChange > 0;

  if (pChange === 0) {
    return (
      <span className={`inline-flex items-center text-[#94A3B8] font-mono-nums ${className}`}>
        <Minus className="w-3 h-3 mr-0.5 opacity-60" />
        0.00%
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center font-mono-nums font-semibold ${
        isPositive ? 'text-[#00C087]' : 'text-[#FF5364]'
      } ${className}`}
    >
      {isPositive ? (
        <ArrowUpRight className="w-3.5 h-3.5 mr-0.5 shrink-0 stroke-[2.5]" />
      ) : (
        <ArrowDownRight className="w-3.5 h-3.5 mr-0.5 shrink-0 stroke-[2.5]" />
      )}
      {showAmount && (
        <span className="mr-1">
          {isPositive ? '+' : ''}{Number(change).toFixed(2)}
        </span>
      )}
      <span>({isPositive ? '+' : ''}{Number(pChange).toFixed(2)}%)</span>
    </span>
  );
};

export const CurrencyFormat = ({ value, prefix = '₹', decimals = 2 }) => {
  if (value === undefined || value === null) return '-';
  const num = Number(value);
  return (
    <span className="font-mono-nums font-medium">
      {prefix}{num.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
    </span>
  );
};

export const CompactNumber = ({ value, suffix = '' }) => {
  if (value === undefined || value === null) return '-';
  const num = Number(value);
  if (num >= 10000000) {
    return <span className="font-mono-nums font-medium">{(num / 10000000).toFixed(2)} Cr{suffix}</span>;
  }
  if (num >= 100000) {
    return <span className="font-mono-nums font-medium">{(num / 100000).toFixed(2)} L{suffix}</span>;
  }
  if (num >= 1000) {
    return <span className="font-mono-nums font-medium">{(num / 1000).toFixed(1)}k{suffix}</span>;
  }
  return <span className="font-mono-nums font-medium">{num.toLocaleString('en-IN')}{suffix}</span>;
};
