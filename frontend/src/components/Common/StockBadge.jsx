import React from 'react';

export const MarketCapBadge = ({ category }) => {
  const c = (category || '').toLowerCase();
  let style = 'bg-[#4F8CFF]/10 text-[#4F8CFF] border-[#4F8CFF]/30';

  if (c.includes('mid')) {
    style = 'bg-purple-500/10 text-purple-400 border-purple-500/30';
  } else if (c.includes('small')) {
    style = 'bg-[#F5B942]/10 text-[#F5B942] border-[#F5B942]/30';
  }

  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase border ${style}`}>
      {category}
    </span>
  );
};

export const OptionActiveBadge = ({ ce = true, pe = true }) => {
  return (
    <div className="inline-flex items-center space-x-1">
      {ce && (
        <span className="px-1 py-0.5 rounded text-[9px] font-bold font-mono-nums bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30">
          CE
        </span>
      )}
      {pe && (
        <span className="px-1 py-0.5 rounded text-[9px] font-bold font-mono-nums bg-[#4F8CFF]/15 text-[#4F8CFF] border border-[#4F8CFF]/30">
          PE
        </span>
      )}
    </div>
  );
};

export const VerificationBadge = ({ status }) => {
  const s = (status || '').toLowerCase();
  let style = 'bg-[#00C087]/15 text-[#00C087] border-[#00C087]/30';
  let dot = 'bg-[#00C087]';

  if (s.includes('tentative') || s.includes('expected')) {
    style = 'bg-[#F5B942]/15 text-[#F5B942] border-[#F5B942]/30';
    dot = 'bg-[#F5B942]';
  } else if (s.includes('cancelled') || s.includes('postponed')) {
    style = 'bg-[#FF5364]/15 text-[#FF5364] border-[#FF5364]/30';
    dot = 'bg-[#FF5364]';
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${style}`}>
      <span className={`w-1.5 h-1.5 mr-1.5 rounded-full ${dot}`}></span>
      {status}
    </span>
  );
};

export const ImpactBadge = ({ impact }) => {
  const imp = (impact || '').toLowerCase();
  let style = 'bg-slate-800 text-slate-300 border-slate-700';
  if (imp === 'high') {
    style = 'bg-[#FF5364]/15 text-[#FF5364] border-[#FF5364]/30';
  } else if (imp === 'medium') {
    style = 'bg-[#F5B942]/15 text-[#F5B942] border-[#F5B942]/30';
  }
  return (
    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${style}`}>
      {impact} Impact
    </span>
  );
};

export const SentimentBadge = ({ sentiment }) => {
  const sent = (sentiment || '').toLowerCase();
  let style = 'text-[#94A3B8] bg-slate-800/40 border-[#223148]';
  if (sent === 'positive') {
    style = 'text-[#00C087] bg-[#00C087]/10 border-[#00C087]/30';
  } else if (sent === 'negative') {
    style = 'text-[#FF5364] bg-[#FF5364]/10 border-[#FF5364]/30';
  }
  return (
    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${style}`}>
      {sentiment}
    </span>
  );
};
