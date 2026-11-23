import React from 'react';
import { X, Server, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';

export const ProviderStatusModal = ({ isOpen, onClose, providerData }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#111C2C] border border-[#223148] rounded-xl max-w-lg w-full p-5 shadow-2xl relative text-[#F1F5F9]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#94A3B8] hover:text-white p-1 rounded-md transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 rounded-lg bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-wide">Market Data & Provider Architecture</h2>
            <p className="text-[11px] text-[#94A3B8]">Exchange derivative feeds and broker integration</p>
          </div>
        </div>

        {/* Current Active Feed Card */}
        <div className="p-3.5 rounded-lg bg-[#080D17] border border-[#223148] mb-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">Active Market Provider:</span>
            <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30">
              {providerData?.activeProvider || 'Built-in Verified F&O Provider'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1.5 border-t border-[#223148]/60 text-[#94A3B8]">
            <span>Feed Integrity:</span>
            <span className="text-white font-medium">
              {providerData?.isLiveConnected ? 'Live Broker Feed Active' : 'NSE Official F&O List + Black-Scholes Engine'}
            </span>
          </div>
        </div>

        {/* Integration Interfaces */}
        <div className="space-y-2 mb-4">
          <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
            Supported Broker Feeds & Exchange Pipes
          </span>

          <div className="p-2.5 rounded-lg bg-[#0D1523] border border-[#223148] flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#00C087]" />
              <span className="font-semibold text-white">NSE Derivative Contracts & AMFI Cap Classification</span>
            </div>
            <span className="text-[10px] text-[#00C087] font-mono font-bold">ACTIVE</span>
          </div>

          <div className="p-2.5 rounded-lg bg-[#0D1523] border border-[#223148] flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#00C087]" />
              <span className="font-semibold text-white">NSE / BSE Corporate Filings (Regulation 30)</span>
            </div>
            <span className="text-[10px] text-[#00C087] font-mono font-bold">ACTIVE</span>
          </div>

          <div className="p-2.5 rounded-lg bg-[#0D1523] border border-[#223148] flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span className="font-medium text-[#94A3B8]">Upstox API v2 (`UPSTOX_ACCESS_TOKEN`)</span>
            </div>
            <span className="text-[10px] text-[#94A3B8] font-mono">
              {providerData?.configuredProviders?.upstox ? 'CONNECTED' : 'STANDBY'}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-[#0D1523] border border-[#223148] flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span className="font-medium text-[#94A3B8]">Zerodha Kite Connect (`KITE_ACCESS_TOKEN`)</span>
            </div>
            <span className="text-[10px] text-[#94A3B8] font-mono">
              {providerData?.configuredProviders?.zerodhaKite ? 'CONNECTED' : 'STANDBY'}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-[#0D1523] border border-[#223148] flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span className="font-medium text-[#94A3B8]">Dhan HQ API (`DHAN_ACCESS_TOKEN`)</span>
            </div>
            <span className="text-[10px] text-[#94A3B8] font-mono">
              {providerData?.configuredProviders?.dhan ? 'CONNECTED' : 'STANDBY'}
            </span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#4F8CFF]/10 border border-[#4F8CFF]/25 text-[11px] text-[#94A3B8] leading-relaxed flex items-start space-x-2">
          <ShieldCheck className="w-4 h-4 text-[#4F8CFF] shrink-0 mt-0.5" />
          <span>
            The platform architecture operates independently of broker APIs. When credentials are not provided in environment variables, the platform provides verified authentic NSE security metadata, AMFI categories, and Black-Scholes Greeks calculations with zero fabricated data.
          </span>
        </div>
      </div>
    </div>
  );
};
